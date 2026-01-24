import { ConnectionState, RoomState } from '@presence/shared';

import type { Cursor, CursorPosition } from './cursor';
import type { User } from './presence';

/**
 * Event emitter interface
 */
export interface IEventEmitter<TEvents extends Record<string, unknown[]>> {
  /**
   * Add an event listener
   */
  on<K extends keyof TEvents>(event: K, callback: (...args: TEvents[K]) => void): () => void;

  /**
   * Add a one-time event listener
   */
  once<K extends keyof TEvents>(event: K, callback: (...args: TEvents[K]) => void): () => void;

  /**
   * Remove an event listener
   */
  off<K extends keyof TEvents>(event: K, callback: (...args: TEvents[K]) => void): void;

  /**
   * Emit an event
   */
  emit<K extends keyof TEvents>(event: K, ...args: TEvents[K]): void;

  /**
   * Remove all listeners for an event (or all events)
   */
  removeAllListeners<K extends keyof TEvents>(event?: K): void;
}

/**
 * Client-level events
 */
export interface ClientEvents {
  connectionStateChange: [state: ConnectionState];
  error: [error: Error];
  roomJoined: [roomId: string];
  roomLeft: [roomId: string];
  [key: string]: unknown[];
}

/**
 * Room-level events
 */
export interface RoomEvents<TPresence extends Record<string, unknown> = Record<string, unknown>> {
  status: [state: RoomState];
  self: [user: User<TPresence> | null];
  others: [users: readonly User<TPresence>[]];
  cursors: [cursors: Map<string, Cursor<TPresence>>];
  cursorUpdate: [userId: string, cursor: CursorPosition | null];
  presenceUpdate: [userId: string, presence: Partial<TPresence>];
  error: [error: Error];
  userJoined: [user: User<TPresence>];
  userLeft: [user: User<TPresence>];
  [key: string]: unknown[];
}

/**
 * Document-level events
 */
export interface DocumentEvents {
  update: [update: Uint8Array, origin: string];
  synced: [];
  [key: string]: unknown[];
}

/**
 * Callback types for subscriptions
 */
export type UnsubscribeFn = () => void;

export type ConnectionStateCallback = (state: ConnectionState) => void;
export type RoomStateCallback = (state: RoomState) => void;
export type ErrorCallback = (error: Error) => void;
export type SelfCallback<TPresence extends Record<string, unknown>> = (user: User<TPresence> | null) => void;
export type OthersCallback<TPresence extends Record<string, unknown>> = (users: readonly User<TPresence>[]) => void;
export type CursorsCallback<TPresence extends Record<string, unknown>> = (cursors: Map<string, Cursor<TPresence>>) => void;
