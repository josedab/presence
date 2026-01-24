import { ConnectionState } from '@presence/shared';

/**
 * WebSocket connection configuration
 */
export interface ConnectionConfig {
  /**
   * WebSocket server URL
   */
  url: string;

  /**
   * Protocols to use for the WebSocket connection
   */
  protocols?: string | string[];

  /**
   * Enable automatic reconnection
   */
  autoReconnect: boolean;

  /**
   * Maximum reconnection attempts
   */
  maxReconnectAttempts: number;

  /**
   * Initial reconnection delay in ms
   */
  reconnectInterval: number;

  /**
   * Maximum reconnection delay in ms
   */
  maxReconnectInterval: number;

  /**
   * Heartbeat interval in ms
   */
  heartbeatInterval: number;

  /**
   * Connection timeout in ms
   */
  connectionTimeout: number;
}

/**
 * Connection event handlers
 */
export interface ConnectionEventHandlers {
  onOpen?: () => void;
  onClose?: (code: number, reason: string) => void;
  onError?: (error: Error) => void;
  onMessage?: (data: ArrayBuffer | string) => void;
  onStateChange?: (state: ConnectionState) => void;
}

/**
 * Connection manager interface
 */
export interface IConnectionManager {
  /**
   * Current connection state
   */
  readonly state: ConnectionState;

  /**
   * Connect to the server
   */
  connect(): Promise<void>;

  /**
   * Disconnect from the server
   */
  disconnect(): void;

  /**
   * Send binary data
   */
  send(data: Uint8Array): void;

  /**
   * Send string data
   */
  sendString(data: string): void;

  /**
   * Subscribe to connection state changes
   */
  onStateChange(callback: (state: ConnectionState) => void): () => void;

  /**
   * Subscribe to messages
   */
  onMessage(callback: (data: ArrayBuffer) => void): () => void;

  /**
   * Subscribe to errors
   */
  onError(callback: (error: Error) => void): () => void;

  /**
   * Check if connection is open
   */
  isConnected(): boolean;
}

/**
 * Reconnection state
 */
export interface ReconnectState {
  /**
   * Current attempt number
   */
  attempt: number;

  /**
   * Next reconnection delay
   */
  delay: number;

  /**
   * Whether reconnection is in progress
   */
  isReconnecting: boolean;

  /**
   * Scheduled reconnection timer ID
   */
  timerId?: ReturnType<typeof setTimeout>;
}
