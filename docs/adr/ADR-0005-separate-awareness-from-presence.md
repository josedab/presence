# ADR-0005: Separate Awareness from Presence

## Status

Accepted

## Context

Real-time collaboration requires tracking two types of user state:

1. **Identity/Presence**: Who is in the room? What's their name, avatar, status? This data is relatively stable (changes when user updates profile or goes idle).

2. **Ephemeral State**: Where is their cursor? What are they selecting? This data changes constantly (60+ times per second for active cursor movement).

Yjs provides an "awareness" protocol that handles both through a single mechanism. Each client maintains an awareness state that:
- Is automatically broadcast to all other clients
- Times out after 30 seconds of no updates (garbage collection)
- Uses efficient binary encoding

We needed to decide how to expose this to SDK users:

1. **Single Unified API**: One `presence` object containing both identity and cursor data. Simpler API but conflates concerns.

2. **Separate APIs**: Distinct `presence` and `awareness` APIs. More flexible but potentially confusing (what's the difference?).

3. **Presence + Cursors Split**: `presence` for identity/status, `cursors` for cursor positions. Clear mental model but opinionated.

## Decision

We will expose **separate APIs for Presence and Cursors**, both built on top of Yjs awareness internally:

- **PresenceManager**: Handles user identity and custom application state (name, avatar, status, custom fields)
- **CursorManager**: Handles cursor positions with interpolation for smooth rendering
- **AwarenessManager**: Internal layer that both use, wrapping y-protocols/awareness

```
┌─────────────────┐  ┌─────────────────┐
│ PresenceManager │  │  CursorManager  │
└────────┬────────┘  └────────┬────────┘
         │                    │
         └──────────┬─────────┘
                    │
         ┌──────────▼──────────┐
         │  AwarenessManager   │
         │ (y-protocols/aware) │
         └─────────────────────┘
```

### Presence API

```typescript
// User-facing types
interface User<TPresence> {
  id: string;
  connectionId: string;
  presence: TPresence;
}

// Usage
room.updatePresence({ status: 'active', name: 'Alice' });
const others = room.getOthers(); // User<TPresence>[]
room.subscribe('others', (others) => { /* ... */ });
```

### Cursor API

```typescript
// User-facing types
interface Cursor {
  x: number;
  y: number;
  userId: string;
  timestamp: number;
}

// Usage
room.updateCursor({ x: 100, y: 200 });
const cursors = room.getCursors(); // Cursor[]
room.subscribe('cursors', (cursors) => { /* ... */ });
```

## Consequences

### Positive

- **Clear Mental Model**: Users understand that `presence` is "who" and `cursors` is "where". No confusion about awareness protocol internals.

- **Different Update Frequencies**: Presence updates are throttled at 100ms, cursor updates at 50ms. Each can be tuned independently.

- **Cursor Interpolation**: CursorManager adds interpolation for smooth rendering. This wouldn't make sense for presence data.

- **Type Safety**: `TPresence` generic only applies to presence, not cursors. Cleaner types.

- **Opt-in Cursors**: Applications that don't need cursor tracking can skip it entirely, saving bandwidth.

### Negative

- **API Surface Area**: Two concepts to learn instead of one. Documentation must explain the distinction.

- **Internal Complexity**: Both managers coordinate through AwarenessManager, adding a layer of indirection.

- **Awareness State Structure**: The underlying awareness state has a specific structure that both managers must coordinate:

```typescript
// Internal awareness state shape
{
  presence: TPresence,    // Managed by PresenceManager
  cursor: CursorPosition, // Managed by CursorManager
  user: { id, name, ... } // Managed by PresenceManager
}
```

### Neutral

- **Awareness Timeout**: Both presence and cursors inherit the 30-second timeout from y-protocols. Users who disconnect are automatically removed from both.

## Implementation Details

### AwarenessManager (Internal)

```typescript
// packages/core/src/awareness.ts
export class AwarenessManager {
  private awareness: Awareness;

  setLocalState(state: Partial<AwarenessState>): void {
    const current = this.awareness.getLocalState() || {};
    this.awareness.setLocalState({ ...current, ...state });
  }

  getStates(): Map<number, AwarenessState> {
    return this.awareness.getStates();
  }

  subscribe(callback: (states: Map<number, AwarenessState>) => void): () => void {
    // ... wrap awareness events
  }
}
```

### PresenceManager

```typescript
// packages/core/src/presence.ts
export class PresenceManager<TPresence> {
  constructor(private awareness: AwarenessManager) {}

  updatePresence(presence: Partial<TPresence>): void {
    this.awareness.setLocalState({
      presence: { ...this.getLocalPresence(), ...presence }
    });
  }

  getOthers(): User<TPresence>[] {
    return Array.from(this.awareness.getStates())
      .filter(([id]) => id !== this.awareness.clientId)
      .map(([id, state]) => ({
        id: state.user?.id,
        connectionId: String(id),
        presence: state.presence as TPresence,
      }));
  }
}
```

### CursorManager

```typescript
// packages/core/src/cursors.ts
export class CursorManager {
  private interpolatedCursors: Map<string, InterpolatedCursor>;

  constructor(private awareness: AwarenessManager) {
    // Start interpolation loop
    this.startInterpolation();
  }

  updateCursor(position: CursorPosition): void {
    this.awareness.setLocalState({ cursor: position });
  }

  getCursors(): InterpolatedCursor[] {
    // Return interpolated positions for smooth rendering
    return Array.from(this.interpolatedCursors.values())
      .filter(c => !c.hidden);
  }

  private startInterpolation(): void {
    // 60fps interpolation loop
    setInterval(() => {
      this.interpolatedCursors.forEach((cursor) => {
        cursor.position = interpolateStep(cursor.state);
      });
    }, 16);
  }
}
```

### Throttling Configuration

```typescript
// packages/shared/src/index.ts
export const DEFAULT_CURSOR_THROTTLE = 50;    // 20 updates/sec max
export const DEFAULT_PRESENCE_THROTTLE = 100; // 10 updates/sec max
```

## References

- [y-protocols awareness](https://github.com/yjs/y-protocols/blob/master/awareness.js)
- Related files:
  - `packages/core/src/awareness.ts` - Internal awareness wrapper
  - `packages/core/src/presence.ts` - PresenceManager
  - `packages/core/src/cursors.ts` - CursorManager
  - `packages/core/src/utils/interpolation.ts` - Cursor interpolation
