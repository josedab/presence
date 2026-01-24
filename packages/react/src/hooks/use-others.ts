import type { User } from '@presence/core';
import { useCallback, useSyncExternalStore, useRef } from 'react';

import { useRoomContext } from '../context/room-context';

/**
 * Hook for getting all other users in the room
 *
 * @returns Readonly array of other users
 */
export function useOthers<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): readonly User<TPresence>[] {
  const { room } = useRoomContext<TPresence>();
  const cacheRef = useRef<readonly User<TPresence>[]>([]);

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!room) return () => {};
      return room.subscribe('others', callback);
    },
    [room]
  );

  const getSnapshot = useCallback(() => {
    if (!room) return cacheRef.current;
    const others = room.getOthers();
    // Only update cache if content changed
    if (
      others.length !== cacheRef.current.length ||
      !others.every((user, i) => user.connectionId === cacheRef.current[i]?.connectionId)
    ) {
      cacheRef.current = others;
    }
    return cacheRef.current;
  }, [room]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Hook for getting the count of other users
 */
export function useOthersCount(): number {
  const others = useOthers();
  return others.length;
}

/**
 * Hook for getting other users with a selector
 */
export function useOthersMapped<
  TPresence extends Record<string, unknown>,
  TResult,
>(selector: (user: User<TPresence>) => TResult): readonly TResult[] {
  const others = useOthers<TPresence>();
  return others.map(selector);
}
