# @presence/core

[![npm version](https://img.shields.io/npm/v/@presence/core.svg)](https://www.npmjs.com/package/@presence/core)
[![npm downloads](https://img.shields.io/npm/dm/@presence/core.svg)](https://www.npmjs.com/package/@presence/core)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Framework-agnostic core SDK for Presence - the real-time collaboration engine.

## Installation

```bash
npm install @presence/core
# or
pnpm add @presence/core
# or
yarn add @presence/core
```

## Quick Start

```typescript
import { createPresenceClient } from '@presence/core';

// Create a client
const client = createPresenceClient({
  serverUrl: 'wss://your-server.com',
  apiKey: 'your-api-key',
});

// Connect to the server
await client.connect();

// Enter a room
const room = await client.enter('my-room', {
  initialPresence: { name: 'Alice', status: 'active' },
});

// Update presence
room.updatePresence({ status: 'typing' });

// Update cursor position
room.updateCursor({ x: 100, y: 200 });

// Get other users in the room
const others = room.getOthers();

// Subscribe to changes
const unsubscribe = room.subscribe('others', (others) => {
  console.log('Users changed:', others);
});

// Leave the room when done
await room.leave();
```

## API Reference

### `createPresenceClient(options)`

Creates a new Presence client instance.

| Option | Type | Description |
|--------|------|-------------|
| `serverUrl` | `string` | WebSocket server URL |
| `apiKey` | `string` | API key for authentication |
| `autoConnect` | `boolean` | Auto-connect on creation (default: `false`) |

### `PresenceClient`

| Method | Description |
|--------|-------------|
| `connect()` | Connect to the server |
| `disconnect()` | Disconnect from the server |
| `enter(roomId, options)` | Enter a room |
| `getStatus()` | Get connection status |

### `Room`

| Method | Description |
|--------|-------------|
| `updatePresence(data)` | Update user presence data |
| `updateCursor(position)` | Update cursor position |
| `getOthers()` | Get list of other users |
| `getSelf()` | Get current user data |
| `subscribe(event, callback)` | Subscribe to room events |
| `leave()` | Leave the room |

### Room Events

| Event | Description |
|-------|-------------|
| `'others'` | Other users changed |
| `'self'` | Current user data changed |
| `'status'` | Room connection status changed |
| `'error'` | Error occurred |

## TypeScript Support

This package is written in TypeScript and includes full type definitions.

```typescript
import type { PresenceClient, Room, User, Presence } from '@presence/core';

interface MyPresence {
  name: string;
  status: 'active' | 'away' | 'busy';
  avatar?: string;
}

const room = await client.enter<MyPresence>('my-room', {
  initialPresence: { name: 'Alice', status: 'active' },
});
```

## Related Packages

- [@presence/react](https://www.npmjs.com/package/@presence/react) - React hooks and components
- [@presence/vue](https://www.npmjs.com/package/@presence/vue) - Vue composables and components
- [@presence/svelte](https://www.npmjs.com/package/@presence/svelte) - Svelte stores and components

## License

MIT
