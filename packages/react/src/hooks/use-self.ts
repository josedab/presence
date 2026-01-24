import type { User } from '@presence/core';
import { useCallback, useSyncExternalStore } from 'react';

import { useRoomContext } from '../context/room-context';

/**
 * Hook for getting the current user's data
 *
 * @returns The current user or null if not connected
 */
export function useSelf<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): User<TPresence> | null {
  const { room } = useRoomContext<TPresence>();

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!room) return () => {};
      return room.subscribe('self', callback);
    },
    [room]
  );

  const getSnapshot = useCallback(() => {
    if (!room) return null;
    return room.getSelf();
  }, [room]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
