import { MessageType, ErrorCode } from '@presence/shared';
import * as decoding from 'lib0/decoding';

/**
 * Decoded message base
 */
export interface DecodedMessage {
  type: MessageType;
}

/**
 * Connect acknowledgement message
 */
export interface DecodedConnectAck extends DecodedMessage {
  type: MessageType.CONNECT_ACK;
  clientId: string;
  serverTime: number;
}

/**
 * Room state message
 */
export interface DecodedRoomState extends DecodedMessage {
  type: MessageType.ROOM_STATE;
  roomId: string;
  users: Array<{
    id: string;
    connectionId: string;
    presence: Record<string, unknown>;
  }>;
}

/**
 * Sync message (step 1, step 2, or update)
 */
export interface DecodedSyncMessage extends DecodedMessage {
  type: MessageType.SYNC_STEP_1 | MessageType.SYNC_STEP_2 | MessageType.SYNC_UPDATE;
  roomId: string;
  data: Uint8Array;
}

/**
 * Awareness message
 */
export interface DecodedAwarenessMessage extends DecodedMessage {
  type: MessageType.AWARENESS_UPDATE | MessageType.AWARENESS_QUERY;
  roomId: string;
  data?: Uint8Array;
}

/**
 * Presence update message
 */
export interface DecodedPresenceUpdate extends DecodedMessage {
  type: MessageType.PRESENCE_UPDATE;
  roomId: string;
  userId: string;
  presence: Record<string, unknown>;
}

/**
 * Cursor update message
 */
export interface DecodedCursorUpdate extends DecodedMessage {
  type: MessageType.CURSOR_UPDATE;
  roomId: string;
  userId: string;
  cursor: {
    x: number;
    y: number;
    elementId?: string;
  } | null;
}

/**
 * Error message
 */
export interface DecodedError extends DecodedMessage {
  type: MessageType.ERROR;
  code: ErrorCode;
  message: string;
  roomId?: string;
}

/**
 * Ping/Pong messages
 */
export interface DecodedPing extends DecodedMessage {
  type: MessageType.PING;
}

export interface DecodedPong extends DecodedMessage {
  type: MessageType.PONG;
}

export type AnyDecodedMessage =
  | DecodedConnectAck
  | DecodedRoomState
  | DecodedSyncMessage
  | DecodedAwarenessMessage
  | DecodedPresenceUpdate
  | DecodedCursorUpdate
  | DecodedError
  | DecodedPing
  | DecodedPong;

/**
 * Decode a message from binary data
 */
export function decodeMessage(data: Uint8Array): AnyDecodedMessage {
  const decoder = decoding.createDecoder(data);
  const type = decoding.readUint8(decoder) as MessageType;

  switch (type) {
    case MessageType.PING:
      return { type: MessageType.PING };

    case MessageType.PONG:
      return { type: MessageType.PONG };

    case MessageType.CONNECT_ACK:
      return decodeConnectAck(decoder);

    case MessageType.ROOM_STATE:
      return decodeRoomState(decoder);

    case MessageType.SYNC_STEP_1:
    case MessageType.SYNC_STEP_2:
    case MessageType.SYNC_UPDATE:
      return decodeSyncMessage(decoder, type);

    case MessageType.AWARENESS_UPDATE:
    case MessageType.AWARENESS_QUERY:
      return decodeAwarenessMessage(decoder, type);

    case MessageType.PRESENCE_UPDATE:
      return decodePresenceUpdate(decoder);

    case MessageType.CURSOR_UPDATE:
      return decodeCursorUpdate(decoder);

    case MessageType.ERROR:
      return decodeError(decoder);

    default:
      throw new Error(`Unknown message type: ${type}`);
  }
}

function decodeConnectAck(decoder: decoding.Decoder): DecodedConnectAck {
  const clientId = decoding.readVarString(decoder);
  const serverTime = decoding.readFloat64(decoder);

  return {
    type: MessageType.CONNECT_ACK,
    clientId,
    serverTime,
  };
}

function decodeRoomState(decoder: decoding.Decoder): DecodedRoomState {
  const roomId = decoding.readVarString(decoder);
  const userCount = decoding.readVarUint(decoder);

  const users: DecodedRoomState['users'] = [];
  for (let i = 0; i < userCount; i++) {
    const id = decoding.readVarString(decoder);
    const connectionId = decoding.readVarString(decoder);
    const presenceJson = decoding.readVarString(decoder);
    const presence = JSON.parse(presenceJson) as Record<string, unknown>;
    users.push({ id, connectionId, presence });
  }

  return {
    type: MessageType.ROOM_STATE,
    roomId,
    users,
  };
}

function decodeSyncMessage(
  decoder: decoding.Decoder,
  type: MessageType.SYNC_STEP_1 | MessageType.SYNC_STEP_2 | MessageType.SYNC_UPDATE
): DecodedSyncMessage {
  const roomId = decoding.readVarString(decoder);
  const data = decoding.readVarUint8Array(decoder);

  return {
    type,
    roomId,
    data,
  };
}

function decodeAwarenessMessage(
  decoder: decoding.Decoder,
  type: MessageType.AWARENESS_UPDATE | MessageType.AWARENESS_QUERY
): DecodedAwarenessMessage {
  const roomId = decoding.readVarString(decoder);

  if (type === MessageType.AWARENESS_UPDATE) {
    const data = decoding.readVarUint8Array(decoder);
    return { type, roomId, data };
  }

  return { type, roomId };
}

function decodePresenceUpdate(decoder: decoding.Decoder): DecodedPresenceUpdate {
  const roomId = decoding.readVarString(decoder);
  const userId = decoding.readVarString(decoder);
  const presenceJson = decoding.readVarString(decoder);
  const presence = JSON.parse(presenceJson) as Record<string, unknown>;

  return {
    type: MessageType.PRESENCE_UPDATE,
    roomId,
    userId,
    presence,
  };
}

function decodeCursorUpdate(decoder: decoding.Decoder): DecodedCursorUpdate {
  const roomId = decoding.readVarString(decoder);
  const userId = decoding.readVarString(decoder);
  const hasCursor = decoding.readUint8(decoder) === 1;

  if (!hasCursor) {
    return {
      type: MessageType.CURSOR_UPDATE,
      roomId,
      userId,
      cursor: null,
    };
  }

  const x = decoding.readFloat64(decoder);
  const y = decoding.readFloat64(decoder);
  const hasElementId = decoding.readUint8(decoder) === 1;
  const elementId = hasElementId ? decoding.readVarString(decoder) : undefined;

  return {
    type: MessageType.CURSOR_UPDATE,
    roomId,
    userId,
    cursor: { x, y, elementId },
  };
}

function decodeError(decoder: decoding.Decoder): DecodedError {
  const codeStr = decoding.readVarString(decoder);
  const message = decoding.readVarString(decoder);
  const hasRoomId = decoding.readUint8(decoder) === 1;
  const roomId = hasRoomId ? decoding.readVarString(decoder) : undefined;

  return {
    type: MessageType.ERROR,
    code: codeStr as ErrorCode,
    message,
    roomId,
  };
}

/**
 * Get message type from binary data without full decode
 */
export function peekMessageType(data: Uint8Array): MessageType {
  if (data.length === 0) {
    throw new Error('Empty message');
  }
  return data[0] as MessageType;
}
