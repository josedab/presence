import type { Cursor, CursorPosition, InterpolatedCursor } from '@presence/core';
import { useCallback, useSyncExternalStore, useRef } from 'react';

import { useRoomContext } from '../context/room-context';

export interface UseCursorsResult<TPresence extends Record<string, unknown>> {
  cursors: Map<string, Cursor<TPresence>>;
  updateCursor: (position: CursorPosition | null) => void;
}

/**
 * Hook for cursor tracking
 *
 * @returns Cursors map and update function
 */
export function useCursors<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): UseCursorsResult<TPresence> {
  const { room } = useRoomContext<TPresence>();
  const cacheRef = useRef<Map<string, Cursor<TPresence>>>(new Map());

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!room) return () => {};
      return room.subscribe('cursors', callback);
    },
    [room]
  );

  const getSnapshot = useCallback(() => {
    if (!room) return cacheRef.current;
    const cursors = room.cursors.getCursors();
    cacheRef.current = cursors;
    return cursors;
  }, [room]);

  const cursors = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const updateCursor = useCallback(
    (position: CursorPosition | null) => {
      room?.updateCursor(position);
    },
    [room]
  );

  return { cursors, updateCursor };
}

/**
 * Hook for interpolated cursors (for smooth rendering)
 */
export function useInterpolatedCursors<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): Map<string, InterpolatedCursor<TPresence>> {
  const { room } = useRoomContext<TPresence>();
  const cacheRef = useRef<Map<string, InterpolatedCursor<TPresence>>>(new Map());

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!room) return () => {};
      return room.subscribe('cursors', callback);
    },
    [room]
  );

  const getSnapshot = useCallback(() => {
    if (!room) return cacheRef.current;
    const cursors = room.cursors.getInterpolatedCursors();
    cacheRef.current = cursors;
    return cursors;
  }, [room]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
