import { ref, readonly, onUnmounted, type Ref } from 'vue';
import type { Room, Cursor, CursorPosition } from '@presence/core';
import { useCurrentRoom } from './use-room';

export interface UseCursorsOptions {
  /**
   * Enable cursor interpolation for smooth rendering
   * @default false
   */
  interpolate?: boolean;
}

export interface UseCursorsReturn {
  /** Map of user IDs to cursor positions */
  cursors: Readonly<Ref<Map<string, Cursor>>>;
  /** Update the current user's cursor position */
  updateCursor: (cursor: CursorPosition | null) => void;
}

/**
 * Manage cursors in a room.
 *
 * @param options - Cursor options
 * @param room - Optional room instance. If not provided, uses the current room from context.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useCursors } from '@presence/vue';
 *
 * const { cursors, updateCursor } = useCursors({ interpolate: true });
 *
 * const handleMouseMove = (e) => {
 *   updateCursor({ x: e.clientX, y: e.clientY });
 * };
 *
 * const handleMouseLeave = () => {
 *   updateCursor(null);
 * };
 * </script>
 *
 * <template>
 *   <div @mousemove="handleMouseMove" @mouseleave="handleMouseLeave">
 *     <CursorComponent
 *       v-for="[userId, cursor] in cursors"
 *       :key="userId"
 *       :cursor="cursor"
 *     />
 *   </div>
 * </template>
 * ```
 */
export function useCursors<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  options: UseCursorsOptions = {},
  room?: Room<TPresence>
): UseCursorsReturn {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;
  const { interpolate = false } = options;

  const cursors = ref(new Map<string, Cursor>()) as Ref<Map<string, Cursor>>;

  if (!activeRoom) {
    console.warn('[Presence] useCursors() was called without a room. Did you forget to call useRoom()?');
    return {
      cursors: readonly(cursors) as unknown as Readonly<Ref<Map<string, Cursor>>>,
      updateCursor: () => {},
    };
  }

  // Get initial cursors
  const initialCursors = activeRoom.cursors.getCursors();
  cursors.value = new Map(initialCursors);

  let rafId: number | null = null;

  if (interpolate) {
    // Set up interpolation loop
    const updateInterpolatedCursors = () => {
      const interpolated = activeRoom.cursors.getInterpolatedCursors();
      cursors.value = new Map(interpolated);
      rafId = requestAnimationFrame(updateInterpolatedCursors);
    };
    rafId = requestAnimationFrame(updateInterpolatedCursors);
  } else {
    // Subscribe to cursor changes
    const unsubscribe = activeRoom.subscribe('cursors', (cursorMap) => {
      cursors.value = new Map(cursorMap);
    });

    onUnmounted(() => {
      unsubscribe();
    });
  }

  onUnmounted(() => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
    }
  });

  const updateCursor = (cursor: CursorPosition | null) => {
    activeRoom.updateCursor(cursor);
  };

  return {
    cursors: readonly(cursors) as unknown as Readonly<Ref<Map<string, Cursor>>>,
    updateCursor,
  };
}
