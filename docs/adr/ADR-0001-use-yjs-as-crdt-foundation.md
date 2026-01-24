# ADR-0001: Use Yjs as CRDT Foundation

## Status

Accepted

## Context

Building a real-time collaboration engine requires handling concurrent edits from multiple users without conflicts. The fundamental challenge is ensuring that all clients eventually converge to the same state, regardless of the order in which operations arrive.

There are several approaches to solving this problem:

1. **Operational Transformation (OT)**: Used by Google Docs, requires a central server to transform operations. Complex to implement correctly and doesn't work well offline.

2. **Custom CRDT Implementation**: Build our own Conflict-free Replicated Data Types from scratch. Gives maximum control but requires deep expertise and extensive testing.

3. **Existing CRDT Library**: Adopt a battle-tested library like Yjs, Automerge, or Y-Sweet. Faster time to market but creates dependency.

We needed to support:
- Rich text editing (for document collaboration)
- Structured data (maps, arrays) for application state
- Efficient sync protocol for low-latency updates
- Offline editing with eventual consistency
- Small bundle size for client-side SDK

## Decision

We will use **Yjs** as our CRDT foundation, along with its companion libraries `y-protocols` for sync/awareness protocols and `lib0` for binary encoding.

Key factors in this decision:

1. **Proven at Scale**: Yjs powers production systems at companies like Notion, Evernote, and JupyterLab. It has handled billions of operations without data loss.

2. **Comprehensive Data Types**: Yjs provides `Y.Map`, `Y.Array`, `Y.Text`, and `Y.XmlFragment` out of the box, covering our use cases.

3. **Efficient Binary Encoding**: Yjs uses a compact binary format that's 10-100x smaller than JSON for typical documents. This directly impacts network bandwidth and storage costs.

4. **Built-in Sync Protocol**: The `y-protocols` library provides a well-designed three-step sync protocol (state vector exchange, diff computation, incremental updates) that handles all edge cases.

5. **Awareness Protocol**: Yjs includes a separate "awareness" protocol for ephemeral state like cursor positions, which is exactly what we need for presence features.

6. **Active Maintenance**: Yjs is actively maintained with regular releases, security patches, and performance improvements.

7. **Bundle Size**: Yjs core is ~15KB gzipped, fitting within our size budget.

## Consequences

### Positive

- **Rapid Development**: We can focus on SDK ergonomics and framework bindings rather than CRDT internals. Saved months of development time.

- **Proven Reliability**: Yjs has been battle-tested for years. We inherit this reliability rather than discovering edge cases ourselves.

- **Ecosystem Compatibility**: Users can leverage existing Yjs bindings (y-prosemirror, y-monaco, y-codemirror) with our SDK.

- **Binary Efficiency**: The `lib0` encoding is highly optimized. Our protocol inherits this efficiency.

- **Offline Support**: Yjs handles offline edits and merge conflicts automatically. We just need to persist and replay updates.

### Negative

- **Dependency Risk**: We're coupled to Yjs's design decisions and release schedule. If Yjs is abandoned or makes breaking changes, we're affected.

- **Learning Curve**: Team members need to understand Yjs concepts (Y.Doc, transactions, state vectors) to debug issues.

- **Abstraction Leakage**: Some Yjs concepts leak through our API (e.g., `PresenceDocument.ydoc` exposes the underlying Y.Doc). Power users may depend on Yjs internals.

- **Limited Customization**: We can't optimize CRDT behavior for specific use cases. For example, we can't implement custom merge strategies.

### Neutral

- **Versioning**: We pin to Yjs 13.x and will need to coordinate upgrades carefully to avoid breaking changes.

- **Type Safety**: Yjs is written in JavaScript with TypeScript declarations. Some type definitions are incomplete, requiring occasional `as unknown` casts.

## References

- [Yjs Documentation](https://docs.yjs.dev/)
- [CRDT Primer](https://crdt.tech/)
- [Yjs Internals](https://github.com/yjs/yjs/blob/main/INTERNALS.md)
- Related files:
  - `packages/core/src/document.ts` - PresenceDocument wraps Y.Doc
  - `packages/core/src/sync/provider.ts` - Uses y-protocols sync
  - `packages/core/src/awareness.ts` - Uses y-protocols awareness
