# @presence/vue

[![npm version](https://img.shields.io/npm/v/@presence/vue.svg)](https://www.npmjs.com/package/@presence/vue)
[![npm downloads](https://img.shields.io/npm/dm/@presence/vue.svg)](https://www.npmjs.com/package/@presence/vue)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Vue SDK for Presence - add real-time collaboration to your Vue app.

## Installation

```bash
npm install @presence/vue
# or
pnpm add @presence/vue
# or
yarn add @presence/vue
```

**Peer Dependencies:** Vue 3.4+

## Quick Start

```vue
<script setup lang="ts">
import { PresenceProvider, RoomProvider, useOthers, useCursors } from '@presence/vue';

const others = useOthers();
const { cursors, updateCursor } = useCursors();

function handlePointerMove(e: PointerEvent) {
  updateCursor({ x: e.clientX, y: e.clientY });
}
</script>

<template>
  <PresenceProvider serverUrl="wss://your-server.com" apiKey="your-api-key">
    <RoomProvider roomId="my-room" :initialPresence="{ name: 'Alice', color: '#ff0000' }">
      <div @pointermove="handlePointerMove">
        <h2>Collaborators: {{ others.length }}</h2>
        <div
          v-for="cursor in cursors.values()"
          :key="cursor.user.connectionId"
          :style="{
            position: 'fixed',
            left: cursor.x + 'px',
            top: cursor.y + 'px',
            backgroundColor: cursor.user.presence.color,
          }"
        />
      </div>
    </RoomProvider>
  </PresenceProvider>
</template>
```

## API Reference

### Components

#### `<PresenceProvider>`

Wraps your app and manages the Presence client connection.

| Prop | Type | Description |
|------|------|-------------|
| `serverUrl` | `string` | WebSocket server URL |
| `apiKey` | `string` | API key for authentication |
| `autoConnect` | `boolean` | Auto-connect on mount (default: `true`) |

#### `<RoomProvider>`

Provides room context for composables. Must be inside `<PresenceProvider>`.

| Prop | Type | Description |
|------|------|-------------|
| `roomId` | `string` | Unique room identifier |
| `initialPresence` | `object` | Initial presence data for current user |

### Composables

#### `useSelf()`

Returns a reactive ref of the current user's data.

```ts
const self = useSelf();
// self.value = { connectionId, presence, cursor }
```

#### `useOthers()`

Returns a reactive ref of other users in the room.

```ts
const others = useOthers();
// others.value = [{ connectionId, presence, cursor }, ...]
```

#### `usePresence()`

Returns and updates the current user's presence.

```ts
const { presence, updatePresence } = usePresence();
updatePresence({ status: 'typing' });
```

#### `useCursors()`

Returns cursor positions and update function.

```ts
const { cursors, updateCursor } = useCursors();
updateCursor({ x: 100, y: 200 });
```

#### `useRoom()`

Returns room status and instance.

```ts
const { status, error, room } = useRoom();
// status.value: 'connecting' | 'connected' | 'disconnected' | 'error'
```

#### `useMap(name)`

Collaborative map (key-value store).

```ts
const { map, set, delete: del } = useMap('myMap');
set('key', 'value');
```

#### `useArray(name)`

Collaborative array.

```ts
const { array, push, delete: del } = useArray('myArray');
push('item');
```

#### `useText(name)`

Collaborative text.

```ts
const { text, insert, delete: del } = useText('myText');
insert(0, 'Hello');
```

#### `useUndoManager()`

Undo/redo for collaborative changes.

```ts
const { undo, redo, canUndo, canRedo } = useUndoManager();
```

## TypeScript Support

```ts
import type { User } from '@presence/vue';

interface MyPresence {
  name: string;
  color: string;
  status: 'active' | 'away';
}

const others = useOthers<MyPresence>();
const { presence, updatePresence } = usePresence<MyPresence>();
```

## Related Packages

- [@presence/core](https://www.npmjs.com/package/@presence/core) - Framework-agnostic core SDK
- [@presence/react](https://www.npmjs.com/package/@presence/react) - React hooks and components
- [@presence/svelte](https://www.npmjs.com/package/@presence/svelte) - Svelte stores and components

## License

MIT
