import { RoomState } from '@presence/shared';

import type { CursorPosition, CursorsManager } from './cursor';
import type { IPresenceDocument } from './document';
import type { User } from './presence';

/**
 * Options for entering a room
 */
export interface EnterRoomOptions<TPresence = Record<string, unknown>> {
  /**
   * Initial presence state for the user
   */
  initialPresence?: TPresence;

  /**
   * Timeout for room connection in ms (default: 10000)
   */
  timeout?: number;
}

/**
 * Interface for a Room instance
 */
export interface IRoom<TPresence extends Record<string, unknown> = Record<string, unknown>> {
  /**
   * Unique room identifier
   */
  readonly id: string;

  /**
   * Current room connection state
   */
  readonly state: RoomState;

  /**
   * The shared document for this room
   */
  readonly document: IPresenceDocument;

  /**
   * Cursor manager for this room
   */
  readonly cursors: CursorsManager<TPresence>;

  /**
   * Get the current user's data
   */
  getSelf(): User<TPresence> | null;

  /**
   * Get all other users in the room
   */
  getOthers(): readonly User<TPresence>[];

  /**
   * Get all users (including self)
   */
  getUsers(): readonly User<TPresence>[];

  /**
   * Update the current user's presence
   * @param presence - Partial presence to merge with existing presence
   */
  updatePresence(presence: Partial<TPresence>): void;

  /**
   * Update the current user's cursor position
   * @param cursor - Cursor position or null to hide cursor
   */
  updateCursor(cursor: CursorPosition | null): void;

  /**
   * Subscribe to room state changes
   */
  subscribe(type: 'status', callback: (state: RoomState) => void): () => void;

  /**
   * Subscribe to self updates
   */
  subscribe(type: 'self', callback: (self: User<TPresence> | null) => void): () => void;

  /**
   * Subscribe to others updates
   */
  subscribe(type: 'others', callback: (others: readonly User<TPresence>[]) => void): () => void;

  /**
   * Subscribe to cursor updates
   */
  subscribe(
    type: 'cursors',
    callback: (cursors: Map<string, CursorPosition & { user: User<TPresence> }>) => void
  ): () => void;

  /**
   * Subscribe to errors
   */
  subscribe(type: 'error', callback: (error: Error) => void): () => void;

  /**
   * Leave the room
   */
  leave(): Promise<void>;
}

/**
 * Room subscription types
 */
export type RoomSubscriptionType = 'status' | 'self' | 'others' | 'cursors' | 'error';
