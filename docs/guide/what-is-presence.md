# What is Presence?

Presence is a real-time collaboration engine that enables you to add Figma-like collaboration features to any application. It provides a complete solution for:

- **Real-time presence** - Know who's online and their status
- **Cursor tracking** - See where other users are pointing
- **Collaborative data** - Sync documents with automatic conflict resolution
- **Undo/redo** - Built-in history management

## Key Features

### CRDT-based Sync

Presence uses [Yjs](https://yjs.dev/), a high-performance CRDT (Conflict-free Replicated Data Type) implementation. This means:

- **No conflicts** - Changes from multiple users merge automatically
- **Offline support** - Changes sync when reconnected
- **Efficient** - Only deltas are sent over the wire

### Framework Support

First-class support for popular frameworks:

| Framework | Package | Status |
|-----------|---------|--------|
| React | `@presence/react` | Stable |
| Vue | `@presence/vue` | Stable |
| Svelte | `@presence/svelte` | Stable |
| Vanilla JS | `@presence/core` | Stable |

### Self-Hostable

Run Presence on your own infrastructure:

```bash
docker run -p 3000:3000 presence/server
```

Or use our managed cloud service for zero-maintenance deployment.

## How It Works

```
┌─────────────────┐     ┌─────────────────┐
│   Your App      │     │   Your App      │
│   (Client 1)    │     │   (Client 2)    │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │  WebSocket            │  WebSocket
         │                       │
         └───────────┬───────────┘
                     │
              ┌──────┴──────┐
              │   Presence  │
              │   Server    │
              │             │
              │  - Rooms    │
              │  - Sync     │
              │  - Auth     │
              └─────────────┘
```

1. **Clients connect** to the Presence server via WebSocket
2. **Clients join rooms** to collaborate with others
3. **State syncs** automatically using Yjs CRDT
4. **Presence and cursors** update in real-time

## Comparison

| Feature | Presence | Firebase | Socket.IO | Liveblocks |
|---------|----------|----------|-----------|------------|
| CRDT Sync | ✅ | ❌ | ❌ | ✅ |
| Presence | ✅ Built-in | ⚠️ Manual | ⚠️ Manual | ✅ Built-in |
| Cursors | ✅ Built-in | ❌ | ❌ | ✅ Built-in |
| Offline | ✅ | ✅ | ❌ | ✅ |
| Self-host | ✅ | ❌ | ✅ | ❌ |
| Open Source | ✅ | ❌ | ✅ | ❌ |

## Use Cases

Presence is ideal for:

- **Design tools** - Figma-like cursor tracking
- **Document editors** - Google Docs-like collaboration
- **Whiteboards** - Real-time drawing and annotation
- **Project management** - Live updates and presence
- **Code editors** - Pair programming features
- **Gaming** - Multiplayer state sync

## Architecture

Presence is built on proven technologies:

- **Yjs** - Battle-tested CRDT library
- **WebSocket** - Low-latency bi-directional communication
- **TypeScript** - Full type safety
- **Fastify** - High-performance server framework

## Getting Started

Ready to add collaboration to your app?

[Get Started →](/guide/getting-started)
