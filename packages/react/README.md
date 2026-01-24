# @presence/react

[![npm version](https://img.shields.io/npm/v/@presence/react.svg)](https://www.npmjs.com/package/@presence/react)
[![npm downloads](https://img.shields.io/npm/dm/@presence/react.svg)](https://www.npmjs.com/package/@presence/react)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

React SDK for Presence - add real-time collaboration to your React app.

## Installation

```bash
npm install @presence/react
# or
pnpm add @presence/react
# or
yarn add @presence/react
```

**Peer Dependencies:** React 18 or 19

## Quick Start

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

## API Reference

### Providers

#### `<PresenceProvider>`

Wraps your app and manages the Presence client connection.

| Prop | Type | Description |
|------|------|-------------|
| `serverUrl` | `string` | WebSocket server URL |
| `apiKey` | `string` | API key for authentication |
| `autoConnect` | `boolean` | Auto-connect on mount (default: `true`) |

#### `<RoomProvider>`

Provides room context for hooks. Must be inside `<PresenceProvider>`.

| Prop | Type | Description |
|------|------|-------------|
| `roomId` | `string` | Unique room identifier |
| `initialPresence` | `object` | Initial presence data for current user |

### Hooks

#### `useSelf()`

Returns the current user's data.

```tsx
const self = useSelf();
// { connectionId, presence, cursor }
```

#### `useOthers()`

Returns an array of other users in the room.

```tsx
const others = useOthers();
// [{ connectionId, presence, cursor }, ...]
```

#### `usePresence()`

Returns and updates the current user's presence.

```tsx
const [presence, updatePresence] = usePresence();
updatePresence({ status: 'typing' });
```

#### `useCursors()`

Returns cursor positions and update function.

```tsx
const { cursors, updateCursor } = useCursors();
updateCursor({ x: 100, y: 200 });
```

#### `useRoom()`

Returns room status and instance.

```tsx
const { status, error, room } = useRoom();
// status: 'connecting' | 'connected' | 'disconnected' | 'error'
```

#### `useMap(name)`

Collaborative map (key-value store).

```tsx
const { map, set, delete: del } = useMap('myMap');
set('key', 'value');
```

#### `useArray(name)`

Collaborative array.

```tsx
const { array, push, delete: del } = useArray('myArray');
push('item');
```

#### `useText(name)`

Collaborative text.

```tsx
const { text, insert, delete: del } = useText('myText');
insert(0, 'Hello');
```

#### `useUndoManager()`

Undo/redo for collaborative changes.

```tsx
const { undo, redo, canUndo, canRedo } = useUndoManager();
```

## TypeScript Support

```tsx
import type { User } from '@presence/react';

interface MyPresence {
  name: string;
  color: string;
  status: 'active' | 'away';
}

function MyComponent() {
  const others = useOthers<MyPresence>();
  const [presence, updatePresence] = usePresence<MyPresence>();
}
```

## Related Packages

- [@presence/core](https://www.npmjs.com/package/@presence/core) - Framework-agnostic core SDK
- [@presence/vue](https://www.npmjs.com/package/@presence/vue) - Vue composables and components
- [@presence/svelte](https://www.npmjs.com/package/@presence/svelte) - Svelte stores and components

## License

MIT
