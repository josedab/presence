import { ConnectionState } from '@presence/shared';

import type { IRoom, EnterRoomOptions } from './room';

/**
 * Configuration options for creating a PresenceClient
 */
export interface PresenceClientOptions {
  /**
   * The WebSocket server URL (e.g., 'wss://your-server.com')
   */
  serverUrl: string;

  /**
   * JWT token for authentication
   */
  token?: string;

  /**
   * API key for authentication (alternative to token)
   */
  apiKey?: string;

  /**
   * Custom client ID (auto-generated if not provided)
   */
  clientId?: string;

  /**
   * Enable automatic reconnection (default: true)
   */
  autoReconnect?: boolean;

  /**
   * Maximum number of reconnection attempts (default: 10)
   */
  maxReconnectAttempts?: number;

  /**
   * Initial reconnection delay in ms (default: 1000)
   */
  reconnectInterval?: number;

  /**
   * Maximum reconnection delay in ms (default: 30000)
   */
  maxReconnectInterval?: number;

  /**
   * Heartbeat interval in ms (default: 30000)
   */
  heartbeatInterval?: number;
}

/**
 * Interface for the main PresenceClient
 */
export interface IPresenceClient {
  /**
   * Unique client identifier
   */
  readonly clientId: string;

  /**
   * Current connection state
   */
  readonly connectionState: ConnectionState;

  /**
   * Connect to the server
   */
  connect(): Promise<void>;

  /**
   * Disconnect from the server
   */
  disconnect(): void;

  /**
   * Enter a room with the given ID
   * @param roomId - Unique room identifier
   * @param options - Room entry options
   * @returns Promise resolving to the Room instance
   */
  enter<TPresence extends Record<string, unknown> = Record<string, unknown>>(
    roomId: string,
    options?: EnterRoomOptions<TPresence>
  ): Promise<IRoom<TPresence>>;

  /**
   * Leave a room
   * @param roomId - Room to leave
   */
  leave(roomId: string): Promise<void>;

  /**
   * Get a room by ID (if currently joined)
   * @param roomId - Room identifier
   */
  getRoom<TPresence extends Record<string, unknown> = Record<string, unknown>>(
    roomId: string
  ): IRoom<TPresence> | undefined;

  /**
   * Get all currently joined rooms
   */
  getRooms(): Map<string, IRoom<Record<string, unknown>>>;

  /**
   * Subscribe to connection state changes
   */
  onConnectionStateChange(callback: (state: ConnectionState) => void): () => void;

  /**
   * Subscribe to errors
   */
  onError(callback: (error: Error) => void): () => void;
}

/**
 * Authentication configuration
 */
export interface AuthConfig {
  token?: string;
  apiKey?: string;
}
