# Getting Started

This guide will help you get started with Presence in your application.

## Prerequisites

- Node.js 18.0.0 or higher
- npm, pnpm, or yarn

## Installation

Choose the package for your framework:

::: code-group

```bash [React]
npm install @presence/react
```

```bash [Vue]
npm install @presence/vue
```

```bash [Svelte]
npm install @presence/svelte
```

```bash [Core (Vanilla JS)]
npm install @presence/core
```

:::

## Quick Setup

### 1. Set Up the Provider

Wrap your application with the Presence providers:

::: code-group

```tsx [React]
import { PresenceProvider, RoomProvider } from '@presence/react';

function App() {
  return (
    <PresenceProvider
      serverUrl="wss://your-server.com"
      apiKey="your-api-key"
    >
      <RoomProvider
        roomId="my-room"
        initialPresence={{ name: 'User', color: '#ff0000' }}
      >
        <YourApp />
      </RoomProvider>
    </PresenceProvider>
  );
}
```

```vue [Vue]
<script setup lang="ts">
import { PresenceProvider, RoomProvider } from '@presence/vue';
</script>

<template>
  <PresenceProvider serverUrl="wss://your-server.com" apiKey="your-api-key">
    <RoomProvider roomId="my-room" :initialPresence="{ name: 'User', color: '#ff0000' }">
      <YourApp />
    </RoomProvider>
  </PresenceProvider>
</template>
```

```svelte [Svelte]
<script>
  import { PresenceProvider, RoomProvider } from '@presence/svelte';
</script>

<PresenceProvider serverUrl="wss://your-server.com" apiKey="your-api-key">
  <RoomProvider roomId="my-room" initialPresence={{ name: 'User', color: '#ff0000' }}>
    <YourApp />
  </RoomProvider>
</PresenceProvider>
```

:::

### 2. Use Presence Hooks

Access presence data in your components:

::: code-group

```tsx [React]
import { useOthers, useSelf, usePresence } from '@presence/react';

function Collaborators() {
  const others = useOthers();
  const self = useSelf();
  const [presence, updatePresence] = usePresence();

  return (
    <div>
      <p>You: {self?.presence.name}</p>
      <p>Others online: {others.length}</p>
      <ul>
        {others.map((user) => (
          <li key={user.id}>{user.presence.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

```vue [Vue]
<script setup lang="ts">
import { useOthers, useSelf, usePresence } from '@presence/vue';

const others = useOthers();
const self = useSelf();
const { presence, updatePresence } = usePresence();
</script>

<template>
  <div>
    <p>You: {{ self?.presence.name }}</p>
    <p>Others online: {{ others.length }}</p>
    <ul>
      <li v-for="user in others" :key="user.id">
        {{ user.presence.name }}
      </li>
    </ul>
  </div>
</template>
```

```svelte [Svelte]
<script>
  import { useOthers, useSelf, usePresence } from '@presence/svelte';

  const others = useOthers();
  const self = useSelf();
  const { presence, updatePresence } = usePresence();
</script>

<div>
  <p>You: {$self?.presence.name}</p>
  <p>Others online: {$others.length}</p>
  <ul>
    {#each $others as user (user.id)}
      <li>{user.presence.name}</li>
    {/each}
  </ul>
</div>
```

:::

### 3. Add Cursor Tracking

Enable real-time cursor sync:

::: code-group

```tsx [React]
import { useCursors, Cursors } from '@presence/react';

function Canvas() {
  const { updateCursor } = useCursors();

  return (
    <div
      onPointerMove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}
      onPointerLeave={() => updateCursor(null)}
    >
      <Cursors />
      {/* Your canvas content */}
    </div>
  );
}
```

```vue [Vue]
<script setup lang="ts">
import { useCursors, Cursors } from '@presence/vue';

const { cursors, updateCursor } = useCursors();

function handleMove(e: PointerEvent) {
  updateCursor({ x: e.clientX, y: e.clientY });
}
</script>

<template>
  <div @pointermove="handleMove" @pointerleave="updateCursor(null)">
    <Cursors />
    <!-- Your canvas content -->
  </div>
</template>
```

```svelte [Svelte]
<script>
  import { useCursors, Cursors } from '@presence/svelte';

  const { cursors, updateCursor } = useCursors();
</script>

<div
  on:pointermove={(e) => updateCursor({ x: e.clientX, y: e.clientY })}
  on:pointerleave={() => updateCursor(null)}
>
  <Cursors />
  <!-- Your canvas content -->
</div>
```

:::

## Next Steps

- [Core Concepts](/guide/rooms) - Learn about rooms, presence, and cursors
- [Collaborative Data](/guide/collaborative-data) - Sync maps, arrays, and text
- [TypeScript](/guide/typescript) - Type your presence data
- [Self-Hosting](/guide/self-hosting) - Run your own server

## Examples

Check out our [example applications](/examples/) for complete implementations:

- [React Basic](/examples/react-basic) - Cursor tracking and presence
- [Vue Basic](/examples/vue-basic) - Vue 3 implementation
- [Svelte Basic](/examples/svelte-basic) - Svelte implementation
