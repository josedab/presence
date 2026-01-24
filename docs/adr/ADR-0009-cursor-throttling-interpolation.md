# ADR-0009: Throttling and Interpolation for Cursors

## Status

Accepted

## Context

Cursor tracking is a signature feature of collaborative applications. Users expect to see other participants' cursors moving smoothly in real-time, like in Figma or Google Docs.

However, raw cursor tracking presents challenges:

### High Frequency Updates

Mouse movement generates events at 60-120Hz (every 8-16ms). For a room with 10 users, that's potentially 1,200 cursor updates per second hitting the server.

**Network Impact**:
- Each cursor update is ~20 bytes (x, y coordinates + overhead)
- 1,200 updates/sec × 20 bytes = 24 KB/sec just for cursors
- Multiply by number of rooms = significant bandwidth

**Server Impact**:
- Each update must be broadcast to all room members
- 1,200 incoming × 10 outgoing = 12,000 messages/sec per room
- Server CPU becomes bottleneck

### Network Latency

Even with throttling, network latency causes cursors to "jump":
1. User A moves cursor smoothly
2. Updates arrive at User B with 50-200ms delay
3. User B sees cursor teleporting between positions

This jarring movement breaks the illusion of real-time collaboration.

## Decision

We will implement a **two-part solution**:

1. **Throttling**: Limit outgoing cursor updates to 50ms intervals (20 updates/sec max)
2. **Interpolation**: Smooth incoming cursor positions client-side for fluid animation

### Throttling Configuration

```typescript
// packages/shared/src/index.ts
export const DEFAULT_CURSOR_THROTTLE = 50;    // 50ms = 20 updates/sec
export const DEFAULT_PRESENCE_THROTTLE = 100; // 100ms = 10 updates/sec
```

### Interpolation Algorithm

We use exponential smoothing (lerp) to animate cursors between received positions:

```typescript
currentPosition = lerp(currentPosition, targetPosition, smoothingFactor * deltaTime)
```

With default smoothing factor of 0.15, cursors catch up to their target position within ~5-10 frames while maintaining smooth motion.

## Consequences

### Positive

- **90% Bandwidth Reduction**: From 60Hz to 20Hz reduces cursor traffic by ~67%. Combined with binary encoding, overall savings exceed 90% vs naive JSON at 60Hz.

- **Smooth Animation**: Interpolation makes cursors glide smoothly regardless of network jitter. Users perceive fluid, real-time movement.

- **Server Scalability**: Lower message rate means servers can handle more concurrent users per room.

- **Battery Life**: Fewer messages = less radio usage on mobile devices.

### Negative

- **Latency Added**: Throttling adds up to 50ms latency before cursor position is sent. Total perceived latency = network latency + throttle delay.

- **Interpolation Lag**: Smoothing means cursors are always slightly behind actual position. For most applications this is imperceptible.

- **Complexity**: Two separate systems (throttling and interpolation) with their own configurations. More to understand and tune.

- **Edge Cases**: Very fast cursor movements might feel sluggish. Drawing/whiteboard applications may need lower throttle values.

### Neutral

- **Configurable**: Both throttle interval and smoothing factor can be adjusted per use case.

## Implementation Details

### Throttle Utility

```typescript
// packages/core/src/utils/throttle.ts
export interface ThrottledFunction<T extends (...args: unknown[]) => unknown> {
  (...args: Parameters<T>): void;
  cancel(): void;
  flush(): void;
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  wait: number,
  options: ThrottleOptions = {}
): ThrottledFunction<T> {
  const { leading = true, trailing = true } = options;

  let timeout: NodeJS.Timeout | null = null;
  let lastArgs: Parameters<T> | null = null;
  let lastCallTime = 0;

  const throttled = (...args: Parameters<T>) => {
    const now = Date.now();
    const remaining = wait - (now - lastCallTime);

    if (remaining <= 0 || remaining > wait) {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }
      lastCallTime = now;
      if (leading) {
        fn(...args);
      }
    } else if (!timeout && trailing) {
      lastArgs = args;
      timeout = setTimeout(() => {
        lastCallTime = Date.now();
        timeout = null;
        if (lastArgs) {
          fn(...lastArgs);
          lastArgs = null;
        }
      }, remaining);
    }
  };

  throttled.cancel = () => {
    if (timeout) clearTimeout(timeout);
    timeout = null;
    lastArgs = null;
  };

  throttled.flush = () => {
    if (timeout && lastArgs) {
      clearTimeout(timeout);
      fn(...lastArgs);
      timeout = null;
      lastArgs = null;
    }
  };

  return throttled as ThrottledFunction<T>;
}
```

### Cursor Manager with Throttling

```typescript
// packages/core/src/cursors.ts
export class CursorManager {
  private throttledUpdate: ThrottledFunction<(pos: CursorPosition) => void>;

  constructor(
    private awareness: AwarenessManager,
    options: CursorOptions = {}
  ) {
    const throttleMs = options.throttleMs ?? DEFAULT_CURSOR_THROTTLE;

    this.throttledUpdate = throttle(
      (position: CursorPosition) => {
        this.awareness.setLocalState({ cursor: position });
      },
      throttleMs,
      { leading: true, trailing: true }
    );
  }

  updateCursor(position: CursorPosition): void {
    this.throttledUpdate(position);
  }
}
```

### Interpolation State

```typescript
// packages/core/src/utils/interpolation.ts
export interface InterpolationState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  velocityX: number;
  velocityY: number;
  lastUpdateTime: number;
}

export function interpolateStep(
  state: InterpolationState,
  options: InterpolationOptions = {}
): InterpolationState {
  const {
    smoothing = 0.15,
    velocityThreshold = 0.01,
  } = options;

  const now = Date.now();
  const deltaTime = Math.max(1, Math.min((now - state.lastUpdateTime) / 16.67, 3));

  // Calculate distance to target
  const dx = state.targetX - state.x;
  const dy = state.targetY - state.y;

  // Apply smoothing
  const velocityX = dx * smoothing * deltaTime;
  const velocityY = dy * smoothing * deltaTime;

  let newX = state.x + velocityX;
  let newY = state.y + velocityY;

  // Snap to target if close enough
  if (dx * dx + dy * dy < velocityThreshold * velocityThreshold) {
    newX = state.targetX;
    newY = state.targetY;
  }

  return {
    x: newX,
    y: newY,
    targetX: state.targetX,
    targetY: state.targetY,
    velocityX,
    velocityY,
    lastUpdateTime: now,
  };
}
```

### Interpolation Loop in CursorManager

```typescript
// packages/core/src/cursors.ts
export class CursorManager {
  private interpolatedCursors = new Map<string, InterpolatedCursor>();
  private animationFrame: number | null = null;

  startInterpolation(): void {
    const animate = () => {
      this.interpolatedCursors.forEach((cursor) => {
        cursor.state = interpolateStep(cursor.state, this.interpolationOptions);
      });

      this.emit('cursors', this.getCursors());
      this.animationFrame = requestAnimationFrame(animate);
    };

    this.animationFrame = requestAnimationFrame(animate);
  }

  stopInterpolation(): void {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
  }

  // Called when we receive a cursor update from another user
  handleRemoteCursor(userId: string, position: CursorPosition): void {
    const existing = this.interpolatedCursors.get(userId);

    if (existing) {
      // Update target, interpolation will animate to it
      existing.state = updateTarget(existing.state, position.x, position.y);
    } else {
      // New cursor, start at received position
      this.interpolatedCursors.set(userId, {
        userId,
        state: createInterpolationState(position.x, position.y),
        lastSeen: Date.now(),
      });
    }
  }
}
```

### Hide Inactive Cursors

```typescript
// Cursors hidden after inactivity (default 5 seconds)
const CURSOR_HIDE_DELAY = 5000;

getCursors(): Cursor[] {
  const now = Date.now();
  return Array.from(this.interpolatedCursors.values())
    .filter((cursor) => now - cursor.lastSeen < CURSOR_HIDE_DELAY)
    .map((cursor) => ({
      userId: cursor.userId,
      x: cursor.state.x,
      y: cursor.state.y,
    }));
}
```

## References

- [Exponential Smoothing](https://en.wikipedia.org/wiki/Exponential_smoothing)
- [Figma's Multiplayer Tech](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/)
- Related files:
  - `packages/core/src/utils/throttle.ts` - Throttle implementation
  - `packages/core/src/utils/interpolation.ts` - Interpolation math
  - `packages/core/src/cursors.ts` - CursorManager
  - `packages/shared/src/index.ts` - Default throttle values
