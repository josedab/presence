import { writable } from 'svelte/store';
import { getCurrentRoom } from '../context';
import { onDestroy } from 'svelte';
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
export function useCursors(options = {}, room) {
    const activeRoom = room ?? getCurrentRoom();
    const { interpolate = false } = options;
    const cursors = writable(new Map());
    if (!activeRoom) {
        console.warn('[Presence] useCursors() was called without a room.');
        return {
            subscribe: cursors.subscribe,
            updateCursor: () => { },
        };
    }
    // Get initial cursors
    const initialCursors = activeRoom.cursors.getCursors();
    cursors.set(new Map(initialCursors));
    let rafId = null;
    let unsubscribe = null;
    if (interpolate) {
        // Set up interpolation loop
        const updateInterpolatedCursors = () => {
            const interpolated = activeRoom.cursors.getInterpolatedCursors();
            cursors.set(new Map(interpolated));
            rafId = requestAnimationFrame(updateInterpolatedCursors);
        };
        rafId = requestAnimationFrame(updateInterpolatedCursors);
    }
    else {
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
        updateCursor: (cursor) => {
            activeRoom.updateCursor(cursor);
        },
    };
}
