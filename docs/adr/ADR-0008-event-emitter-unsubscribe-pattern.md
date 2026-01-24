# ADR-0008: Event Emitter with Unsubscribe Functions

## Status

Accepted

## Context

Real-time collaboration involves many event subscriptions:
- Connection status changes
- Room members joining/leaving
- Document updates
- Cursor movements
- Presence changes

Traditional Node.js EventEmitter uses named methods for subscription management:

```javascript
// Traditional pattern
emitter.on('event', handler);
emitter.removeListener('event', handler);
// or
emitter.off('event', handler);
```

This pattern has issues in modern frontend frameworks:

1. **Handler Reference**: You must keep a reference to the exact handler function to unsubscribe. Arrow functions in render don't work.

2. **Memory Leaks**: Forgetting to call `removeListener` causes leaks. Common in React where cleanup is easy to miss.

3. **Cleanup Verbosity**: React's `useEffect` cleanup becomes verbose:
   ```javascript
   useEffect(() => {
     const handler = (data) => setState(data);
     emitter.on('event', handler);
     return () => emitter.removeListener('event', handler);
   }, []);
   ```

4. **Type Safety**: Hard to type the relationship between event names and handler signatures.

Modern React patterns (hooks, Suspense) favor a different approach where subscriptions return cleanup functions.

## Decision

We will implement a **custom EventEmitter** where `subscribe/on` returns an unsubscribe function, and provide full TypeScript generics for type safety.

### API Design

```typescript
// Subscribe returns unsubscribe function
const unsubscribe = room.subscribe('others', (others) => {
  console.log(others);
});

// Later, just call the returned function
unsubscribe();
```

### Type-Safe Events

```typescript
// Define event types
interface RoomEvents {
  others: [User[]];           // others changed
  presence: [PresenceState];  // self presence changed
  cursors: [Cursor[]];        // cursors changed
  status: [ConnectionStatus]; // connection status changed
}

// EventEmitter is generic
class Room extends EventEmitter<RoomEvents> {
  // subscribe is fully typed
  subscribe<K extends keyof RoomEvents>(
    event: K,
    callback: (...args: RoomEvents[K]) => void
  ): () => void;
}

// Usage - TypeScript knows the callback signature
room.subscribe('others', (others) => {
  // others is typed as User[]
});
```

## Consequences

### Positive

- **React Alignment**: Pattern matches `useEffect` cleanup perfectly:
  ```javascript
  useEffect(() => {
    return room.subscribe('others', setOthers);
  }, [room]);
  ```

- **No Handler Reference Needed**: Can use arrow functions directly. No need to store handler in variable.

- **Impossible to Forget Cleanup**: The unsubscribe function is returned immediately. Linters can warn if unused.

- **Type Safety**: Full TypeScript support. Event names and callback signatures are validated at compile time.

- **Composable**: Can collect unsubscribe functions for bulk cleanup:
  ```javascript
  const unsubscribes = [
    room.subscribe('others', handleOthers),
    room.subscribe('cursors', handleCursors),
  ];
  // Later
  unsubscribes.forEach(fn => fn());
  ```

### Negative

- **Non-Standard**: Differs from Node.js EventEmitter. Developers expecting `.on()/.off()` may be confused initially.

- **Multiple Subscriptions**: Each `subscribe` call creates a new subscription. Must be careful not to subscribe multiple times (e.g., in render without useEffect).

- **No Named Removal**: Can't remove "all handlers for event X" without tracking unsubscribe functions.

### Neutral

- **Also Provide `.once()`**: For one-time subscriptions, `.once()` also returns unsubscribe (for early cancellation).

## Implementation Details

### EventEmitter Class

```typescript
// packages/core/src/utils/event-emitter.ts
export class EventEmitter<TEvents extends Record<string, unknown[]>> {
  private listeners = new Map<keyof TEvents, Set<Function>>();

  on<K extends keyof TEvents>(
    event: K,
    callback: (...args: TEvents[K]) => void
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  // Alias for consistency with React patterns
  subscribe = this.on;

  once<K extends keyof TEvents>(
    event: K,
    callback: (...args: TEvents[K]) => void
  ): () => void {
    const unsubscribe = this.on(event, (...args) => {
      unsubscribe();
      callback(...args);
    });
    return unsubscribe;
  }

  emit<K extends keyof TEvents>(event: K, ...args: TEvents[K]): void {
    this.listeners.get(event)?.forEach((callback) => {
      try {
        callback(...args);
      } catch (error) {
        console.error(`Error in ${String(event)} handler:`, error);
      }
    });
  }

  listenerCount(event: keyof TEvents): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  removeAllListeners(event?: keyof TEvents): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}
```

### Usage in Room

```typescript
// packages/core/src/room.ts
interface RoomEvents<TPresence> {
  others: [User<TPresence>[]];
  self: [User<TPresence> | null];
  status: [RoomStatus];
  error: [PresenceError];
}

export class Room<TPresence> extends EventEmitter<RoomEvents<TPresence>> {
  // Internal method to notify subscribers
  private notifyOthersChanged(): void {
    this.emit('others', this.getOthers());
  }
}
```

### React Hook Integration

```typescript
// packages/react/src/hooks/use-others.ts
export function useOthers<T>(): User<T>[] {
  const room = useRoom<T>();

  // useSyncExternalStore for concurrent mode safety
  return useSyncExternalStore(
    // subscribe function - returns unsubscribe
    (callback) => room.subscribe('others', callback),
    // getSnapshot
    () => room.getOthers()
  );
}
```

### Vue Composable Integration

```typescript
// packages/vue/src/composables/use-others.ts
export function useOthers<T>(): Ref<User<T>[]> {
  const room = useRoom<T>();
  const others = ref<User<T>[]>(room.getOthers());

  onMounted(() => {
    // subscribe returns unsubscribe, perfect for onUnmounted
    const unsubscribe = room.subscribe('others', (value) => {
      others.value = value;
    });
    onUnmounted(unsubscribe);
  });

  return others;
}
```

### Svelte Store Integration

```typescript
// packages/svelte/src/stores/others.ts
export function createOthersStore<T>(room: Room<T>): Readable<User<T>[]> {
  return readable<User<T>[]>(room.getOthers(), (set) => {
    // Return value of readable's start function is the stop function
    // subscribe returns exactly what we need
    return room.subscribe('others', set);
  });
}
```

## References

- [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
- [Svelte Stores](https://svelte.dev/docs#run-time-svelte-store)
- Related files:
  - `packages/core/src/utils/event-emitter.ts` - EventEmitter implementation
  - `packages/react/src/hooks/` - React hooks using subscribe pattern
  - `packages/vue/src/composables/` - Vue composables using subscribe pattern
  - `packages/svelte/src/stores/` - Svelte stores using subscribe pattern
