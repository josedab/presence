// Context
export {
  setPresenceClient,
  getPresenceClient,
  setCurrentRoom,
  getCurrentRoom,
} from './context';

// Stores
export {
  createClientStore,
  useClient,
  createRoomStore,
  useRoom,
  useSelf,
  useOthers,
  usePresence,
  useCursors,
  useDocument,
  useMap,
  useArray,
  useText,
  type ClientStore,
  type RoomStore,
  type OthersStore,
  type PresenceStore,
  type CursorsStore,
  type CursorsOptions,
  type MapStore,
  type ArrayStore,
  type TextStore,
} from './stores';

// Actions
export { trackCursor, type TrackCursorOptions } from './actions';

// Components
export { Cursors, PresenceAvatars } from './components';

// Re-export core types
export type {
  PresenceClient,
  PresenceClientOptions,
  Room,
  EnterRoomOptions,
  User,
  Cursor,
  CursorPosition,
  IPresenceDocument,
} from '@presence/core';

export { ConnectionState, RoomState } from '@presence/core';
