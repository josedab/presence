import type { Room } from '@presence/core';
export interface TrackCursorOptions {
    /**
     * Room instance. If not provided, uses the current room from context.
     */
    room?: Room<Record<string, unknown>>;
    /**
     * Whether to track scroll offset
     * @default false
     */
    trackScroll?: boolean;
    /**
     * Element to track scroll on (for trackScroll)
     * @default window
     */
    scrollElement?: HTMLElement | Window;
}
/**
 * Svelte action to track cursor position on an element.
 *
 * @param node - The element to track cursor on
 * @param options - Tracking options
 *
 * @example
 * ```svelte
 * <script>
 *   import { trackCursor } from '@presence/svelte';
 * </script>
 *
 * <div use:trackCursor>
 *   Content with cursor tracking
 * </div>
 * ```
 */
export declare function trackCursor(node: HTMLElement, options?: TrackCursorOptions): {
    destroy: () => void;
    update?: (options: TrackCursorOptions) => void;
};
//# sourceMappingURL=track-cursor.d.ts.map