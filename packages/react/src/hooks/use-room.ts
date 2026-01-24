import type { IRoom, RoomState } from '@presence/core';

import { useRoomContext } from '../context/room-context';

export interface UseRoomResult<TPresence extends Record<string, unknown>> {
  room: IRoom<TPresence> | null;
  status: RoomState;
  error: Error | null;
  isConnected: boolean;
  isSynced: boolean;
}

/**
 * Hook for accessing the current room and its status
 *
 * @returns Room instance and status information
 */
export function useRoom<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): UseRoomResult<TPresence> {
  const { room, roomState, error, isConnected, isSynced } = useRoomContext<TPresence>();

  return {
    room,
    status: roomState,
    error,
    isConnected,
    isSynced,
  };
}
