# Presence - Developer Context

This document provides context for AI assistants and developers working on the Presence codebase.

## Project Overview

Presence is a real-time collaboration engine that provides Figma-like collaboration capabilities as a drop-in SDK. It enables apps to add real-time sync, presence awareness, cursor tracking, and collaborative editing.

## Architecture

### Monorepo Structure

```
presence/
├── apps/server/         # Fastify + WebSocket backend
├── packages/core/       # Framework-agnostic SDK
├── packages/react/      # React bindings
├── packages/vue/        # Vue bindings
├── packages/svelte/     # Svelte bindings
├── packages/shared/     # Protocol definitions
└── examples/            # Example applications
```

### Key Technologies

- **Yjs** - CRDT implementation for conflict-free sync
- **y-protocols** - Yjs sync and awareness protocols
- **Fastify** - HTTP/WebSocket server framework
- **ws** - WebSocket client/server library
- **Zod** - Schema validation
- **Turborepo** - Monorepo build orchestration
- **pnpm** - Package manager
- **Vitest** - Testing framework
- **tsup** - Build tool

## Core Concepts

### Connection Flow

1. Client creates `PresenceClient` with server URL and auth
2. Client connects via WebSocket
3. Client enters rooms with `client.enter(roomId)`
4. Server syncs Yjs document state
5. Client receives awareness updates from other users

### Message Protocol

All messages use binary encoding for efficiency. Message types are defined in `@presence/shared`:

- `CONNECT/CONNECT_ACK` - Initial handshake
- `JOIN_ROOM/LEAVE_ROOM` - Room membership
- `SYNC_*` - Yjs document sync
- `AWARENESS_*` - User awareness (presence, cursors)
- `PRESENCE_UPDATE` - Custom presence data
- `CURSOR_UPDATE` - Cursor position updates

### Presence vs Awareness

- **Presence** - User-defined data (name, avatar, status)
- **Awareness** - System-managed data (cursor position, selection)

Both are synced via Yjs awareness protocol but exposed differently.

## Code Patterns

### Event Subscription Pattern

All subscriptions return unsubscribe functions:

```typescript
const unsubscribe = room.subscribe('others', (others) => {
  console.log(others);
});

// Later
unsubscribe();
```

### Error Handling

Use typed errors from `@presence/core/errors`:

```typescript
import { createConnectionError, isPresenceError } from '@presence/core';

try {
  await client.connect();
} catch (error) {
  if (isPresenceError(error)) {
    console.log(error.code, error.message);
  }
}
```

### Throttling

Presence and cursor updates are throttled to reduce network traffic:

```typescript
// Default throttle times
const CURSOR_THROTTLE = 50; // 50ms
const PRESENCE_THROTTLE = 100; // 100ms
```

## Development Commands

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Run specific package tests
pnpm --filter @presence/core test

# Development mode (watch)
pnpm dev

# Type checking
pnpm typecheck

# Linting
pnpm lint

# Start server
pnpm --filter @presence/server dev
```

## Testing Guidelines

### Unit Tests

- Place tests in `tests/` directory alongside source
- Use Vitest with globals enabled
- Mock WebSocket connections for client tests
- Test state transformations and protocol encoding

### Integration Tests

- Test full client-server communication
- Use real WebSocket connections
- Test multi-client scenarios
- Test reconnection logic

## Package Dependencies

```
@presence/shared (no deps)
    ↓
@presence/core (depends on shared, yjs)
    ↓
@presence/react (depends on core, react)
@presence/vue (depends on core, vue)
@presence/svelte (depends on core, svelte)
```

## Key Files

| File | Purpose |
|------|---------|
| `packages/core/src/client.ts` | Main PresenceClient class |
| `packages/core/src/room.ts` | Room instance management |
| `packages/core/src/sync/provider.ts` | Yjs sync provider |
| `packages/core/src/connection/websocket.ts` | WebSocket management |
| `apps/server/src/server.ts` | Backend server setup |
| `apps/server/src/rooms/room-manager.ts` | Server-side room handling |

## Common Tasks

### Adding a New Event Type

1. Add to `MessageType` enum in `packages/shared/src/index.ts`
2. Add message interface in shared package
3. Handle in encoder/decoder in core package
4. Handle in server sync handlers

### Adding a New Hook (React)

1. Create hook in `packages/react/src/hooks/`
2. Use `useRoom()` context to access room instance
3. Use `useSyncExternalStore` for reactive state
4. Export from `packages/react/src/index.ts`

### Adding Server Configuration

1. Add to Zod schema in `apps/server/src/config/`
2. Add environment variable handling
3. Document in `.env.example`
