/**
 * Represents a user in a room
 */
export interface User<TPresence extends Record<string, unknown> = Record<string, unknown>> {
  /**
   * Unique user identifier (from authentication)
   */
  id: string;

  /**
   * Connection-specific identifier
   */
  connectionId: string;

  /**
   * User's custom presence data
   */
  presence: TPresence;

  /**
   * Whether this is the current user
   */
  isSelf: boolean;

  /**
   * Timestamp when the user joined the room
   */
  joinedAt: number;

  /**
   * Timestamp of last presence update
   */
  lastUpdatedAt: number;
}

/**
 * Presence state update
 */
export interface PresenceState<TPresence = Record<string, unknown>> {
  /**
   * User's custom presence data
   */
  presence: TPresence;

  /**
   * Timestamp of the update
   */
  timestamp: number;
}

/**
 * Options for presence updates
 */
export interface PresenceOptions {
  /**
   * Throttle updates in ms (default: 100)
   */
  throttle?: number;

  /**
   * Whether to broadcast immediately without throttling
   */
  immediate?: boolean;
}

/**
 * Presence manager interface
 */
export interface IPresenceManager<TPresence extends Record<string, unknown> = Record<string, unknown>> {
  /**
   * Get the current user's presence
   */
  getSelf(): User<TPresence> | null;

  /**
   * Get all other users' presence
   */
  getOthers(): readonly User<TPresence>[];

  /**
   * Update the current user's presence
   */
  updatePresence(presence: Partial<TPresence>, options?: PresenceOptions): void;

  /**
   * Subscribe to presence changes
   */
  subscribe(callback: (users: readonly User<TPresence>[]) => void): () => void;

  /**
   * Clear all presence state
   */
  clear(): void;
}
