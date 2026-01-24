# Frequently Asked Questions

## General

### What is Presence?

Presence is a real-time collaboration engine that provides Figma-like collaboration capabilities as a drop-in SDK. It enables applications to add real-time sync, presence awareness, cursor tracking, and collaborative editing with minimal setup.

### How is Presence different from Firebase Realtime Database or Supabase?

Presence is specifically designed for collaborative features:

| Feature | Presence | Firebase/Supabase |
|---------|----------|-------------------|
| CRDT-based sync | Yes | No |
| Conflict resolution | Automatic | Manual |
| Cursor tracking | Built-in | Custom implementation |
| Presence awareness | Built-in | Limited |
| Offline support | Yes (via CRDTs) | Varies |
| Framework SDKs | React, Vue, Svelte | Generic |

Presence handles the complexity of real-time collaboration, while general-purpose databases require you to build these features yourself.

### What frameworks are supported?

Presence provides first-class support for:
- **React** - Hooks and components via `@presence/react`
- **Vue** - Composables and components via `@presence/vue`
- **Svelte** - Stores and components via `@presence/svelte`

The core SDK (`@presence/core`) is framework-agnostic and works with any JavaScript framework or vanilla JS.

### Is Presence open source?

Yes, Presence is fully open source under the MIT license. You can self-host the server or use our hosted infrastructure.

## Architecture

### What technology powers the real-time sync?

Presence uses [Yjs](https://yjs.dev/), a high-performance CRDT (Conflict-free Replicated Data Type) implementation. This provides:
- Automatic conflict resolution
- Offline support
- Efficient sync protocols
- Support for complex data structures (maps, arrays, text)

### How does Presence handle conflicts?

CRDTs are designed to handle conflicts automatically. When two users make changes simultaneously:
1. Each change is captured with metadata (timestamp, user ID)
2. The CRDT algorithm deterministically merges changes
3. All clients converge to the same state
4. No manual conflict resolution needed

### What's the difference between Presence and Awareness?

- **Presence** is user-defined data that describes the user's state (name, avatar, status, etc.)
- **Awareness** is system-managed data for ephemeral state (cursor position, selection, etc.)

Both are synced in real-time but serve different purposes. Presence data persists with the user, while awareness data is transient.

### How does cursor interpolation work?

Cursor updates are throttled (default 50ms) to reduce network traffic. To make cursors appear smooth, the client interpolates between received positions:

```typescript
const { cursors } = useInterpolatedCursors({
  interpolate: true,
  smoothing: 0.1, // Lower = smoother but more latency
});
```

## Usage

### How do I initialize Presence in my app?

```typescript
// React
import { PresenceProvider, RoomProvider } from '@presence/react';

function App() {
  return (
    <PresenceProvider serverUrl="wss://your-server.com" apiKey="your-key">
      <RoomProvider roomId="my-room" initialPresence={{ name: 'User' }}>
        <YourApp />
      </RoomProvider>
    </PresenceProvider>
  );
}
```

### Can I use multiple rooms simultaneously?

Yes, you can nest multiple `RoomProvider` components or manage rooms programmatically:

```typescript
// Multiple rooms with providers
<RoomProvider roomId="chat">
  <ChatComponent />
</RoomProvider>
<RoomProvider roomId="canvas">
  <CanvasComponent />
</RoomProvider>

// Or programmatically
const room1 = await client.enter('room1');
const room2 = await client.enter('room2');
```

### How do I type presence data with TypeScript?

Define your presence interface and pass it as a generic:

```typescript
interface MyPresence {
  name: string;
  avatar: string;
  status: 'online' | 'away' | 'busy';
}

// React
const [presence, updatePresence] = usePresence<MyPresence>();

// Core
const room = await client.enter<MyPresence>('room-id', {
  initialPresence: { name: 'Alice', avatar: '/alice.png', status: 'online' },
});
```

### How do I handle disconnections?

Presence handles reconnection automatically. You can monitor connection status:

```typescript
// React
const { status, error } = useRoom();

if (status === 'reconnecting') {
  return <div>Reconnecting...</div>;
}

// Core
room.subscribe('status', (status) => {
  console.log('Room status:', status);
});
```

### How do I implement undo/redo?

```typescript
import { useUndoManager } from '@presence/react';

function Editor() {
  const { undo, redo, canUndo, canRedo } = useUndoManager();

  return (
    <div>
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
    </div>
  );
}
```

Note: Only CRDT operations (useMap, useArray, useText) are tracked for undo/redo.

## Performance

### How many concurrent users can a room support?

This depends on your server infrastructure and update frequency. General guidelines:
- **Small rooms (2-10 users)**: Default settings work well
- **Medium rooms (10-50 users)**: Consider increasing throttle intervals
- **Large rooms (50+ users)**: Use optimized hooks like `useOthersMapped`

### How do I optimize for large numbers of users?

1. **Use selective hooks:**
   ```typescript
   // More efficient - only tracks count
   const count = useOthersCount();

   // Less efficient - tracks all user data
   const others = useOthers();
   ```

2. **Map only needed data:**
   ```typescript
   const others = useOthersMapped((user) => ({
     id: user.id,
     name: user.presence.name,
   }));
   ```

3. **Increase throttle intervals:**
   ```typescript
   const { updateCursor } = useCursors({ throttleMs: 100 });
   ```

### What's the latency for updates?

Typical latency depends on:
- Network conditions (usually 20-100ms)
- Throttling settings (default 50-100ms)
- Server location

Total perceived latency is typically 50-200ms for cursor updates.

### How large can documents be?

CRDTs can handle documents with thousands of operations. For very large documents:
- Use lazy loading for sections
- Consider splitting into multiple Yjs documents
- Monitor memory usage

## Self-Hosting

### How do I run my own server?

```bash
# Using Docker
docker run -p 3000:3000 presence/server

# Or from source
cd apps/server
pnpm install
pnpm build
pnpm start
```

### What environment variables are supported?

| Variable | Description | Default |
|----------|-------------|---------|
| `PRESENCE_PORT` | Server port | `3000` |
| `PRESENCE_JWT_SECRET` | JWT signing secret | Required |
| `PRESENCE_REDIS_URL` | Redis URL for scaling | Optional |
| `PRESENCE_LOG_LEVEL` | Log level | `info` |

### Can I scale horizontally?

Yes, with Redis:

```bash
PRESENCE_REDIS_URL=redis://localhost:6379 presence-server
```

Redis is used for:
- Pub/sub for cross-server communication
- Session storage
- Room state persistence

### How do I implement custom authentication?

Override the authentication handler:

```typescript
// Server-side
server.setAuthHandler(async (token) => {
  // Validate token with your auth system
  const user = await verifyToken(token);
  return {
    userId: user.id,
    permissions: user.permissions,
  };
});
```

## Security

### How is data encrypted?

- **In transit**: All WebSocket connections use TLS (wss://)
- **At rest**: Depends on your server/database configuration

### How do I implement room-level permissions?

```typescript
// Server-side auth handler
server.setAuthHandler(async (token, roomId) => {
  const user = await verifyToken(token);
  const canAccess = await checkRoomPermission(user.id, roomId);

  if (!canAccess) {
    throw new Error('Access denied');
  }

  return { userId: user.id };
});
```

### Is presence data persisted?

By default, presence and cursor data is ephemeral and only exists while users are connected. Document data (CRDTs) can be persisted based on your server configuration.

## Troubleshooting

### Where can I find help for specific issues?

See our [Troubleshooting Guide](./TROUBLESHOOTING.md) for common issues and solutions.

### How do I report a bug?

Open an issue on [GitHub](https://github.com/presence/presence/issues) with:
- Package versions
- Framework and version
- Minimal reproduction code
- Expected vs actual behavior
- Error messages/stack traces

### How do I request a feature?

Open a feature request on [GitHub](https://github.com/presence/presence/issues) or start a [Discussion](https://github.com/presence/presence/discussions).

## Contributing

### How can I contribute?

See our [Contributing Guide](../CONTRIBUTING.md) for:
- Development setup
- Code style guidelines
- PR process
- Testing requirements

### What's the project structure?

```
presence/
├── apps/server/         # WebSocket backend
├── packages/core/       # Framework-agnostic SDK
├── packages/react/      # React bindings
├── packages/vue/        # Vue bindings
├── packages/svelte/     # Svelte bindings
├── packages/shared/     # Protocol definitions
└── examples/            # Example applications
```

### How do I run tests?

```bash
# All tests
pnpm test

# Specific package
pnpm --filter @presence/core test

# With coverage
pnpm test:coverage

# E2E tests
pnpm test:e2e
```
