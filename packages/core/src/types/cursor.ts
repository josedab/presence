import type { User } from './presence';

/**
 * Position of a cursor
 */
export interface CursorPosition {
  /**
   * X coordinate (viewport or element-relative)
   */
  x: number;

  /**
   * Y coordinate (viewport or element-relative)
   */
  y: number;

  /**
   * Optional element ID for element-relative positioning
   */
  elementId?: string;

  /**
   * Optional scroll offset for the element
   */
  scrollOffset?: {
    x: number;
    y: number;
  };
}

/**
 * A cursor with user information
 */
export interface Cursor<TPresence extends Record<string, unknown> = Record<string, unknown>>
  extends CursorPosition {
  /**
   * The user who owns this cursor
   */
  user: User<TPresence>;

  /**
   * Timestamp of last update
   */
  lastUpdatedAt: number;
}

/**
 * Interpolated cursor with velocity
 */
export interface InterpolatedCursor<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
> extends Cursor<TPresence> {
  /**
   * Interpolated X position for smooth rendering
   */
  interpolatedX: number;

  /**
   * Interpolated Y position for smooth rendering
   */
  interpolatedY: number;

  /**
   * Velocity X for animation
   */
  velocityX: number;

  /**
   * Velocity Y for animation
   */
  velocityY: number;
}

/**
 * Options for cursor tracking
 */
export interface CursorOptions {
  /**
   * Throttle cursor updates in ms (default: 50)
   */
  throttle?: number;

  /**
   * Enable smooth interpolation (default: true)
   */
  interpolation?: boolean;

  /**
   * Interpolation smoothing factor 0-1 (default: 0.15)
   */
  smoothing?: number;

  /**
   * Hide cursor after inactivity in ms (default: 5000)
   */
  hideAfter?: number;

  /**
   * Element ID for element-relative tracking
   */
  elementId?: string;
}

/**
 * Cursor manager interface
 */
export interface CursorsManager<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
> {
  /**
   * Get all cursors (excluding self)
   */
  getCursors(): Map<string, Cursor<TPresence>>;

  /**
   * Get interpolated cursors for rendering
   */
  getInterpolatedCursors(): Map<string, InterpolatedCursor<TPresence>>;

  /**
   * Update the current user's cursor position
   */
  updateCursor(position: CursorPosition | null): void;

  /**
   * Subscribe to cursor updates
   */
  subscribe(callback: (cursors: Map<string, Cursor<TPresence>>) => void): () => void;

  /**
   * Start interpolation animation loop
   */
  startInterpolation(): void;

  /**
   * Stop interpolation animation loop
   */
  stopInterpolation(): void;

  /**
   * Set cursor options
   */
  setOptions(options: Partial<CursorOptions>): void;
}
