import { writable, type Readable } from 'svelte/store';
import type { Room, Cursor, CursorPosition } from '@presence/core';
import { getCurrentRoom } from '../context';
import { onDestroy } from 'svelte';

export interface CursorsOptions {
  /**
   * Enable cursor interpolation for smooth rendering
   * @default false
   */
  interpolate?: boolean;
}

export interface CursorsStore<TPresence extends Record<string, unknown>>
  extends Readable<Map<string, Cursor<TPresence>>> {
  /** Update the current user's cursor position */
  updateCursor: (cursor: CursorPosition | null) => void;
}

/**
 * Create a store for cursor positions.
 *
 * @param options - Cursor options
 * @param room - Optional room instance. If not provided, uses the current room from context.
 * @returns Store with cursors and update method
 *
 * @example
 * ```svelte
 * <script>
 *   import { useCursors } from '@presence/svelte';
 *
 *   const cursors = useCursors({ interpolate: true });
 *
 *   function handleMouseMove(e) {
 *     cursors.updateCursor({ x: e.clientX, y: e.clientY });
 *   }
 * </script>
 *
 * <div on:mousemove={handleMouseMove}>
 *   {#each [...$cursors] as [userId, cursor]}
 *     <div style="transform: translate({cursor.x}px, {cursor.y}px)">
 *       Cursor
 *     </div>
 *   {/each}
 * </div>
 * ```
 */
export function useCursors<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  options: CursorsOptions = {},
  room?: Room<TPresence>
): CursorsStore<TPresence> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const { interpolate = false } = options;

  const cursors = writable<Map<string, Cursor<TPresence>>>(new Map());

  if (!activeRoom) {
    console.warn('[Presence] useCursors() was called without a room.');
    return {
      subscribe: cursors.subscribe,
      updateCursor: () => {},
    };
  }

  // Get initial cursors
  const initialCursors = activeRoom.cursors.getCursors();
  cursors.set(new Map(initialCursors));

  let rafId: number | null = null;
  let unsubscribe: (() => void) | null = null;

  if (interpolate) {
    // Set up interpolation loop
    const updateInterpolatedCursors = () => {
      const interpolated = activeRoom.cursors.getInterpolatedCursors();
      cursors.set(new Map(interpolated));
      rafId = requestAnimationFrame(updateInterpolatedCursors);
    };
    rafId = requestAnimationFrame(updateInterpolatedCursors);
  } else {
    // Subscribe to cursor changes
    unsubscribe = activeRoom.subscribe('cursors', (cursorMap) => {
      cursors.set(new Map(cursorMap));
    });
  }

  onDestroy(() => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
    }
    unsubscribe?.();
  });

  return {
    subscribe: cursors.subscribe,
    updateCursor: (cursor: CursorPosition | null) => {
      activeRoom.updateCursor(cursor);
    },
  };
}
