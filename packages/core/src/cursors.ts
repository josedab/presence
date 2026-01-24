import { DEFAULT_CURSOR_THROTTLE } from '@presence/shared';

import type { AwarenessManager, AwarenessChange } from './awareness';
import type {
  Cursor,
  CursorPosition,
  CursorsManager,
  CursorOptions,
  InterpolatedCursor,
} from './types/cursor';
import type { User } from './types/presence';
import { EventEmitter } from './utils/event-emitter';
import {
  createInterpolationState,
  updateTarget,
  interpolateStep,
  type InterpolationState,
} from './utils/interpolation';
import { throttle, type ThrottledFunction } from './utils/throttle';

interface CursorEvents<TPresence extends Record<string, unknown>> {
  update: [cursors: Map<string, Cursor<TPresence>>];
  [key: string]: unknown[];
}

export interface CursorManagerOptions {
  /**
   * User ID for this client
   */
  userId: string;

  /**
   * Throttle interval for cursor updates (default: 50ms)
   */
  throttle?: number;

  /**
   * Enable interpolation (default: true)
   */
  interpolation?: boolean;

  /**
   * Interpolation smoothing factor (default: 0.15)
   */
  smoothing?: number;

  /**
   * Hide cursor after inactivity in ms (default: 5000)
   */
  hideAfter?: number;
}

/**
 * Manages cursor tracking for a room
 */
export class CursorManager<TPresence extends Record<string, unknown> = Record<string, unknown>>
  extends EventEmitter<CursorEvents<TPresence>>
  implements CursorsManager<TPresence>
{
  private awareness: AwarenessManager;
  private options: CursorOptions;
  private throttledUpdate: ThrottledFunction<(position: CursorPosition | null) => void> | null =
    null;
  private cursorCache: Map<string, Cursor<TPresence>> = new Map();
  private interpolationStates: Map<string, InterpolationState> = new Map();
  private animationFrameId: number | null = null;
  private cleanupHandler: (() => void) | null = null;
  private hideTimeouts: Map<string, ReturnType<typeof setTimeout>> = new Map();

  constructor(awareness: AwarenessManager, options: CursorManagerOptions) {
    super();

    this.awareness = awareness;
    this.options = {
      throttle: options.throttle ?? DEFAULT_CURSOR_THROTTLE,
      interpolation: options.interpolation ?? true,
      smoothing: options.smoothing ?? 0.15,
      hideAfter: options.hideAfter ?? 5000,
    };

    this.setupListeners();
    this.setupThrottledUpdate();
  }

  private setupListeners(): void {
    this.cleanupHandler = this.awareness.on('change', (changes: AwarenessChange) => {
      this.handleAwarenessChange(changes);
    });
  }

  private setupThrottledUpdate(): void {
    this.throttledUpdate = throttle(
      (position: CursorPosition | null) => {
        this.awareness.setLocalStateField('cursor', position);
      },
      this.options.throttle!,
      { leading: true, trailing: true }
    );
  }

  private handleAwarenessChange(changes: AwarenessChange): void {
    const states = this.awareness.getStates();
    let hasChanges = false;

    // Process all clients (added, updated, removed)
    const allClients = [...changes.added, ...changes.updated, ...changes.removed];

    for (const clientId of allClients) {
      // Skip self
      if (clientId === this.awareness.clientId) {
        continue;
      }

      const state = states.get(clientId);
      const cursorKey = `${clientId}`;

      // Handle removed clients
      if (changes.removed.includes(clientId)) {
        if (this.cursorCache.has(cursorKey)) {
          this.cursorCache.delete(cursorKey);
          this.interpolationStates.delete(cursorKey);
          this.clearHideTimeout(cursorKey);
          hasChanges = true;
        }
        continue;
      }

      // Skip if no cursor data
      if (!state?.cursor || !state?.user) {
        // Cursor was removed
        if (this.cursorCache.has(cursorKey)) {
          this.cursorCache.delete(cursorKey);
          this.interpolationStates.delete(cursorKey);
          this.clearHideTimeout(cursorKey);
          hasChanges = true;
        }
        continue;
      }

      // Create or update cursor
      const user: User<TPresence> = {
        id: state.user.id,
        connectionId: `cn_${clientId}`,
        presence: (state.presence || {}) as TPresence,
        isSelf: false,
        joinedAt: Date.now(),
        lastUpdatedAt: Date.now(),
      };

      const cursor: Cursor<TPresence> = {
        x: state.cursor.x,
        y: state.cursor.y,
        elementId: state.cursor.elementId,
        user,
        lastUpdatedAt: Date.now(),
      };

      this.cursorCache.set(cursorKey, cursor);
      hasChanges = true;

      // Update interpolation state
      const existingState = this.interpolationStates.get(cursorKey);
      if (existingState) {
        this.interpolationStates.set(cursorKey, updateTarget(existingState, cursor.x, cursor.y));
      } else {
        this.interpolationStates.set(cursorKey, createInterpolationState(cursor.x, cursor.y));
      }

      // Reset hide timeout
      this.resetHideTimeout(cursorKey);
    }

    if (hasChanges) {
      this.emit('update', this.getCursors());
    }
  }

  private resetHideTimeout(cursorKey: string): void {
    this.clearHideTimeout(cursorKey);

    if (this.options.hideAfter && this.options.hideAfter > 0) {
      const timeout = setTimeout(() => {
        this.cursorCache.delete(cursorKey);
        this.interpolationStates.delete(cursorKey);
        this.emit('update', this.getCursors());
      }, this.options.hideAfter);

      this.hideTimeouts.set(cursorKey, timeout);
    }
  }

  private clearHideTimeout(cursorKey: string): void {
    const existing = this.hideTimeouts.get(cursorKey);
    if (existing) {
      clearTimeout(existing);
      this.hideTimeouts.delete(cursorKey);
    }
  }

  getCursors(): Map<string, Cursor<TPresence>> {
    return new Map(this.cursorCache);
  }

  getInterpolatedCursors(): Map<string, InterpolatedCursor<TPresence>> {
    const interpolated = new Map<string, InterpolatedCursor<TPresence>>();

    this.cursorCache.forEach((cursor, key) => {
      const state = this.interpolationStates.get(key);
      if (state) {
        interpolated.set(key, {
          ...cursor,
          interpolatedX: state.x,
          interpolatedY: state.y,
          velocityX: state.velocityX,
          velocityY: state.velocityY,
        });
      } else {
        interpolated.set(key, {
          ...cursor,
          interpolatedX: cursor.x,
          interpolatedY: cursor.y,
          velocityX: 0,
          velocityY: 0,
        });
      }
    });

    return interpolated;
  }

  updateCursor(position: CursorPosition | null): void {
    this.throttledUpdate?.(position);
  }

  subscribe(callback: (cursors: Map<string, Cursor<TPresence>>) => void): () => void {
    return this.on('update', callback);
  }

  startInterpolation(): void {
    if (this.animationFrameId !== null || !this.options.interpolation) {
      return;
    }

    const animate = () => {
      let hasChanges = false;

      this.interpolationStates.forEach((state, key) => {
        const newState = interpolateStep(state, {
          smoothing: this.options.smoothing,
        });

        if (newState.x !== state.x || newState.y !== state.y) {
          this.interpolationStates.set(key, newState);
          hasChanges = true;
        }
      });

      if (hasChanges) {
        // Emit update for interpolated cursors
        this.emit('update', this.getCursors());
      }

      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  stopInterpolation(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  setOptions(options: Partial<CursorOptions>): void {
    this.options = { ...this.options, ...options };

    // Rebuild throttled update if throttle changed
    if (options.throttle !== undefined) {
      this.throttledUpdate?.cancel();
      this.setupThrottledUpdate();
    }
  }

  /**
   * Clear all cursors
   */
  clear(): void {
    this.cursorCache.clear();
    this.interpolationStates.clear();
    this.hideTimeouts.forEach((timeout) => clearTimeout(timeout));
    this.hideTimeouts.clear();
    this.throttledUpdate?.cancel();
  }

  /**
   * Destroy the cursor manager
   */
  destroy(): void {
    this.stopInterpolation();
    this.clear();
    if (this.cleanupHandler) {
      this.cleanupHandler();
      this.cleanupHandler = null;
    }
    this.throttledUpdate = null;
    this.removeAllListeners();
  }
}

/**
 * Create a cursor manager
 */
export function createCursorManager<TPresence extends Record<string, unknown>>(
  awareness: AwarenessManager,
  options: CursorManagerOptions
): CursorManager<TPresence> {
  return new CursorManager(awareness, options);
}
