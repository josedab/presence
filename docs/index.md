---
layout: home

hero:
  name: Presence
  text: Universal Real-time Collaboration Engine
  tagline: Add Figma-like collaboration to any app in days, not months. Drop-in SDK for real-time sync, presence, cursors, and comments.
  image:
    src: /logo.svg
    alt: Presence
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: View on GitHub
      link: https://github.com/presence/presence

features:
  - icon: 🔄
    title: CRDT-based Document Sync
    details: Powered by Yjs for conflict-free collaborative editing. No more merge conflicts or lost data.
  - icon: 👥
    title: Real-time Presence
    details: Know who's online and what they're doing with customizable presence data.
  - icon: 🖱️
    title: Cursor Tracking
    details: Smooth, interpolated cursors with element-relative positioning for pixel-perfect tracking.
  - icon: ⚡
    title: Framework SDKs
    details: First-class support for React, Vue, and Svelte with framework-agnostic core.
  - icon: 🔒
    title: Self-Hostable
    details: Run your own server with Docker or use our managed infrastructure.
  - icon: 📝
    title: TypeScript First
    details: Full type safety with generics for presence data and collaborative structures.
---

## Quick Start

### Installation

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

```bash [Core]
npm install @presence/core
```

:::

### Basic Usage

::: code-group

```tsx [React]
import { PresenceProvider, RoomProvider, useOthers } from '@presence/react';

function App() {
  return (
    <PresenceProvider serverUrl="wss://your-server.com" apiKey="your-key">
      <RoomProvider roomId="my-room" initialPresence={{ name: 'Alice' }}>
        <Collaborators />
      </RoomProvider>
    </PresenceProvider>
  );
}

function Collaborators() {
  const others = useOthers();
  return <div>Online: {others.length + 1}</div>;
}
```

```vue [Vue]
<script setup>
import { PresenceProvider, RoomProvider, useOthers } from '@presence/vue';

const others = useOthers();
</script>

<template>
  <PresenceProvider serverUrl="wss://your-server.com" apiKey="your-key">
    <RoomProvider roomId="my-room" :initialPresence="{ name: 'Alice' }">
      <div>Online: {{ others.length + 1 }}</div>
    </RoomProvider>
  </PresenceProvider>
</template>
```

```svelte [Svelte]
<script>
  import { PresenceProvider, RoomProvider, useOthers } from '@presence/svelte';

  const others = useOthers();
</script>

<PresenceProvider serverUrl="wss://your-server.com" apiKey="your-key">
  <RoomProvider roomId="my-room" initialPresence={{ name: 'Alice' }}>
    <div>Online: {$others.length + 1}</div>
  </RoomProvider>
</PresenceProvider>
```

:::

## Why Presence?

| Feature | Presence | DIY Solution |
|---------|----------|--------------|
| Setup Time | Hours | Weeks/Months |
| Conflict Resolution | Automatic (CRDT) | Manual |
| Cursor Sync | Built-in | Build from scratch |
| Offline Support | Yes | Complex |
| Type Safety | Full TypeScript | Varies |
| Framework Support | React, Vue, Svelte | Custom |

## Packages

| Package | Description | Version |
|---------|-------------|---------|
| `@presence/core` | Framework-agnostic SDK | [![npm](https://img.shields.io/npm/v/@presence/core.svg)](https://www.npmjs.com/package/@presence/core) |
| `@presence/react` | React hooks & components | [![npm](https://img.shields.io/npm/v/@presence/react.svg)](https://www.npmjs.com/package/@presence/react) |
| `@presence/vue` | Vue composables & components | [![npm](https://img.shields.io/npm/v/@presence/vue.svg)](https://www.npmjs.com/package/@presence/vue) |
| `@presence/svelte` | Svelte stores & components | [![npm](https://img.shields.io/npm/v/@presence/svelte.svg)](https://www.npmjs.com/package/@presence/svelte) |
