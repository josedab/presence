import {
  MessageType,
  PROTOCOL_VERSION,
  type ConnectMessage,
  type JoinRoomMessage,
  type LeaveRoomMessage,
  type PresenceUpdateMessage,
  type CursorUpdateMessage,
} from '@presence/shared';
import * as encoding from 'lib0/encoding';

/**
 * Encode a connect message
 */
export function encodeConnectMessage(
  clientId: string,
  auth?: { token?: string; apiKey?: string }
): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.CONNECT);
  encoding.writeUint8(encoder, PROTOCOL_VERSION);
  encoding.writeVarString(encoder, clientId);

  // Auth type: 0 = none, 1 = token, 2 = apiKey
  if (auth?.token) {
    encoding.writeUint8(encoder, 1);
    encoding.writeVarString(encoder, auth.token);
  } else if (auth?.apiKey) {
    encoding.writeUint8(encoder, 2);
    encoding.writeVarString(encoder, auth.apiKey);
  } else {
    encoding.writeUint8(encoder, 0);
  }

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a join room message
 */
export function encodeJoinRoomMessage(
  roomId: string,
  initialPresence?: Record<string, unknown>
): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.JOIN_ROOM);
  encoding.writeVarString(encoder, roomId);

  // Encode initial presence as JSON
  if (initialPresence) {
    encoding.writeUint8(encoder, 1); // Has presence
    encoding.writeVarString(encoder, JSON.stringify(initialPresence));
  } else {
    encoding.writeUint8(encoder, 0); // No presence
  }

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a leave room message
 */
export function encodeLeaveRoomMessage(roomId: string): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.LEAVE_ROOM);
  encoding.writeVarString(encoder, roomId);

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a sync step 1 message (state vector)
 */
export function encodeSyncStep1(roomId: string, stateVector: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.SYNC_STEP_1);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, stateVector);

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a sync step 2 message (state diff)
 */
export function encodeSyncStep2(roomId: string, diff: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.SYNC_STEP_2);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, diff);

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a sync update message
 */
export function encodeSyncUpdate(roomId: string, update: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.SYNC_UPDATE);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, update);

  return encoding.toUint8Array(encoder);
}

/**
 * Encode an awareness update message
 */
export function encodeAwarenessUpdate(roomId: string, awarenessUpdate: Uint8Array): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.AWARENESS_UPDATE);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarUint8Array(encoder, awarenessUpdate);

  return encoding.toUint8Array(encoder);
}

/**
 * Encode an awareness query message
 */
export function encodeAwarenessQuery(roomId: string): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.AWARENESS_QUERY);
  encoding.writeVarString(encoder, roomId);

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a presence update message
 */
export function encodePresenceUpdate(
  roomId: string,
  presence: Record<string, unknown>
): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.PRESENCE_UPDATE);
  encoding.writeVarString(encoder, roomId);
  encoding.writeVarString(encoder, JSON.stringify(presence));

  return encoding.toUint8Array(encoder);
}

/**
 * Encode a cursor update message
 */
export function encodeCursorUpdate(
  roomId: string,
  cursor: { x: number; y: number; elementId?: string } | null
): Uint8Array {
  const encoder = encoding.createEncoder();

  encoding.writeUint8(encoder, MessageType.CURSOR_UPDATE);
  encoding.writeVarString(encoder, roomId);

  if (cursor) {
    encoding.writeUint8(encoder, 1); // Has cursor
    encoding.writeFloat64(encoder, cursor.x);
    encoding.writeFloat64(encoder, cursor.y);
    if (cursor.elementId) {
      encoding.writeUint8(encoder, 1);
      encoding.writeVarString(encoder, cursor.elementId);
    } else {
      encoding.writeUint8(encoder, 0);
    }
  } else {
    encoding.writeUint8(encoder, 0); // No cursor (hidden)
  }

  return encoding.toUint8Array(encoder);
}

// Re-export message types for convenience
export type { ConnectMessage, JoinRoomMessage, LeaveRoomMessage, PresenceUpdateMessage, CursorUpdateMessage };
