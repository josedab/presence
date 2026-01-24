import { useCallback, useSyncExternalStore } from 'react';

import { useRoomContext } from '../context/room-context';

/**
 * Hook for reading and updating the current user's presence
 *
 * @returns Tuple of [presence, updatePresence]
 */
export function usePresence<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): [TPresence | null, (update: Partial<TPresence>) => void] {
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
    const self = room.getSelf();
    return self?.presence ?? null;
  }, [room]);

  const presence = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const updatePresence = useCallback(
    (update: Partial<TPresence>) => {
      room?.updatePresence(update);
    },
    [room]
  );

  return [presence, updatePresence];
}
