# ADR-0003: Binary Protocol over WebSocket

## Status

Accepted

## Context

Real-time collaboration requires efficient message passing between clients and server. With potentially hundreds of users in a room, each sending cursor updates multiple times per second, the protocol's efficiency directly impacts:

- **Bandwidth costs**: Cloud providers charge per GB transferred
- **Latency**: Larger messages take longer to transmit
- **Battery life**: More data = more radio usage on mobile
- **Server CPU**: Parsing overhead affects throughput

We considered several encoding options:

1. **JSON**: Human-readable, universal support, but verbose. A cursor position `{x: 100, y: 200}` becomes 20+ bytes.

2. **MessagePack**: Binary JSON alternative, ~30% smaller than JSON, but still includes field names.

3. **Protocol Buffers**: Efficient binary format with schema, but requires code generation and adds build complexity.

4. **Custom Binary with lib0**: Yjs's encoding library, optimized for variable-length integers and Uint8Arrays. Already a dependency.

## Decision

We will use a **custom binary protocol** built on `lib0/encoding` and `lib0/decoding`.

Message format:
```
[1 byte: MessageType][variable: payload]
```

The payload structure varies by message type, using lib0's efficient encoders:
- `writeVarUint`: Variable-length unsigned integer (1-5 bytes depending on value)
- `writeVarString`: Length-prefixed UTF-8 string
- `writeUint8Array`: Length-prefixed binary data
- `writeFloat64`: 8-byte IEEE 754 double

Example message sizes:

| Message | JSON | Binary | Savings |
|---------|------|--------|---------|
| Cursor update (x, y) | ~45 bytes | 9 bytes | 80% |
| Presence update | ~200 bytes | ~50 bytes | 75% |
| Sync step 1 (state vector) | ~100 bytes | ~20 bytes | 80% |
| Document update (varies) | n/a | Yjs native | n/a |

## Consequences

### Positive

- **Bandwidth Efficiency**: 2-10x reduction in message size compared to JSON. At scale, this translates to significant cost savings.

- **Yjs Compatibility**: Yjs updates are already binary (Uint8Array). With our binary protocol, we can pass them through without re-encoding.

- **Consistent Encoding**: Using lib0 throughout means one encoding library, one set of patterns, fewer bugs.

- **Low Parsing Overhead**: Binary parsing is faster than JSON.parse(), especially for the server handling thousands of connections.

- **Type Safety**: Our encoder/decoder are strongly typed. Adding a new message type requires updating both sides, catching mismatches at compile time.

### Negative

- **Debugging Difficulty**: Can't inspect messages in browser DevTools without decoding. We added logging helpers, but it's still harder than JSON.

- **Schema Evolution**: Adding fields to messages requires careful versioning. We include a protocol version in the handshake to handle this.

- **Implementation Complexity**: More code than JSON.stringify/parse. Our encoder.ts and decoder.ts are ~300 lines each.

- **Browser Compatibility**: Binary WebSocket messages are well-supported, but some older proxies/load balancers may have issues. We haven't encountered this in practice.

### Neutral

- **Not Human-Readable**: Logs show `[binary data]` without our custom formatters. This is the main day-to-day friction.

## Implementation Details

### Message Types

```typescript
// packages/shared/src/index.ts
export enum MessageType {
  // Connection
  CONNECT = 1,
  CONNECT_ACK = 2,

  // Room
  JOIN_ROOM = 10,
  LEAVE_ROOM = 11,
  ROOM_STATE = 12,

  // Sync (Yjs)
  SYNC_STEP_1 = 20,
  SYNC_STEP_2 = 21,
  SYNC_UPDATE = 22,

  // Awareness
  AWARENESS_UPDATE = 30,
  AWARENESS_QUERY = 31,

  // Presence
  PRESENCE_UPDATE = 40,

  // Cursors
  CURSOR_UPDATE = 50,

  // ... more types
}
```

### Encoder Example

```typescript
// packages/core/src/sync/encoder.ts
export function encodeCursorUpdate(
  roomId: string,
  cursor: CursorPosition
): Uint8Array {
  const encoder = createEncoder();
  writeVarUint(encoder, MessageType.CURSOR_UPDATE);
  writeVarString(encoder, roomId);
  writeFloat64(encoder, cursor.x);
  writeFloat64(encoder, cursor.y);
  return toUint8Array(encoder);
}
```

### Decoder Example

```typescript
// packages/core/src/sync/decoder.ts
export function decodeCursorUpdate(
  decoder: Decoder
): { roomId: string; cursor: CursorPosition } {
  return {
    roomId: readVarString(decoder),
    cursor: {
      x: readFloat64(decoder),
      y: readFloat64(decoder),
    },
  };
}
```

### Debug Logging

```typescript
// For debugging, we provide a message formatter
function formatMessage(data: Uint8Array): string {
  const decoder = createDecoder(data);
  const type = readVarUint(decoder);
  const typeName = MessageType[type] || `UNKNOWN(${type})`;
  return `${typeName}: ${formatPayload(type, decoder)}`;
}
```

## References

- [lib0 Documentation](https://github.com/dmonad/lib0)
- [Yjs Binary Encoding](https://github.com/yjs/yjs/blob/main/INTERNALS.md#binary-encoding)
- Related files:
  - `packages/shared/src/index.ts` - MessageType enum
  - `packages/core/src/sync/encoder.ts` - Message encoding
  - `packages/core/src/sync/decoder.ts` - Message decoding
