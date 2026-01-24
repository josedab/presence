// Plugin
export {
  PresencePlugin,
  createPresence,
  PresenceClientKey,
  PresenceRoomKey,
  type PresencePluginOptions,
} from './plugin';

// Composables
export {
  usePresenceClient,
  useRoom,
  useCurrentRoom,
  usePresence,
  useSelf,
  useOthers,
  useOthersMapped,
  useCursors,
  useDocument,
  useMap,
  useArray,
  useText,
  type UsePresenceClientReturn,
  type UseRoomOptions,
  type UseRoomReturn,
  type UsePresenceReturn,
  type UseSelfReturn,
  type UseOthersReturn,
  type UseOthersMappedReturn,
  type UseCursorsOptions,
  type UseCursorsReturn,
  type UseDocumentReturn,
  type UseMapReturn,
  type UseArrayReturn,
  type UseTextReturn,
} from './composables';

// Components
export {
  Cursor,
  Cursors,
  PresenceAvatars,
  ConnectionStatus,
} from './components';

// Re-export types from core
export type {
  PresenceClient,
  PresenceClientOptions,
  Room,
  User,
  Cursor as CursorType,
  CursorPosition,
  IPresenceDocument,
  EnterRoomOptions,
} from '@presence/core';

export { ConnectionState } from '@presence/core';
export { RoomState } from '@presence/shared';
