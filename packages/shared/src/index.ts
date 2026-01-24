// Protocol definitions and constants for Presence

// Message types for WebSocket communication
export enum MessageType {
  // Connection
  CONNECT = 0,
  CONNECT_ACK = 1,
  DISCONNECT = 2,
  PING = 3,
  PONG = 4,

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
  CURSOR_UPDATE = 41,

  // Errors
  ERROR = 50,
}

// Connection states
export enum ConnectionState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  FAILED = 'failed',
}

// Room states
export enum RoomState {
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  DISCONNECTING = 'disconnecting',
  DISCONNECTED = 'disconnected',
}

// Error codes
export enum ErrorCode {
  // Connection errors
  CONNECTION_FAILED = 'CONNECTION_FAILED',
  CONNECTION_TIMEOUT = 'CONNECTION_TIMEOUT',
  CONNECTION_CLOSED = 'CONNECTION_CLOSED',

  // Authentication errors
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_TOKEN = 'INVALID_TOKEN',

  // Room errors
  ROOM_NOT_FOUND = 'ROOM_NOT_FOUND',
  ROOM_FULL = 'ROOM_FULL',
  ALREADY_IN_ROOM = 'ALREADY_IN_ROOM',
  NOT_IN_ROOM = 'NOT_IN_ROOM',

  // Sync errors
  SYNC_FAILED = 'SYNC_FAILED',
  DOCUMENT_NOT_FOUND = 'DOCUMENT_NOT_FOUND',

  // General errors
  INVALID_MESSAGE = 'INVALID_MESSAGE',
  RATE_LIMITED = 'RATE_LIMITED',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
}

// Protocol constants
export const PROTOCOL_VERSION = 1;
export const DEFAULT_PORT = 3000;
export const DEFAULT_HEARTBEAT_INTERVAL = 30000; // 30 seconds
export const DEFAULT_RECONNECT_INTERVAL = 1000; // 1 second
export const MAX_RECONNECT_INTERVAL = 30000; // 30 seconds
export const MAX_RECONNECT_ATTEMPTS = 10;
export const DEFAULT_CURSOR_THROTTLE = 50; // 50ms
export const DEFAULT_PRESENCE_THROTTLE = 100; // 100ms
export const DEFAULT_AWARENESS_TIMEOUT = 30000; // 30 seconds

// Event names for subscriptions
export const EVENTS = {
  CONNECTION_STATE_CHANGE: 'connectionStateChange',
  ROOM_STATE_CHANGE: 'roomStateChange',
  PRESENCE_UPDATE: 'presenceUpdate',
  CURSOR_UPDATE: 'cursorUpdate',
  OTHERS_UPDATE: 'othersUpdate',
  SELF_UPDATE: 'selfUpdate',
  DOCUMENT_UPDATE: 'documentUpdate',
  ERROR: 'error',
} as const;

// Message structure types
export interface ProtocolMessage {
  type: MessageType;
  payload?: unknown;
}

export interface ConnectMessage {
  type: MessageType.CONNECT;
  payload: {
    token?: string;
    apiKey?: string;
    clientId: string;
    protocolVersion: number;
  };
}

export interface ConnectAckMessage {
  type: MessageType.CONNECT_ACK;
  payload: {
    clientId: string;
    serverTime: number;
  };
}

export interface JoinRoomMessage {
  type: MessageType.JOIN_ROOM;
  payload: {
    roomId: string;
    initialPresence?: Record<string, unknown>;
  };
}

export interface LeaveRoomMessage {
  type: MessageType.LEAVE_ROOM;
  payload: {
    roomId: string;
  };
}

export interface RoomStateMessage {
  type: MessageType.ROOM_STATE;
  payload: {
    roomId: string;
    users: Array<{
      id: string;
      connectionId: string;
      presence: Record<string, unknown>;
    }>;
  };
}

export interface SyncMessage {
  type: MessageType.SYNC_STEP_1 | MessageType.SYNC_STEP_2 | MessageType.SYNC_UPDATE;
  payload: {
    roomId: string;
    data: Uint8Array;
  };
}

export interface AwarenessMessage {
  type: MessageType.AWARENESS_UPDATE | MessageType.AWARENESS_QUERY;
  payload: {
    roomId: string;
    data: Uint8Array;
  };
}

export interface PresenceUpdateMessage {
  type: MessageType.PRESENCE_UPDATE;
  payload: {
    roomId: string;
    presence: Record<string, unknown>;
  };
}

export interface CursorUpdateMessage {
  type: MessageType.CURSOR_UPDATE;
  payload: {
    roomId: string;
    cursor: {
      x: number;
      y: number;
      elementId?: string;
    } | null;
  };
}

export interface ErrorMessage {
  type: MessageType.ERROR;
  payload: {
    code: ErrorCode;
    message: string;
    roomId?: string;
    retryAfter?: number;
  };
}
