# @presence/shared

[![npm version](https://img.shields.io/npm/v/@presence/shared.svg)](https://www.npmjs.com/package/@presence/shared)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Shared protocol definitions and constants for Presence - the real-time collaboration engine.

## Overview

This package contains the protocol definitions, message types, and constants used by both the Presence client SDKs and the server. It ensures type safety and consistency across the entire Presence ecosystem.

> **Note:** This is an internal package. Most users should use `@presence/core`, `@presence/react`, `@presence/vue`, or `@presence/svelte` instead.

## Installation

```bash
npm install @presence/shared
# or
pnpm add @presence/shared
# or
yarn add @presence/shared
```

## Contents

### Message Types

Enum defining all WebSocket message types:

```typescript
import { MessageType } from '@presence/shared';

// Connection messages
MessageType.CONNECT      // Initial connection
MessageType.CONNECT_ACK  // Connection acknowledged
MessageType.DISCONNECT   // Disconnect
MessageType.PING         // Heartbeat ping
MessageType.PONG         // Heartbeat pong

// Room messages
MessageType.JOIN_ROOM    // Join a room
MessageType.LEAVE_ROOM   // Leave a room
MessageType.ROOM_STATE   // Room state update

// Sync messages (Yjs)
MessageType.SYNC_STEP_1  // Sync step 1
MessageType.SYNC_STEP_2  // Sync step 2
MessageType.SYNC_UPDATE  // Sync update

// Awareness messages
MessageType.AWARENESS_UPDATE  // Awareness update
MessageType.AWARENESS_QUERY   // Query awareness

// Presence messages
MessageType.PRESENCE_UPDATE   // Presence update
MessageType.CURSOR_UPDATE     // Cursor update

// Error messages
MessageType.ERROR        // Error response
```

### Connection States

```typescript
import { ConnectionState } from '@presence/shared';

ConnectionState.DISCONNECTED  // Not connected
ConnectionState.CONNECTING    // Connecting to server
ConnectionState.CONNECTED     // Connected and ready
ConnectionState.RECONNECTING  // Reconnecting after disconnect
ConnectionState.FAILED        // Connection failed
```

### Room States

```typescript
import { RoomState } from '@presence/shared';

RoomState.CONNECTING     // Joining room
RoomState.CONNECTED      // In room and synced
RoomState.DISCONNECTING  // Leaving room
RoomState.DISCONNECTED   // Not in room
```

### Error Codes

```typescript
import { ErrorCode } from '@presence/shared';

// Connection errors
ErrorCode.CONNECTION_FAILED
ErrorCode.CONNECTION_TIMEOUT
ErrorCode.CONNECTION_CLOSED

// Authentication errors
ErrorCode.UNAUTHORIZED
ErrorCode.FORBIDDEN
ErrorCode.TOKEN_EXPIRED
ErrorCode.INVALID_TOKEN

// Room errors
ErrorCode.ROOM_NOT_FOUND
ErrorCode.ROOM_FULL
ErrorCode.ALREADY_IN_ROOM
ErrorCode.NOT_IN_ROOM

// Sync errors
ErrorCode.SYNC_FAILED
ErrorCode.DOCUMENT_NOT_FOUND

// General errors
ErrorCode.INVALID_MESSAGE
ErrorCode.RATE_LIMITED
ErrorCode.INTERNAL_ERROR
```

### Protocol Constants

```typescript
import {
  PROTOCOL_VERSION,
  DEFAULT_PORT,
  DEFAULT_HEARTBEAT_INTERVAL,
  DEFAULT_RECONNECT_INTERVAL,
  MAX_RECONNECT_INTERVAL,
  MAX_RECONNECT_ATTEMPTS,
  DEFAULT_CURSOR_THROTTLE,
  DEFAULT_PRESENCE_THROTTLE,
  DEFAULT_AWARENESS_TIMEOUT,
} from '@presence/shared';
```

| Constant | Value | Description |
|----------|-------|-------------|
| `PROTOCOL_VERSION` | `1` | Current protocol version |
| `DEFAULT_PORT` | `3000` | Default server port |
| `DEFAULT_HEARTBEAT_INTERVAL` | `30000` | Heartbeat interval (30s) |
| `DEFAULT_RECONNECT_INTERVAL` | `1000` | Initial reconnect delay (1s) |
| `MAX_RECONNECT_INTERVAL` | `30000` | Max reconnect delay (30s) |
| `MAX_RECONNECT_ATTEMPTS` | `10` | Max reconnect attempts |
| `DEFAULT_CURSOR_THROTTLE` | `50` | Cursor update throttle (50ms) |
| `DEFAULT_PRESENCE_THROTTLE` | `100` | Presence update throttle (100ms) |
| `DEFAULT_AWARENESS_TIMEOUT` | `30000` | Awareness timeout (30s) |

### Event Names

```typescript
import { EVENTS } from '@presence/shared';

EVENTS.CONNECTION_STATE_CHANGE  // 'connectionStateChange'
EVENTS.ROOM_STATE_CHANGE        // 'roomStateChange'
EVENTS.PRESENCE_UPDATE          // 'presenceUpdate'
EVENTS.CURSOR_UPDATE            // 'cursorUpdate'
EVENTS.OTHERS_UPDATE            // 'othersUpdate'
EVENTS.SELF_UPDATE              // 'selfUpdate'
EVENTS.DOCUMENT_UPDATE          // 'documentUpdate'
EVENTS.ERROR                    // 'error'
```

### Message Interfaces

TypeScript interfaces for all message types:

```typescript
import type {
  ProtocolMessage,
  ConnectMessage,
  ConnectAckMessage,
  JoinRoomMessage,
  LeaveRoomMessage,
  RoomStateMessage,
  SyncMessage,
  AwarenessMessage,
  PresenceUpdateMessage,
  CursorUpdateMessage,
  ErrorMessage,
} from '@presence/shared';
```

## Usage in Custom Implementations

If you're building a custom client or server implementation:

```typescript
import {
  MessageType,
  ConnectionState,
  ErrorCode,
  PROTOCOL_VERSION,
  type ConnectMessage,
  type ConnectAckMessage,
} from '@presence/shared';

// Create a connect message
const connectMsg: ConnectMessage = {
  type: MessageType.CONNECT,
  payload: {
    clientId: 'client-123',
    protocolVersion: PROTOCOL_VERSION,
    apiKey: 'your-api-key',
  },
};

// Handle connection acknowledgment
function handleConnectAck(msg: ConnectAckMessage) {
  console.log('Connected with client ID:', msg.payload.clientId);
  console.log('Server time:', msg.payload.serverTime);
}
```

## Related Packages

- [@presence/core](https://www.npmjs.com/package/@presence/core) - Framework-agnostic SDK
- [@presence/react](https://www.npmjs.com/package/@presence/react) - React hooks and components
- [@presence/vue](https://www.npmjs.com/package/@presence/vue) - Vue composables and components
- [@presence/svelte](https://www.npmjs.com/package/@presence/svelte) - Svelte stores and components

## License

MIT
