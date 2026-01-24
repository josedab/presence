// Main exports
export { PresenceClient, createPresenceClient } from './client';
export { Room, createRoom } from './room';
export { PresenceDocument, createDocument } from './document';
export { AwarenessManager, createAwarenessManager, type AwarenessState } from './awareness';
export { PresenceManager, createPresenceManager } from './presence';
export { CursorManager, createCursorManager } from './cursors';

// Connection exports
export {
  WebSocketManager,
  ReconnectManager,
  HeartbeatManager,
  type ReconnectOptions,
  type HeartbeatOptions,
} from './connection';

// Sync exports
export {
  PresenceProvider,
  createProvider,
  type PresenceProviderOptions,
} from './sync/provider';

// Offline exports
export {
  OfflineManager,
  createOfflineManager,
  IndexedDBStorage,
  createIndexedDBStorage,
  DEFAULT_OFFLINE_CONFIG,
  type OfflineStorageAdapter,
  type OfflineMetadata,
  type OfflineState,
  type OfflineConfig,
} from './offline';

// Error exports
export {
  PresenceError,
  ConnectionError,
  AuthenticationError,
  RoomError,
  SyncError,
  createConnectionError,
  createAuthError,
  createRoomError,
  createSyncError,
  isPresenceError,
  isConnectionError,
  isAuthenticationError,
  isRoomError,
  isSyncError,
  hasErrorCode,
} from './errors';

// Utility exports
export {
  EventEmitter,
  throttle,
  debounce,
  generateId,
  generateClientId,
  generateConnectionId,
  generateRoomId,
  generateUserId,
  isValidId,
  createInterpolationState,
  updateTarget,
  interpolateStep,
  isAtTarget,
  lerp,
  smoothStep,
  smootherStep,
  exponentialDecay,
  type ThrottleOptions,
  type ThrottledFunction,
  type DebounceOptions,
  type DebouncedFunction,
  type InterpolationState,
  type InterpolationOptions,
} from './utils';

// Type exports
export type {
  // Client types
  PresenceClientOptions,
  IPresenceClient,
  AuthConfig,
  // Room types
  IRoom,
  EnterRoomOptions,
  RoomSubscriptionType,
  // Presence types
  User,
  PresenceState,
  PresenceOptions,
  IPresenceManager,
  // Cursor types
  CursorPosition,
  Cursor,
  InterpolatedCursor,
  CursorOptions,
  CursorsManager,
  // Document types
  IPresenceDocument,
  PresenceDocumentOptions,
  DocumentUpdate,
  DocumentUpdateOrigin,
  // Connection types
  ConnectionConfig,
  ConnectionEventHandlers,
  IConnectionManager,
  ReconnectState,
  // Event types
  IEventEmitter,
  ClientEvents,
  RoomEvents,
  DocumentEvents,
  UnsubscribeFn,
} from './types';

// Re-export shared types
export {
  MessageType,
  ConnectionState,
  RoomState,
  ErrorCode,
  PROTOCOL_VERSION,
  DEFAULT_PORT,
  DEFAULT_HEARTBEAT_INTERVAL,
  DEFAULT_RECONNECT_INTERVAL,
  MAX_RECONNECT_INTERVAL,
  MAX_RECONNECT_ATTEMPTS,
  DEFAULT_CURSOR_THROTTLE,
  DEFAULT_PRESENCE_THROTTLE,
  DEFAULT_AWARENESS_TIMEOUT,
  EVENTS,
} from '@presence/shared';
