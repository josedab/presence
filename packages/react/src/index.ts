// Context and providers
export {
  PresenceProvider,
  usePresenceClient,
  type PresenceProviderProps,
  type PresenceContextValue,
} from './context/presence-context';

export {
  RoomProvider,
  useRoomContext,
  type RoomProviderProps,
  type RoomContextValue,
} from './context/room-context';

// Hooks
export {
  usePresence,
  useSelf,
  useOthers,
  useOthersCount,
  useOthersMapped,
  useRoom,
  useCursors,
  useInterpolatedCursors,
  useDocument,
  useMap,
  useArray,
  useText,
  useUndoManager,
  type UseRoomResult,
  type UseCursorsResult,
  type UseUndoManagerOptions,
  type UseUndoManagerResult,
} from './hooks';

// Components
export {
  Cursor,
  Cursors,
  PresenceAvatars,
  ConnectionStatus,
  type CursorProps,
  type CursorsProps,
  type PresenceAvatarsProps,
  type ConnectionStatusProps,
} from './components';

// Re-export commonly used types from core
export type {
  User,
  CursorPosition,
  Cursor as CursorType,
  InterpolatedCursor,
  IRoom,
  IPresenceDocument,
} from '@presence/core';

export { ConnectionState, RoomState } from '@presence/core';
