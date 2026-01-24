# ADR-0006: Exponential Backoff with Jitter for Reconnection

## Status

Accepted

## Context

WebSocket connections are inherently unreliable. They can drop due to:
- Network changes (WiFi → cellular, VPN toggle)
- Server restarts or deployments
- Load balancer timeouts
- Client device sleep/wake
- Transient network issues

A collaboration SDK must handle disconnections gracefully and reconnect automatically. However, naive reconnection strategies can cause problems:

**Immediate Retry**: If 1000 clients all reconnect simultaneously after a server restart, the server gets overwhelmed ("thundering herd").

**Fixed Interval**: Retrying every 5 seconds forever wastes resources if the server is down for extended maintenance.

**No Retry**: Requiring users to manually reconnect is poor UX for a "real-time" product.

We needed a strategy that:
- Reconnects quickly for transient issues
- Backs off for extended outages
- Distributes load to prevent thundering herd
- Eventually gives up to avoid infinite retries
- Allows manual retry trigger

## Decision

We will implement **exponential backoff with jitter** for WebSocket reconnection.

### Algorithm

```
delay = min(maxDelay, baseDelay * (backoffFactor ^ attemptNumber))
jitteredDelay = delay * (1 + random(-jitter, +jitter))
```

### Default Configuration

```typescript
const DEFAULT_RECONNECT_OPTIONS = {
  baseDelay: 1000,      // Start with 1 second
  maxDelay: 30000,      // Cap at 30 seconds
  backoffFactor: 2,     // Double each attempt
  maxAttempts: 10,      // Give up after 10 attempts
  jitter: 0.1,          // ±10% randomization
};
```

### Resulting Delays

| Attempt | Base Delay | With Jitter (±10%) |
|---------|------------|-------------------|
| 1 | 1s | 0.9s - 1.1s |
| 2 | 2s | 1.8s - 2.2s |
| 3 | 4s | 3.6s - 4.4s |
| 4 | 8s | 7.2s - 8.8s |
| 5 | 16s | 14.4s - 17.6s |
| 6+ | 30s (capped) | 27s - 33s |

## Consequences

### Positive

- **Quick Recovery**: First reconnect attempt happens in ~1 second, catching transient issues fast.

- **Server Protection**: Exponential backoff dramatically reduces load during extended outages. After 5 failed attempts, clients are only trying every 30 seconds.

- **Thundering Herd Prevention**: Jitter spreads reconnection attempts across time. With 1000 clients and 10% jitter, attempts distribute over a 6-second window instead of hitting simultaneously.

- **Bounded Resource Usage**: Max attempts (default 10) ensure clients don't retry forever. Total time before giving up: ~3 minutes.

- **User Control**: After max attempts, we emit an event allowing the application to show UI for manual retry.

### Negative

- **Extended Outages**: If server is down for maintenance, clients will eventually stop trying. Applications must handle the "gave up" state.

- **Configuration Complexity**: Optimal values depend on use case. High-frequency trading might want faster retries; casual apps might want slower.

- **State During Reconnect**: Document edits made during reconnection need to be queued and replayed. This adds complexity (see offline support).

### Neutral

- **Visibility**: We expose reconnection state (`connecting`, `reconnecting`, `disconnected`) so apps can show appropriate UI.

## Implementation Details

### ReconnectManager

```typescript
// packages/core/src/connection/reconnect.ts
export class ReconnectManager {
  private attempt = 0;
  private timer: NodeJS.Timeout | null = null;

  scheduleReconnect(): void {
    if (this.attempt >= this.options.maxAttempts) {
      this.emit('exhausted');
      return;
    }

    const delay = this.calculateDelay();
    this.emit('scheduled', { attempt: this.attempt, delay });

    this.timer = setTimeout(() => {
      this.attempt++;
      this.emit('attempt', { attempt: this.attempt });
    }, delay);
  }

  private calculateDelay(): number {
    const { baseDelay, maxDelay, backoffFactor, jitter } = this.options;

    // Exponential backoff
    const exponentialDelay = baseDelay * Math.pow(backoffFactor, this.attempt);
    const cappedDelay = Math.min(exponentialDelay, maxDelay);

    // Apply jitter
    const jitterRange = cappedDelay * jitter;
    const jitterOffset = (Math.random() * 2 - 1) * jitterRange;

    return Math.round(cappedDelay + jitterOffset);
  }

  reset(): void {
    this.attempt = 0;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  cancel(): void {
    this.reset();
    this.emit('cancelled');
  }
}
```

### Integration with WebSocketManager

```typescript
// packages/core/src/connection/websocket.ts
export class WebSocketManager {
  private reconnectManager: ReconnectManager;

  private handleClose(event: CloseEvent): void {
    if (this.shouldReconnect(event.code)) {
      this.reconnectManager.scheduleReconnect();
    } else {
      this.emit('disconnected', { code: event.code, reason: event.reason });
    }
  }

  private shouldReconnect(code: number): boolean {
    // Don't reconnect for intentional closures
    const noReconnectCodes = [
      1000, // Normal closure
      4001, // Authentication failed
      4003, // Room access denied
    ];
    return !noReconnectCodes.includes(code);
  }
}
```

### Room Rejoin on Reconnect

```typescript
// packages/core/src/client.ts
export class PresenceClient {
  private async handleReconnect(): Promise<void> {
    // Re-authenticate
    await this.authenticate();

    // Rejoin all rooms
    for (const [roomId, room] of this.rooms) {
      await room.rejoin();
    }

    // Rooms will re-sync via Yjs protocol
  }
}
```

### User-Facing Events

```typescript
// Connection state changes
client.subscribe('status', (status) => {
  switch (status) {
    case 'connecting':
      // Initial connection attempt
      break;
    case 'connected':
      // Successfully connected
      break;
    case 'reconnecting':
      // Lost connection, attempting to reconnect
      // status includes: { attempt, maxAttempts, nextRetryIn }
      break;
    case 'disconnected':
      // Gave up or intentionally disconnected
      break;
  }
});
```

## References

- [Exponential Backoff (AWS)](https://docs.aws.amazon.com/general/latest/gr/api-retries.html)
- [Thundering Herd Problem](https://en.wikipedia.org/wiki/Thundering_herd_problem)
- Related files:
  - `packages/core/src/connection/reconnect.ts` - ReconnectManager
  - `packages/core/src/connection/websocket.ts` - WebSocket handling
  - `packages/core/src/client.ts` - Client reconnection logic
