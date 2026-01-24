import { type Readable } from 'svelte/store';
import type { Room, Cursor, CursorPosition } from '@presence/core';
export interface CursorsOptions {
    /**
     * Enable cursor interpolation for smooth rendering
     * @default false
     */
    interpolate?: boolean;
}
export interface CursorsStore<TPresence extends Record<string, unknown>> extends Readable<Map<string, Cursor<TPresence>>> {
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
export declare function useCursors<TPresence extends Record<string, unknown> = Record<string, unknown>>(options?: CursorsOptions, room?: Room<TPresence>): CursorsStore<TPresence>;
//# sourceMappingURL=cursors.d.ts.map