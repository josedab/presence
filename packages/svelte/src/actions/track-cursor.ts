import type { Room } from '@presence/core';
import { getCurrentRoom } from '../context';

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
export function trackCursor(
  node: HTMLElement,
  options: TrackCursorOptions = {}
): { destroy: () => void; update?: (options: TrackCursorOptions) => void } {
  let currentOptions = options;
  const room = currentOptions.room ?? getCurrentRoom();

  if (!room) {
    console.warn('[Presence] trackCursor action was used without a room.');
    return { destroy: () => {} };
  }

  let lastScrollX = 0;
  let lastScrollY = 0;

  const handleMouseMove = (event: MouseEvent) => {
    const rect = node.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const cursor: Parameters<typeof room.updateCursor>[0] = {
      x,
      y,
    };

    if (currentOptions.trackScroll) {
      cursor.scrollOffset = {
        x: lastScrollX,
        y: lastScrollY,
      };
    }

    room.updateCursor(cursor);
  };

  const handleMouseLeave = () => {
    room.updateCursor(null);
  };

  const handleScroll = () => {
    const scrollElement = currentOptions.scrollElement ?? window;
    if (scrollElement instanceof Window) {
      lastScrollX = scrollElement.scrollX;
      lastScrollY = scrollElement.scrollY;
    } else {
      lastScrollX = scrollElement.scrollLeft;
      lastScrollY = scrollElement.scrollTop;
    }
  };

  node.addEventListener('mousemove', handleMouseMove);
  node.addEventListener('mouseleave', handleMouseLeave);

  if (currentOptions.trackScroll) {
    const scrollElement = currentOptions.scrollElement ?? window;
    scrollElement.addEventListener('scroll', handleScroll);
  }

  return {
    update(newOptions: TrackCursorOptions) {
      // Remove old scroll listener
      if (currentOptions.trackScroll) {
        const oldScrollElement = currentOptions.scrollElement ?? window;
        oldScrollElement.removeEventListener('scroll', handleScroll);
      }

      currentOptions = newOptions;

      // Add new scroll listener
      if (currentOptions.trackScroll) {
        const scrollElement = currentOptions.scrollElement ?? window;
        scrollElement.addEventListener('scroll', handleScroll);
      }
    },
    destroy() {
      node.removeEventListener('mousemove', handleMouseMove);
      node.removeEventListener('mouseleave', handleMouseLeave);

      if (currentOptions.trackScroll) {
        const scrollElement = currentOptions.scrollElement ?? window;
        scrollElement.removeEventListener('scroll', handleScroll);
      }

      room.updateCursor(null);
    },
  };
}
