# Migration Guide

This guide covers migration steps when upgrading between major versions of Presence.

## Table of Contents

- [Migrating to v1.0](#migrating-to-v10)
- [Migrating from Other Solutions](#migrating-from-other-solutions)
  - [From Liveblocks](#from-liveblocks)
  - [From Socket.IO](#from-socketio)
  - [From Firebase Realtime Database](#from-firebase-realtime-database)
  - [From Yjs (standalone)](#from-yjs-standalone)

---

## Migrating to v1.0

### Breaking Changes

#### 1. Client Initialization

**Before (v0.x):**
```typescript
import { PresenceClient } from '@presence/core';

const client = new PresenceClient({
  url: 'wss://server.com',
  key: 'api-key',
});
```

**After (v1.0):**
```typescript
import { createPresenceClient } from '@presence/core';

const client = createPresenceClient({
  serverUrl: 'wss://server.com',
  apiKey: 'api-key',
});
```

#### 2. Room Entry

**Before (v0.x):**
```typescript
const room = client.joinRoom('room-id', { name: 'Alice' });
```

**After (v1.0):**
```typescript
const room = await client.enter('room-id', {
  initialPresence: { name: 'Alice' },
});
```

#### 3. React Provider Structure

**Before (v0.x):**
```tsx
<PresenceProvider client={client}>
  <Room id="room-id">
    <App />
  </Room>
</PresenceProvider>
```

**After (v1.0):**
```tsx
<PresenceProvider serverUrl="wss://server.com" apiKey="key">
  <RoomProvider roomId="room-id" initialPresence={{ name: 'User' }}>
    <App />
  </RoomProvider>
</PresenceProvider>
```

#### 4. Hook Changes

| v0.x | v1.0 |
|------|------|
| `useUsers()` | `useOthers()` |
| `useMyPresence()` | `usePresence()` |
| `useBroadcast()` | Removed (use presence) |
| `useStorage()` | `useMap()`, `useArray()`, `useText()` |

#### 5. Cursor API

**Before (v0.x):**
```typescript
room.broadcastCursor({ x, y });
const cursors = room.getCursors();
```

**After (v1.0):**
```typescript
room.updateCursor({ x, y });
// React
const { cursors, updateCursor } = useCursors();
```

### Deprecated Features

The following features are deprecated and will be removed in v2.0:

- `room.broadcast()` - Use presence updates instead
- `client.getRoom()` - Use room reference from `enter()`
- `usePresenceState()` - Use `usePresence()` instead

### New Features in v1.0

1. **Interpolated Cursors**: Smooth cursor animations
   ```typescript
   const { cursors } = useInterpolatedCursors({ smoothing: 0.1 });
   ```

2. **Undo/Redo Support**: Built-in undo manager
   ```typescript
   const { undo, redo, canUndo, canRedo } = useUndoManager();
   ```

3. **Typed Presence**: Full TypeScript generics support
   ```typescript
   const room = await client.enter<MyPresence>('room');
   ```

---

## Migrating from Other Solutions

### From Liveblocks

Presence has a similar API design to Liveblocks, making migration straightforward.

#### Provider Setup

**Liveblocks:**
```tsx
import { LiveblocksProvider, RoomProvider } from '@liveblocks/react';

<LiveblocksProvider publicApiKey="pk_xxx">
  <RoomProvider id="room-id" initialPresence={{ cursor: null }}>
    <App />
  </RoomProvider>
</LiveblocksProvider>
```

**Presence:**
```tsx
import { PresenceProvider, RoomProvider } from '@presence/react';

<PresenceProvider serverUrl="wss://server.com" apiKey="your-key">
  <RoomProvider roomId="room-id" initialPresence={{ cursor: null }}>
    <App />
  </RoomProvider>
</PresenceProvider>
```

#### Hook Mapping

| Liveblocks | Presence |
|------------|----------|
| `useMyPresence()` | `usePresence()` |
| `useOthers()` | `useOthers()` |
| `useSelf()` | `useSelf()` |
| `useStorage()` | `useMap()`, `useArray()`, `useText()` |
| `useUpdateMyPresence()` | `usePresence()[1]` (update function) |
| `useBroadcastEvent()` | Use presence updates |

#### Storage Migration

**Liveblocks:**
```typescript
const [items, setItems] = useStorage((root) => root.items);
```

**Presence:**
```typescript
const { map, set, delete: del } = useMap('items');
```

### From Socket.IO

If you're using Socket.IO for real-time features, Presence provides a more structured approach.

#### Before (Socket.IO):

```typescript
// Server
io.on('connection', (socket) => {
  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    io.to(roomId).emit('user-joined', socket.id);
  });

  socket.on('cursor-move', (data) => {
    socket.to(data.roomId).emit('cursor-update', {
      id: socket.id,
      ...data,
    });
  });
});

// Client
socket.emit('join-room', 'room-id');
socket.emit('cursor-move', { roomId: 'room-id', x: 100, y: 200 });
socket.on('cursor-update', (data) => {
  updateCursor(data.id, data);
});
```

#### After (Presence):

```typescript
// Client only - server handled by Presence
const room = await client.enter('room-id', {
  initialPresence: { name: 'User' },
});

room.updateCursor({ x: 100, y: 200 });

room.subscribe('others', (others) => {
  others.forEach((user) => {
    const cursor = user.presence.cursor;
    // Update UI
  });
});
```

### From Firebase Realtime Database

#### Before (Firebase):

```typescript
import { ref, onValue, set, push } from 'firebase/database';

// Track presence
const presenceRef = ref(db, `rooms/${roomId}/users/${myId}`);
set(presenceRef, { name: 'Alice', status: 'online' });
onDisconnect(presenceRef).remove();

// Listen to others
const usersRef = ref(db, `rooms/${roomId}/users`);
onValue(usersRef, (snapshot) => {
  const users = snapshot.val();
  // Update UI
});

// Cursor tracking (manual)
const cursorRef = ref(db, `rooms/${roomId}/cursors/${myId}`);
document.onmousemove = (e) => {
  set(cursorRef, { x: e.clientX, y: e.clientY });
};
```

#### After (Presence):

```typescript
import { createPresenceClient } from '@presence/core';

const client = createPresenceClient({
  serverUrl: 'wss://server.com',
  apiKey: 'key',
});

const room = await client.enter(roomId, {
  initialPresence: { name: 'Alice', status: 'online' },
});

// Built-in cursor tracking
document.onmousemove = (e) => {
  room.updateCursor({ x: e.clientX, y: e.clientY });
};

// Automatic presence and cursor sync
room.subscribe('others', (others) => {
  // others includes both presence and cursor data
});
```

### From Yjs (standalone)

If you're using Yjs directly, Presence wraps it with a cleaner API.

#### Before (Yjs standalone):

```typescript
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

const doc = new Y.Doc();
const provider = new WebsocketProvider('wss://server.com', 'room-id', doc);

const ymap = doc.getMap('items');
ymap.set('key', 'value');

ymap.observe((event) => {
  // Handle changes
});

// Awareness for presence
const awareness = provider.awareness;
awareness.setLocalState({ name: 'Alice', cursor: { x: 0, y: 0 } });
awareness.on('change', () => {
  const states = awareness.getStates();
  // Update UI
});
```

#### After (Presence):

```typescript
import { createPresenceClient } from '@presence/core';
// Or use React hooks
import { useMap, usePresence, useCursors } from '@presence/react';

// React approach
function App() {
  const { map, set, delete: del } = useMap('items');
  const [presence, updatePresence] = usePresence();
  const { cursors, updateCursor } = useCursors();

  // Same Yjs CRDT under the hood, cleaner API
  set('key', 'value');
  updatePresence({ name: 'Alice' });
  updateCursor({ x: 100, y: 200 });
}
```

---

## Upgrade Checklist

Use this checklist when upgrading:

- [ ] Update all `@presence/*` packages to the same version
- [ ] Update import statements for renamed functions
- [ ] Update provider component structure
- [ ] Replace deprecated hooks with new equivalents
- [ ] Update cursor tracking to use new API
- [ ] Test presence synchronization
- [ ] Test cursor tracking
- [ ] Test CRDT data sync (maps, arrays, text)
- [ ] Test undo/redo functionality
- [ ] Verify TypeScript types compile correctly
- [ ] Run full test suite
- [ ] Test in production-like environment

## Getting Help

If you encounter issues during migration:

1. Check the [Troubleshooting Guide](./TROUBLESHOOTING.md)
2. Search [GitHub Issues](https://github.com/presence/presence/issues)
3. Ask in [GitHub Discussions](https://github.com/presence/presence/discussions)
4. Review the [API Reference](./api/README.md)
