# ADR-0010: Server-Mediated Room State

## Status

Accepted

## Context

In a collaboration system, "rooms" are the fundamental unit of shared context. Users in the same room see each other's presence and share document state. Managing room membership requires answering several questions:

1. **Who is authoritative?** Does the client or server decide room membership?
2. **How do we handle races?** What if two users join simultaneously?
3. **How do we track membership?** How do users know who else is in the room?
4. **How do we enforce limits?** How do we prevent rooms from exceeding capacity?
5. **How do we handle access control?** Who is allowed to join which rooms?

### Option 1: Client-Authoritative

Clients manage their own room membership. Server is a dumb relay.

Pros: Simple server, works offline
Cons: No access control, race conditions, hard to enforce limits

### Option 2: Server-Authoritative

Server tracks room membership. Clients must request to join.

Pros: Access control, consistent membership, enforceable limits
Cons: More complex server, requires round-trip to join

### Option 3: Peer-to-Peer

No central server. Clients discover each other via signaling.

Pros: No server costs, works offline
Cons: Complex NAT traversal, no persistence, poor for large rooms

## Decision

We will use a **server-authoritative model** for room state. The server:

1. Receives JOIN_ROOM requests from clients
2. Validates access (authentication, authorization, capacity)
3. Maintains canonical membership list
4. Broadcasts membership changes to all room members
5. Handles cleanup when users disconnect

### Room Lifecycle

```
Client                          Server
  |                               |
  |--- JOIN_ROOM(roomId) -------->|
  |                               | Validate access
  |                               | Add to room
  |<-- ROOM_STATE(members, doc) --|
  |                               |
  |                               | Broadcast to others
  |                               |--- USER_JOINED(newUser) --> Other clients
  |                               |
  ...                            ...
  |                               |
  |--- LEAVE_ROOM(roomId) ------->|
  |                               | Remove from room
  |                               |--- USER_LEFT(userId) --> Other clients
```

## Consequences

### Positive

- **Consistent Membership**: Server is single source of truth. No disagreement about who is in the room.

- **Access Control**: Server can check permissions before allowing join. Enables private rooms, invite-only access, etc.

- **Capacity Limits**: Server enforces max users per room. Prevents overload.

- **Clean Disconnection Handling**: Server detects disconnects and removes users immediately. No ghost users lingering.

- **Initial State Sync**: On join, server sends current room state. User immediately sees who's there and document content.

### Negative

- **Join Latency**: Users must wait for server round-trip before they're "in" the room. Typically 50-200ms.

- **Server Dependency**: Can't join rooms while disconnected. Offline mode must use cached state.

- **Server Complexity**: Server must track all rooms and membership. More state to manage.

- **Scaling Consideration**: Hot rooms (many users) create load on single server. May need room sharding.

### Neutral

- **Reconnection**: On reconnect, client re-sends JOIN_ROOM. Server restores membership if within timeout.

## Implementation Details

### Server RoomManager

```typescript
// apps/server/src/rooms/room-manager.ts
export class RoomManager {
  private rooms = new Map<string, Room>();

  async joinRoom(
    connection: Connection,
    roomId: string,
    options: JoinOptions
  ): Promise<RoomJoinResult> {
    // Validate access
    if (!await this.canJoin(connection, roomId)) {
      throw new RoomError('ACCESS_DENIED', 'Not authorized to join room');
    }

    // Get or create room
    let room = this.rooms.get(roomId);
    if (!room) {
      room = await this.createRoom(roomId);
      this.rooms.set(roomId, room);
    }

    // Check capacity
    if (room.memberCount >= room.maxMembers) {
      throw new RoomError('ROOM_FULL', 'Room has reached capacity');
    }

    // Add member
    room.addMember(connection, options.presence);

    // Notify others
    room.broadcast('USER_JOINED', {
      userId: connection.userId,
      presence: options.presence,
    }, [connection.id]); // Exclude the joiner

    // Return current state to joiner
    return {
      members: room.getMembers(),
      documentState: room.getDocumentState(),
    };
  }

  leaveRoom(connection: Connection, roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.removeMember(connection);

    // Notify others
    room.broadcast('USER_LEFT', {
      userId: connection.userId,
    });

    // Garbage collect empty rooms
    if (room.memberCount === 0) {
      this.scheduleRoomCleanup(roomId);
    }
  }

  handleDisconnect(connection: Connection): void {
    // Remove from all rooms
    for (const room of this.rooms.values()) {
      if (room.hasMember(connection)) {
        this.leaveRoom(connection, room.id);
      }
    }
  }
}
```

### Room State Message

```typescript
// Message sent to client on successful join
interface RoomStateMessage {
  type: MessageType.ROOM_STATE;
  roomId: string;
  members: RoomMember[];
  documentState: Uint8Array; // Yjs state
}

interface RoomMember {
  userId: string;
  connectionId: string;
  presence: unknown;
  joinedAt: number;
}
```

### Client Room Join

```typescript
// packages/core/src/room.ts
export class Room<TPresence> {
  async join(): Promise<void> {
    // Send join request
    this.client.send({
      type: MessageType.JOIN_ROOM,
      roomId: this.id,
      presence: this.initialPresence,
    });

    // Wait for ROOM_STATE response
    const state = await this.waitForRoomState();

    // Apply document state
    this.document.applyState(state.documentState);

    // Initialize members
    this.members.clear();
    for (const member of state.members) {
      this.members.set(member.connectionId, member);
    }

    this.status = 'connected';
    this.emit('status', this.status);
  }

  private waitForRoomState(): Promise<RoomState> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new RoomError('TIMEOUT', 'Room join timed out'));
      }, 10000);

      const unsubscribe = this.client.subscribe('message', (msg) => {
        if (msg.type === MessageType.ROOM_STATE && msg.roomId === this.id) {
          clearTimeout(timeout);
          unsubscribe();
          resolve(msg);
        }
        if (msg.type === MessageType.ERROR && msg.roomId === this.id) {
          clearTimeout(timeout);
          unsubscribe();
          reject(new RoomError(msg.code, msg.message));
        }
      });
    });
  }
}
```

### Member Change Handling

```typescript
// packages/core/src/room.ts
handleMessage(message: Message): void {
  switch (message.type) {
    case MessageType.USER_JOINED:
      this.members.set(message.connectionId, {
        userId: message.userId,
        connectionId: message.connectionId,
        presence: message.presence,
      });
      this.emit('others', this.getOthers());
      break;

    case MessageType.USER_LEFT:
      this.members.delete(message.connectionId);
      this.emit('others', this.getOthers());
      break;
  }
}
```

### Access Control Hooks

```typescript
// apps/server/src/auth/room-access.ts
export interface RoomAccessChecker {
  canJoin(userId: string, roomId: string): Promise<boolean>;
  canWrite(userId: string, roomId: string): Promise<boolean>;
}

// Example implementation
export class DefaultRoomAccess implements RoomAccessChecker {
  async canJoin(userId: string, roomId: string): Promise<boolean> {
    // Check if room is public or user has access
    const room = await this.db.getRoom(roomId);
    if (room.isPublic) return true;
    return room.members.includes(userId);
  }

  async canWrite(userId: string, roomId: string): Promise<boolean> {
    // Check write permissions
    const membership = await this.db.getMembership(userId, roomId);
    return membership?.role !== 'viewer';
  }
}
```

## References

- [Authoritative Server Model](https://gafferongames.com/post/what_every_programmer_needs_to_know_about_game_networking/)
- Related files:
  - `apps/server/src/rooms/room-manager.ts` - Server room management
  - `apps/server/src/rooms/room.ts` - Room instance
  - `packages/core/src/room.ts` - Client room implementation
  - `packages/shared/src/index.ts` - Message types
