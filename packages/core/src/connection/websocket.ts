import { ConnectionState } from '@presence/shared';

import { createConnectionError } from '../errors';
import type { ConnectionConfig, IConnectionManager } from '../types/connection';
import { EventEmitter } from '../utils/event-emitter';

interface ConnectionEvents {
  stateChange: [state: ConnectionState];
  message: [data: ArrayBuffer];
  error: [error: Error];
  [key: string]: unknown[];
}

const DEFAULT_CONFIG: Partial<ConnectionConfig> = {
  autoReconnect: true,
  maxReconnectAttempts: 10,
  reconnectInterval: 1000,
  maxReconnectInterval: 30000,
  heartbeatInterval: 30000,
  connectionTimeout: 10000,
};

export class WebSocketManager extends EventEmitter<ConnectionEvents> implements IConnectionManager {
  private config: ConnectionConfig;
  private socket: WebSocket | null = null;
  private _state: ConnectionState = ConnectionState.DISCONNECTED;
  private connectPromise: Promise<void> | null = null;
  private connectResolve: (() => void) | null = null;
  private connectReject: ((error: Error) => void) | null = null;
  private connectionTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor(config: Partial<ConnectionConfig> & { url: string }) {
    super();
    this.config = { ...DEFAULT_CONFIG, ...config } as ConnectionConfig;
  }

  get state(): ConnectionState {
    return this._state;
  }

  private setState(state: ConnectionState): void {
    if (this._state !== state) {
      this._state = state;
      this.emit('stateChange', state);
    }
  }

  async connect(): Promise<void> {
    // If already connected, return immediately
    if (this._state === ConnectionState.CONNECTED) {
      return;
    }

    // If already connecting, wait for the existing promise
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = new Promise<void>((resolve, reject) => {
      this.connectResolve = resolve;
      this.connectReject = reject;

      this.setState(ConnectionState.CONNECTING);

      try {
        this.socket = new WebSocket(this.config.url, this.config.protocols);
        this.socket.binaryType = 'arraybuffer';

        this.setupSocketListeners();

        // Set connection timeout
        this.connectionTimeoutId = setTimeout(() => {
          if (this._state === ConnectionState.CONNECTING) {
            const error = createConnectionError('timeout');
            this.handleError(error);
            this.socket?.close();
          }
        }, this.config.connectionTimeout);
      } catch (error) {
        const connectionError = createConnectionError('failed', {
          cause: error instanceof Error ? error : new Error(String(error)),
        });
        reject(connectionError);
        this.connectPromise = null;
      }
    });

    return this.connectPromise;
  }

  private setupSocketListeners(): void {
    if (!this.socket) return;

    this.socket.onopen = () => {
      this.clearConnectionTimeout();
      this.setState(ConnectionState.CONNECTED);
      this.connectResolve?.();
      this.connectPromise = null;
      this.connectResolve = null;
      this.connectReject = null;
    };

    this.socket.onclose = (event) => {
      this.clearConnectionTimeout();
      const wasConnected = this._state === ConnectionState.CONNECTED;

      if (event.wasClean) {
        this.setState(ConnectionState.DISCONNECTED);
      } else if (wasConnected) {
        this.setState(ConnectionState.RECONNECTING);
      } else {
        this.setState(ConnectionState.DISCONNECTED);
        const error = createConnectionError('closed', {
          message: event.reason || 'Connection closed unexpectedly',
        });
        this.connectReject?.(error);
      }

      this.connectPromise = null;
      this.connectResolve = null;
      this.connectReject = null;
      this.socket = null;
    };

    this.socket.onerror = () => {
      const error = createConnectionError('failed');
      this.handleError(error);
    };

    this.socket.onmessage = (event) => {
      if (event.data instanceof ArrayBuffer) {
        this.emit('message', event.data);
      } else if (typeof event.data === 'string') {
        // Convert string to ArrayBuffer if needed
        const encoder = new TextEncoder();
        const data = encoder.encode(event.data).buffer;
        this.emit('message', data as ArrayBuffer);
      }
    };
  }

  private handleError(error: Error): void {
    this.emit('error', error);
    if (this.connectReject) {
      this.connectReject(error);
      this.connectPromise = null;
      this.connectResolve = null;
      this.connectReject = null;
    }
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeoutId) {
      clearTimeout(this.connectionTimeoutId);
      this.connectionTimeoutId = null;
    }
  }

  disconnect(): void {
    this.clearConnectionTimeout();

    if (this.socket) {
      // Remove listeners to prevent reconnection attempts
      this.socket.onclose = null;
      this.socket.onerror = null;
      this.socket.onmessage = null;
      this.socket.onopen = null;

      if (
        this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING
      ) {
        this.socket.close(1000, 'Client disconnect');
      }

      this.socket = null;
    }

    this.setState(ConnectionState.DISCONNECTED);
    this.connectPromise = null;

    if (this.connectReject) {
      this.connectReject(createConnectionError('closed', { message: 'Disconnected by user' }));
      this.connectResolve = null;
      this.connectReject = null;
    }
  }

  send(data: Uint8Array): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      throw createConnectionError('closed', { message: 'Cannot send: not connected' });
    }
    this.socket.send(data);
  }

  sendString(data: string): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      throw createConnectionError('closed', { message: 'Cannot send: not connected' });
    }
    this.socket.send(data);
  }

  onStateChange(callback: (state: ConnectionState) => void): () => void {
    return this.on('stateChange', callback);
  }

  onMessage(callback: (data: ArrayBuffer) => void): () => void {
    return this.on('message', callback);
  }

  onError(callback: (error: Error) => void): () => void {
    return this.on('error', callback);
  }

  isConnected(): boolean {
    return this._state === ConnectionState.CONNECTED && this.socket?.readyState === WebSocket.OPEN;
  }

  getSocket(): WebSocket | null {
    return this.socket;
  }
}
