# Architecture Decision Records

This directory contains Architecture Decision Records (ADRs) for the Presence project.

ADRs document significant architectural decisions made during the development of this real-time collaboration engine. They help new team members understand "why is it built this way?" and provide historical context for future decisions.

## Index

| ADR | Title | Status |
|-----|-------|--------|
| [ADR-0001](./ADR-0001-use-yjs-as-crdt-foundation.md) | Use Yjs as CRDT Foundation | Accepted |
| [ADR-0002](./ADR-0002-framework-agnostic-core.md) | Framework-Agnostic Core with Thin Bindings | Accepted |
| [ADR-0003](./ADR-0003-binary-protocol-over-websocket.md) | Binary Protocol over WebSocket | Accepted |
| [ADR-0004](./ADR-0004-monorepo-with-pnpm-turborepo.md) | Monorepo with pnpm and Turborepo | Accepted |
| [ADR-0005](./ADR-0005-separate-awareness-from-presence.md) | Separate Awareness from Presence | Accepted |
| [ADR-0006](./ADR-0006-exponential-backoff-reconnection.md) | Exponential Backoff with Jitter for Reconnection | Accepted |
| [ADR-0007](./ADR-0007-pluggable-storage-adapter.md) | Pluggable Storage Adapter Pattern | Accepted |
| [ADR-0008](./ADR-0008-event-emitter-unsubscribe-pattern.md) | Event Emitter with Unsubscribe Functions | Accepted |
| [ADR-0009](./ADR-0009-cursor-throttling-interpolation.md) | Throttling and Interpolation for Cursors | Accepted |
| [ADR-0010](./ADR-0010-server-mediated-room-state.md) | Server-Mediated Room State | Accepted |
| [ADR-0011](./ADR-0011-typed-error-hierarchy.md) | Comprehensive Typed Error Hierarchy | Accepted |
| [ADR-0012](./ADR-0012-offline-first-indexeddb.md) | Offline-First with IndexedDB Persistence | Accepted |

## ADR Format

Each ADR follows this structure:

- **Title**: ADR-NNNN: Short Decision Title
- **Status**: Accepted, Superseded, or Deprecated
- **Context**: What prompted this decision?
- **Decision**: What was decided?
- **Consequences**: Tradeoffs, implications, what this enabled/prevented

## Story Arc

These ADRs tell the story of building a production-grade collaboration engine:

1. **Foundation** (ADR-0001, 0003): Chose Yjs and binary protocol for proven, efficient sync
2. **Architecture** (ADR-0002, 0004): Structured for reuse across frameworks with clean boundaries
3. **Reliability** (ADR-0006, 0010): Handled network failures and room state consistently
4. **Performance** (ADR-0009, 0003): Optimized for real-time cursor/presence at scale
5. **Developer Experience** (ADR-0008, 0011): Made SDK ergonomic with modern patterns
6. **Deployment Flexibility** (ADR-0007, 0012): Supported various storage and offline scenarios

## Creating a New ADR

1. Copy an existing ADR as a template
2. Create a new file: `ADR-NNNN-short-title.md`
3. Fill in all sections thoroughly
4. Update the index in this README
5. Submit a PR for review
