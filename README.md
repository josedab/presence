# Presence

[![CI](https://github.com/presence/presence/actions/workflows/ci.yml/badge.svg)](https://github.com/presence/presence/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/presence/presence/branch/main/graph/badge.svg)](https://codecov.io/gh/presence/presence)
[![npm version](https://img.shields.io/npm/v/@presence/core.svg)](https://www.npmjs.com/package/@presence/core)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Universal Real-time Collaboration Engine**

Add Figma-like collaboration to any app in days, not months. Drop-in SDK for real-time sync, presence, cursors, and comments.

## Features

- **CRDT-based document sync** - Powered by Yjs for conflict-free collaborative editing
- **Presence system** - Real-time user awareness with custom presence data
- **Cursor tracking** - Smooth interpolated cursors with element-relative positioning
- **Framework SDKs** - First-class React, Vue, and Svelte support
- **Hosted backend** - WebSocket infrastructure with room-based access control

## Quick Start

### Installation

```bash
# React
npm install @presence/react

# Vue
npm install @presence/vue

# Svelte
npm install @presence/svelte

# Core (framework-agnostic)
npm install @presence/core
```

### React Example

```tsx
import { PresenceProvider, RoomProvider, useOthers, useCursors } from '@presence/react';

function App() {
  return (
    <PresenceProvider serverUrl="wss://your-server.com" apiKey="your-api-key">
      <RoomProvider roomId="my-room" initialPresence={{ name: 'Alice', color: '#ff0000' }}>
        <CollaborativeEditor />
      </RoomProvider>
    </PresenceProvider>
  );
}

function CollaborativeEditor() {
  const others = useOthers();
  const { cursors, updateCursor } = useCursors();

  return (
    <div onPointerMove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}>
      <h2>Collaborators: {others.length}</h2>
      {Array.from(cursors.values()).map((cursor) => (
        <div
          key={cursor.user.connectionId}
          style={{
            position: 'fixed',
            left: cursor.x,
            top: cursor.y,
            backgroundColor: cursor.user.presence.color,
          }}
        />
      ))}
    </div>
  );
}
```

## Packages

| Package | Description |
|---------|-------------|
| `@presence/core` | Framework-agnostic core SDK |
| `@presence/react` | React hooks and components |
| `@presence/vue` | Vue composables and components |
| `@presence/svelte` | Svelte stores and components |
| `@presence/server` | WebSocket backend server |
| `@presence/shared` | Shared protocol definitions |

## Development

### Prerequisites

- Node.js >= 18.0.0
- pnpm >= 9.0.0

### Setup

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Start development mode
pnpm dev
```

### Project Structure

```
presence/
├── apps/
│   └── server/          # WebSocket backend service
├── packages/
│   ├── core/            # Core SDK (framework-agnostic)
│   ├── react/           # React SDK
│   ├── vue/             # Vue SDK
│   ├── svelte/          # Svelte SDK
│   ├── shared/          # Protocol definitions
│   ├── eslint-config/   # Shared ESLint config
│   └── typescript-config/ # Shared TypeScript config
└── examples/            # Example applications
```

## API Reference

### PresenceClient

```typescript
const client = createPresenceClient({
  serverUrl: 'wss://your-server.com',
  apiKey: 'your-api-key',
});

// Connect to server
await client.connect();

// Enter a room
const room = await client.enter('my-room', {
  initialPresence: { name: 'Alice' },
});

// Update presence
room.updatePresence({ status: 'typing' });

// Update cursor
room.updateCursor({ x: 100, y: 200 });

// Get other users
const others = room.getOthers();

// Leave room
await room.leave();
```

### React Hooks

```typescript
// Get current user
const self = useSelf();

// Get other users
const others = useOthers();

// Presence state
const [presence, updatePresence] = usePresence();

// Cursors
const { cursors, updateCursor } = useCursors();

// Room status
const { status, error } = useRoom();

// Collaborative data
const { map, set, delete: del } = useMap('myMap');
const { array, push, delete: del } = useArray('myArray');
const { text, insert, delete: del } = useText('myText');

// Undo/redo
const { undo, redo, canUndo, canRedo } = useUndoManager();
```

## Self-Hosting

Run your own Presence server:

```bash
# Using Docker
docker run -p 3000:3000 presence/server

# Environment variables
PRESENCE_PORT=3000
PRESENCE_JWT_SECRET=your-secret
PRESENCE_REDIS_URL=redis://localhost:6379
```

## License

MIT
