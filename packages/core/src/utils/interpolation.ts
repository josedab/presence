/**
 * State for interpolation calculations
 */
export interface InterpolationState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  velocityX: number;
  velocityY: number;
  lastUpdateTime: number;
}

/**
 * Options for interpolation
 */
export interface InterpolationOptions {
  /**
   * Smoothing factor (0-1, lower = smoother but slower)
   * Default: 0.15
   */
  smoothing?: number;

  /**
   * Minimum velocity threshold (stops animation when below)
   * Default: 0.01
   */
  velocityThreshold?: number;

  /**
   * Maximum speed cap
   * Default: Infinity
   */
  maxSpeed?: number;
}

const DEFAULT_SMOOTHING = 0.15;
const DEFAULT_VELOCITY_THRESHOLD = 0.01;

/**
 * Create initial interpolation state
 *
 * @param x - Initial X position
 * @param y - Initial Y position
 * @returns Initial interpolation state
 */
export function createInterpolationState(x: number, y: number): InterpolationState {
  return {
    x,
    y,
    targetX: x,
    targetY: y,
    velocityX: 0,
    velocityY: 0,
    lastUpdateTime: Date.now(),
  };
}

/**
 * Update the target position for interpolation
 *
 * @param state - Current interpolation state
 * @param targetX - New target X position
 * @param targetY - New target Y position
 * @returns Updated state
 */
export function updateTarget(
  state: InterpolationState,
  targetX: number,
  targetY: number
): InterpolationState {
  return {
    ...state,
    targetX,
    targetY,
  };
}

/**
 * Perform one step of interpolation (lerp with smoothing)
 *
 * @param state - Current interpolation state
 * @param options - Interpolation options
 * @returns Updated state
 */
export function interpolateStep(
  state: InterpolationState,
  options: InterpolationOptions = {}
): InterpolationState {
  const {
    smoothing = DEFAULT_SMOOTHING,
    velocityThreshold = DEFAULT_VELOCITY_THRESHOLD,
    maxSpeed = Infinity,
  } = options;

  const now = Date.now();
  // Normalize to ~60fps, ensure at least 1 frame, cap at 3 frames
  const deltaTime = Math.max(1, Math.min((now - state.lastUpdateTime) / 16.67, 3));

  // Calculate distance to target
  const dx = state.targetX - state.x;
  const dy = state.targetY - state.y;

  // Calculate velocity with smoothing (exponential decay)
  let velocityX = dx * smoothing * deltaTime;
  let velocityY = dy * smoothing * deltaTime;

  // Apply speed cap
  const speed = Math.sqrt(velocityX * velocityX + velocityY * velocityY);
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    velocityX *= scale;
    velocityY *= scale;
  }

  // Apply velocity
  let newX = state.x + velocityX;
  let newY = state.y + velocityY;

  // Snap to target if close enough
  const distanceSquared = dx * dx + dy * dy;
  if (distanceSquared < velocityThreshold * velocityThreshold) {
    newX = state.targetX;
    newY = state.targetY;
    velocityX = 0;
    velocityY = 0;
  }

  return {
    x: newX,
    y: newY,
    targetX: state.targetX,
    targetY: state.targetY,
    velocityX,
    velocityY,
    lastUpdateTime: now,
  };
}

/**
 * Check if interpolation is complete (at target)
 *
 * @param state - Interpolation state
 * @param threshold - Distance threshold
 * @returns True if at target
 */
export function isAtTarget(state: InterpolationState, threshold: number = 0.5): boolean {
  const dx = state.targetX - state.x;
  const dy = state.targetY - state.y;
  return dx * dx + dy * dy < threshold * threshold;
}

/**
 * Linear interpolation between two values
 *
 * @param start - Start value
 * @param end - End value
 * @param t - Interpolation factor (0-1)
 * @returns Interpolated value
 */
export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * Math.max(0, Math.min(1, t));
}

/**
 * Smooth step interpolation (ease in-out)
 *
 * @param t - Input value (0-1)
 * @returns Smoothed value (0-1)
 */
export function smoothStep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Smoother step interpolation (Ken Perlin's improvement)
 *
 * @param t - Input value (0-1)
 * @returns Smoothed value (0-1)
 */
export function smootherStep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * clamped * (clamped * (clamped * 6 - 15) + 10);
}

/**
 * Calculate exponential decay factor
 *
 * @param deltaTime - Time since last update in ms
 * @param halfLife - Half-life of the decay in ms
 * @returns Decay factor (0-1)
 */
export function exponentialDecay(deltaTime: number, halfLife: number): number {
  return Math.pow(0.5, deltaTime / halfLife);
}
