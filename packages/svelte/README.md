# @presence/svelte

[![npm version](https://img.shields.io/npm/v/@presence/svelte.svg)](https://www.npmjs.com/package/@presence/svelte)
[![npm downloads](https://img.shields.io/npm/dm/@presence/svelte.svg)](https://www.npmjs.com/package/@presence/svelte)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Svelte SDK for Presence - add real-time collaboration to your Svelte app.

## Installation

```bash
npm install @presence/svelte
# or
pnpm add @presence/svelte
# or
yarn add @presence/svelte
```

**Peer Dependencies:** Svelte 4 or 5

## Quick Start

```svelte
<script lang="ts">
  import { PresenceProvider, RoomProvider, useOthers, useCursors } from '@presence/svelte';

  const others = useOthers();
  const { cursors, updateCursor } = useCursors();

  function handlePointerMove(e: PointerEvent) {
    updateCursor({ x: e.clientX, y: e.clientY });
  }
</script>

<PresenceProvider serverUrl="wss://your-server.com" apiKey="your-api-key">
  <RoomProvider roomId="my-room" initialPresence={{ name: 'Alice', color: '#ff0000' }}>
    <div on:pointermove={handlePointerMove}>
      <h2>Collaborators: {$others.length}</h2>
      {#each Array.from($cursors.values()) as cursor (cursor.user.connectionId)}
        <div
          style:position="fixed"
          style:left="{cursor.x}px"
          style:top="{cursor.y}px"
          style:background-color={cursor.user.presence.color}
        />
      {/each}
    </div>
  </RoomProvider>
</PresenceProvider>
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

Provides room context for stores. Must be inside `<PresenceProvider>`.

| Prop | Type | Description |
|------|------|-------------|
| `roomId` | `string` | Unique room identifier |
| `initialPresence` | `object` | Initial presence data for current user |

### Stores

All stores are Svelte readable stores. Use the `$` prefix to access values.

#### `useSelf()`

Returns a store of the current user's data.

```svelte
<script>
  const self = useSelf();
</script>

<p>My name: {$self?.presence.name}</p>
```

#### `useOthers()`

Returns a store of other users in the room.

```svelte
<script>
  const others = useOthers();
</script>

<p>Users online: {$others.length}</p>
```

#### `usePresence()`

Returns presence store and update function.

```svelte
<script>
  const { presence, updatePresence } = usePresence();
</script>

<button on:click={() => updatePresence({ status: 'away' })}>
  Go away
</button>
```

#### `useCursors()`

Returns cursor positions store and update function.

```svelte
<script>
  const { cursors, updateCursor } = useCursors();
</script>

<div on:pointermove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}>
  <!-- content -->
</div>
```

#### `useRoom()`

Returns room status store and instance.

```svelte
<script>
  const { status, error, room } = useRoom();
</script>

{#if $status === 'connecting'}
  <p>Connecting...</p>
{/if}
```

#### `useMap(name)`

Collaborative map (key-value store).

```svelte
<script>
  const { map, set, delete: del } = useMap('myMap');
</script>

<button on:click={() => set('count', ($map.get('count') || 0) + 1)}>
  Count: {$map.get('count') || 0}
</button>
```

#### `useArray(name)`

Collaborative array.

```svelte
<script>
  const { array, push, delete: del } = useArray('myArray');
</script>

<ul>
  {#each $array as item, i}
    <li>{item} <button on:click={() => del(i)}>x</button></li>
  {/each}
</ul>
```

#### `useText(name)`

Collaborative text.

```svelte
<script>
  const { text, insert, delete: del } = useText('myText');
</script>

<p>{$text}</p>
```

#### `useUndoManager()`

Undo/redo for collaborative changes.

```svelte
<script>
  const { undo, redo, canUndo, canRedo } = useUndoManager();
</script>

<button on:click={undo} disabled={!$canUndo}>Undo</button>
<button on:click={redo} disabled={!$canRedo}>Redo</button>
```

## TypeScript Support

```svelte
<script lang="ts">
  import type { User } from '@presence/svelte';

  interface MyPresence {
    name: string;
    color: string;
    status: 'active' | 'away';
  }

  const others = useOthers<MyPresence>();
  const { presence, updatePresence } = usePresence<MyPresence>();
</script>
```

## Related Packages

- [@presence/core](https://www.npmjs.com/package/@presence/core) - Framework-agnostic core SDK
- [@presence/react](https://www.npmjs.com/package/@presence/react) - React hooks and components
- [@presence/vue](https://www.npmjs.com/package/@presence/vue) - Vue composables and components

## License

MIT
