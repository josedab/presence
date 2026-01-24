# ADR-0002: Framework-Agnostic Core with Thin Bindings

## Status

Accepted

## Context

Modern frontend development is fragmented across multiple frameworks: React, Vue, Svelte, Angular, and others. Each has different paradigms for state management and component lifecycle.

When building a collaboration SDK, we faced a choice:

1. **Framework-First**: Build for one framework (likely React given market share), then port to others. Risk: ports become second-class citizens with inconsistent APIs.

2. **Framework-Agnostic**: Build a pure TypeScript/JavaScript core, then create thin bindings for each framework. Risk: may not feel "native" to any framework.

3. **Multiple SDKs**: Build separate, independent SDKs for each framework. Risk: maintenance burden multiplies, features diverge.

Our target audience includes:
- React developers (largest segment)
- Vue developers (growing, especially in enterprise)
- Svelte developers (smaller but passionate)
- Vanilla JS/TypeScript users (often building custom solutions)

## Decision

We will build a **framework-agnostic core** (`@presence/core`) with **thin framework bindings** (`@presence/react`, `@presence/vue`, `@presence/svelte`).

The core package:
- Contains all business logic: connection management, sync, presence, cursors
- Has zero framework dependencies
- Exposes classes and functions that work in any JavaScript environment
- Uses standard patterns: EventEmitter, Promises, callbacks

Framework bindings:
- Are thin wrappers (< 500 lines each)
- Provide idiomatic APIs for each framework (hooks for React, composables for Vue, stores for Svelte)
- Handle framework-specific reactivity and lifecycle
- Re-export core types for convenience

```
@presence/shared (protocol definitions)
    ↓
@presence/core (framework-agnostic SDK)
    ↓
┌───────────────┬───────────────┬───────────────┐
│ @presence/react │ @presence/vue │ @presence/svelte │
└───────────────┴───────────────┴───────────────┘
```

## Consequences

### Positive

- **Single Source of Truth**: All business logic lives in `@presence/core`. Bug fixes and features automatically benefit all frameworks.

- **Consistent Behavior**: Users switching between frameworks get identical functionality. Documentation for core concepts applies everywhere.

- **Lighter Maintenance**: Framework bindings are thin enough that one developer can maintain all of them. Most changes happen in core.

- **Vanilla JS Support**: Users can use `@presence/core` directly without any framework, enabling custom integrations.

- **Testing Efficiency**: Core logic can be tested once without framework-specific test setups. Framework bindings only need integration tests.

- **Bundle Size Control**: Each framework binding adds minimal overhead (~2-5KB gzipped) on top of core.

### Negative

- **Indirection**: Debugging may require tracing through binding → core → Yjs layers. Stack traces are longer.

- **API Design Constraints**: Core API must be generic enough to wrap idiomatically in all frameworks. Some framework-specific optimizations aren't possible.

- **React Specifics**: React's concurrent mode and Suspense have unique requirements. Our generic approach may not leverage React-specific optimizations.

- **Learning Curve**: Contributors need to understand the layered architecture. Changes often span multiple packages.

### Neutral

- **TypeScript Generics**: We use generics extensively (e.g., `Room<TPresence>`) to maintain type safety across the boundary. This works well but adds complexity.

- **React Context vs Props**: We chose Context for React bindings (via `RoomProvider`), which is idiomatic but means components must be descendants of the provider.

## Implementation Details

### Core Classes

```typescript
// packages/core/src/client.ts
export class PresenceClient {
  connect(): Promise<void>
  enter<T>(roomId: string, options?: EnterRoomOptions<T>): Room<T>
  leave(roomId: string): void
}

// packages/core/src/room.ts
export class Room<TPresence> {
  subscribe(event: string, callback: Function): () => void
  updatePresence(presence: Partial<TPresence>): void
  // ... pure TypeScript, no framework deps
}
```

### React Binding Example

```typescript
// packages/react/src/hooks/use-others.ts
export function useOthers<T>(): User<T>[] {
  const room = useRoom<T>();
  return useSyncExternalStore(
    (callback) => room.subscribe('others', callback),
    () => room.getOthers()
  );
}
```

### Vue Binding Example

```typescript
// packages/vue/src/composables/use-others.ts
export function useOthers<T>(): ComputedRef<User<T>[]> {
  const room = useRoom<T>();
  const others = ref<User<T>[]>(room.getOthers());

  onMounted(() => {
    const unsub = room.subscribe('others', (value) => {
      others.value = value;
    });
    onUnmounted(unsub);
  });

  return computed(() => others.value);
}
```

## References

- Related files:
  - `packages/core/` - Framework-agnostic core
  - `packages/react/src/hooks/` - React hooks wrapping core
  - `packages/vue/src/composables/` - Vue composables wrapping core
  - `packages/svelte/src/stores/` - Svelte stores wrapping core
