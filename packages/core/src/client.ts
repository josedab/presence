import { ConnectionState, MessageType } from '@presence/shared';

import {
  WebSocketManager,
  ReconnectManager,
  HeartbeatManager,
  isPongMessage,
} from './connection';
import { createConnectionError, createRoomError } from './errors';
import { Room, createRoom } from './room';
import {
  encodeConnectMessage,
  encodeJoinRoomMessage,
  encodeLeaveRoomMessage,
} from './sync/encoder';
import { decodeMessage, peekMessageType, type DecodedConnectAck } from './sync/decoder';
import type { PresenceClientOptions, IPresenceClient } from './types/client';
import type { EnterRoomOptions, IRoom } from './types/room';
import { EventEmitter } from './utils/event-emitter';
import { generateClientId, generateConnectionId } from './utils/id';

interface ClientEvents {
  connectionStateChange: [state: ConnectionState];
  error: [error: Error];
  roomJoined: [roomId: string];
  roomLeft: [roomId: string];
  [key: string]: unknown[];
}

const DEFAULT_OPTIONS: Partial<PresenceClientOptions> = {
  autoReconnect: true,
  maxReconnectAttempts: 10,
  reconnectInterval: 1000,
  maxReconnectInterval: 30000,
  heartbeatInterval: 30000,
};

/**
 * Main client for connecting to Presence server
 */
export class PresenceClient extends EventEmitter<ClientEvents> implements IPresenceClient {
  private options: PresenceClientOptions;
  private _clientId: string;
  private connectionId: string;
  private connection: WebSocketManager;
  private reconnect: ReconnectManager;
  private heartbeat: HeartbeatManager;
  private rooms: Map<string, Room<Record<string, unknown>>> = new Map();
  private pendingRooms: Map<
    string,
    { resolve: (room: Room<Record<string, unknown>>) => void; reject: (error: Error) => void }
  > = new Map();
  private isAuthenticated: boolean = false;
  private cleanupFns: Array<() => void> = [];

  constructor(options: PresenceClientOptions) {
    super();

    this.options = { ...DEFAULT_OPTIONS, ...options };
    this._clientId = options.clientId ?? generateClientId();
    this.connectionId = generateConnectionId();

    // Create connection manager
    this.connection = new WebSocketManager({
      url: options.serverUrl,
      autoReconnect: this.options.autoReconnect!,
      maxReconnectAttempts: this.options.maxReconnectAttempts!,
      reconnectInterval: this.options.reconnectInterval!,
      maxReconnectInterval: this.options.maxReconnectInterval!,
      heartbeatInterval: this.options.heartbeatInterval!,
      connectionTimeout: 10000,
    });

    // Create reconnect manager
    this.reconnect = new ReconnectManager(
      {
        initialDelay: this.options.reconnectInterval!,
        maxDelay: this.options.maxReconnectInterval!,
        maxAttempts: this.options.maxReconnectAttempts!,
      },
      () => this.connection.connect(),
      () => this.connection.state
    );

    // Create heartbeat manager
    this.heartbeat = new HeartbeatManager({ interval: this.options.heartbeatInterval! }, (data) => {
      if (this.connection.isConnected()) {
        this.connection.send(data);
      }
    });

    this.setupListeners();
  }

  get clientId(): string {
    return this._clientId;
  }

  get connectionState(): ConnectionState {
    return this.connection.state;
  }

  private setupListeners(): void {
    // Connection state changes
    this.cleanupFns.push(
      this.connection.onStateChange((state) => {
        this.emit('connectionStateChange', state);

        if (state === ConnectionState.CONNECTED) {
          this.authenticate();
        } else if (state === ConnectionState.RECONNECTING && this.options.autoReconnect) {
          this.reconnect.startReconnecting();
        } else if (state === ConnectionState.DISCONNECTED) {
          this.heartbeat.stop();
          this.isAuthenticated = false;
        }
      })
    );

    // Incoming messages
    this.cleanupFns.push(
      this.connection.onMessage((data) => {
        this.handleMessage(new Uint8Array(data));
      })
    );

    // Connection errors
    this.cleanupFns.push(
      this.connection.onError((error) => {
        this.emit('error', error);
      })
    );

    // Reconnect events
    this.cleanupFns.push(
      this.reconnect.on('reconnected', () => {
        // Re-join all rooms
        this.rejoinRooms();
      })
    );

    this.cleanupFns.push(
      this.reconnect.on('failed', (error) => {
        this.emit('error', error);
      })
    );

    // Heartbeat timeout
    this.cleanupFns.push(
      this.heartbeat.on('timeout', () => {
        // Connection is probably dead, trigger reconnect
        this.connection.disconnect();
        if (this.options.autoReconnect) {
          this.reconnect.startReconnecting();
        }
      })
    );
  }

  async connect(): Promise<void> {
    await this.connection.connect();
  }

  disconnect(): void {
    this.reconnect.stopReconnecting();
    this.heartbeat.stop();

    // Leave all rooms
    for (const room of this.rooms.values()) {
      room.destroy();
    }
    this.rooms.clear();

    this.connection.disconnect();
    this.isAuthenticated = false;
  }

  private authenticate(): void {
    const message = encodeConnectMessage(this._clientId, {
      token: this.options.token,
      apiKey: this.options.apiKey,
    });

    this.connection.send(message);
  }

  private handleMessage(data: Uint8Array): void {
    const messageType = peekMessageType(data);

    // Handle pong
    if (isPongMessage(data)) {
      this.heartbeat.receivePong();
      return;
    }

    // Handle connect ack
    if (messageType === MessageType.CONNECT_ACK) {
      this.handleConnectAck(data);
      return;
    }

    // Handle error
    if (messageType === MessageType.ERROR) {
      const message = decodeMessage(data);
      if (message.type === MessageType.ERROR) {
        const error = new Error(message.message);
        this.emit('error', error);

        // If error is for a pending room, reject it
        if (message.roomId) {
          const pending = this.pendingRooms.get(message.roomId);
          if (pending) {
            pending.reject(error);
            this.pendingRooms.delete(message.roomId);
          }
        }
      }
      return;
    }

    // Route room-specific messages
    if (messageType === MessageType.ROOM_STATE) {
      const message = decodeMessage(data);
      if (message.type === MessageType.ROOM_STATE) {
        this.handleRoomJoined(message.roomId, data);
      }
      return;
    }

    // Route to rooms
    this.routeToRoom(data);
  }

  private handleConnectAck(data: Uint8Array): void {
    const message = decodeMessage(data) as DecodedConnectAck;
    this._clientId = message.clientId;
    this.isAuthenticated = true;

    // Start heartbeat
    this.heartbeat.start();

    // If we were reconnecting, rejoin rooms
    if (this.reconnect.isReconnecting()) {
      this.reconnect.stopReconnecting();
      this.rejoinRooms();
    }
  }

  private handleRoomJoined(roomId: string, data: Uint8Array): void {
    const pending = this.pendingRooms.get(roomId);
    if (pending) {
      const room = this.rooms.get(roomId);
      if (room) {
        room.handleMessage(data);
        room.initialize();
        pending.resolve(room);
        this.pendingRooms.delete(roomId);
        this.emit('roomJoined', roomId);
      }
    } else {
      // Room might already exist (reconnection)
      const room = this.rooms.get(roomId);
      if (room) {
        room.handleMessage(data);
      }
    }
  }

  private routeToRoom(data: Uint8Array): void {
    // Try to decode and route to appropriate room
    try {
      const message = decodeMessage(data);
      if ('roomId' in message && typeof message.roomId === 'string') {
        const room = this.rooms.get(message.roomId);
        if (room) {
          room.handleMessage(data);
        }
      }
    } catch {
      // Ignore decode errors for unknown message types
    }
  }

  private async rejoinRooms(): Promise<void> {
    for (const [roomId, room] of this.rooms.entries()) {
      const self = room.getSelf();
      const initialPresence = self?.presence;

      const message = encodeJoinRoomMessage(roomId, initialPresence);
      this.connection.send(message);
    }
  }

  async enter<TPresence extends Record<string, unknown> = Record<string, unknown>>(
    roomId: string,
    options?: EnterRoomOptions<TPresence>
  ): Promise<IRoom<TPresence>> {
    // Check if already in room
    if (this.rooms.has(roomId)) {
      throw createRoomError('already_in', roomId);
    }

    // Check if connection is ready
    if (!this.isAuthenticated) {
      throw createConnectionError('closed', { message: 'Not connected to server' });
    }

    // Create room instance
    const room = createRoom<TPresence>({
      id: roomId,
      userId: this._clientId,
      connectionId: this.connectionId,
      send: (data) => {
        if (this.connection.isConnected()) {
          this.connection.send(data);
        }
      },
      initialPresence: options?.initialPresence,
      onLeave: async () => {
        this.rooms.delete(roomId);
        const message = encodeLeaveRoomMessage(roomId);
        this.connection.send(message);
        this.emit('roomLeft', roomId);
      },
    });

    this.rooms.set(roomId, room as Room<Record<string, unknown>>);

    // Create promise for room join
    const joinPromise = new Promise<Room<Record<string, unknown>>>((resolve, reject) => {
      this.pendingRooms.set(roomId, { resolve, reject });

      // Set timeout
      const timeout = options?.timeout ?? 10000;
      setTimeout(() => {
        if (this.pendingRooms.has(roomId)) {
          this.pendingRooms.delete(roomId);
          this.rooms.delete(roomId);
          room.destroy();
          reject(createConnectionError('timeout', { message: 'Room join timed out' }));
        }
      }, timeout);
    });

    // Send join message
    const message = encodeJoinRoomMessage(roomId, options?.initialPresence);
    this.connection.send(message);

    return joinPromise as Promise<IRoom<TPresence>>;
  }

  async leave(roomId: string): Promise<void> {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw createRoomError('not_in', roomId);
    }

    await room.leave();
  }

  getRoom<TPresence extends Record<string, unknown> = Record<string, unknown>>(
    roomId: string
  ): IRoom<TPresence> | undefined {
    return this.rooms.get(roomId) as IRoom<TPresence> | undefined;
  }

  getRooms(): Map<string, IRoom<Record<string, unknown>>> {
    return new Map(this.rooms);
  }

  onConnectionStateChange(callback: (state: ConnectionState) => void): () => void {
    return this.on('connectionStateChange', callback);
  }

  onError(callback: (error: Error) => void): () => void {
    return this.on('error', callback);
  }

  /**
   * Subscribe to room joined events
   */
  onRoomJoined(callback: (roomId: string) => void): () => void {
    return this.on('roomJoined', callback);
  }

  /**
   * Subscribe to room left events
   */
  onRoomLeft(callback: (roomId: string) => void): () => void {
    return this.on('roomLeft', callback);
  }

  /**
   * Destroy the client and clean up resources
   */
  destroy(): void {
    this.disconnect();

    // Clean up listeners
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];

    this.removeAllListeners();
  }
}

/**
 * Create a new PresenceClient
 */
export function createPresenceClient(options: PresenceClientOptions): PresenceClient {
  return new PresenceClient(options);
}
