import { MessageType, ErrorCode, PROTOCOL_VERSION } from '@presence/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyWebsocket from '@fastify/websocket';
import * as decoding from 'lib0/decoding';
import * as encoding from 'lib0/encoding';
import pino, { type Logger } from 'pino';

import { type ServerConfig, loadConfig } from './config';
import { Connection } from './rooms/connection';
import { RoomManager } from './rooms/room-manager';
import { createMemoryStorage } from './storage/memory';
import type { StorageAdapter } from './storage/interface';
import { getAnalyticsCollector, registerAnalyticsRoutes } from './analytics';
import { registerMetricsRoutes } from './metrics';
import { getRateLimiter } from './rate-limit';

export interface PresenceServerOptions {
  config?: Partial<ServerConfig>;
  storage?: StorageAdapter;
  logger?: Logger;
}

export class PresenceServer {
  private fastify: FastifyInstance;
  private config: ServerConfig;
  private storage: StorageAdapter;
  private roomManager: RoomManager;
  private connections: Map<string, Connection> = new Map();
  private logger: Logger;
  private rateLimiter: ReturnType<typeof getRateLimiter>;

  constructor(options: PresenceServerOptions = {}) {
    this.config = { ...loadConfig(), ...options.config };
    this.logger = options.logger ?? pino({ level: this.config.logLevel });
    this.storage = options.storage ?? createMemoryStorage();
    this.roomManager = new RoomManager(this.config, this.storage, this.logger);
    this.rateLimiter = getRateLimiter(this.config.rateLimit);

    this.fastify = Fastify({
      logger: this.logger,
    });

    this.setupPlugins();
    this.setupRoutes();
  }

  private async setupPlugins(): Promise<void> {
    await this.fastify.register(fastifyCors, {
      origin: this.config.corsOrigin,
    });

    await this.fastify.register(fastifyWebsocket);
  }

  private setupRoutes(): void {
    // Health check
    this.fastify.get('/health', async () => {
      const stats = this.roomManager.getRoomStats();
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        ...stats,
      };
    });

    // Register analytics and metrics routes
    registerAnalyticsRoutes(this.fastify);
    registerMetricsRoutes(this.fastify);

    // WebSocket endpoint
    const analytics = getAnalyticsCollector();

    this.fastify.get('/ws', { websocket: true }, (socket, request) => {
      // Extract client IP from request
      const ip = request.ip ||
        (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        request.socket?.remoteAddress ||
        'unknown';

      // Check connection rate limit
      const connectionCheck = this.rateLimiter.checkConnection(ip);
      if (!connectionCheck.allowed) {
        this.logger.warn({ ip }, 'Connection rate limit exceeded');
        analytics.recordEvent('rate_limit.connection', { metadata: { ip } });
        socket.close(4029, 'Too many connections');
        return;
      }

      const connection = new Connection(socket, ip);
      this.connections.set(connection.id, connection);
      this.rateLimiter.registerConnection(connection.id, ip);

      this.logger.debug({ connectionId: connection.id, ip }, 'New WebSocket connection');
      analytics.recordEvent('connection.open', { connectionId: connection.id });

      socket.on('message', async (data: Buffer) => {
        const startTime = Date.now();

        // Check message rate limit
        const messageCheck = this.rateLimiter.checkMessage(connection.id, connection.ip);
        if (!messageCheck.allowed) {
          this.logger.warn(
            { connectionId: connection.id, blocked: messageCheck.blocked },
            'Message rate limit exceeded'
          );
          analytics.recordEvent('rate_limit.message', { connectionId: connection.id });

          if (messageCheck.blocked) {
            this.sendError(connection, ErrorCode.RATE_LIMITED, 'Rate limit exceeded - temporarily blocked');
            connection.close(4029, 'Rate limited');
            return;
          }

          this.sendError(connection, ErrorCode.RATE_LIMITED, 'Rate limit exceeded', undefined, messageCheck.retryAfter);
          return;
        }

        try {
          analytics.recordEvent('message.received', { connectionId: connection.id });
          await this.handleMessage(connection, new Uint8Array(data));
          analytics.recordLatency(Date.now() - startTime);
        } catch (error) {
          this.logger.error({ error, connectionId: connection.id }, 'Error handling message');
          analytics.recordEvent('error', { connectionId: connection.id, metadata: { error: String(error) } });
          this.sendError(connection, ErrorCode.INTERNAL_ERROR, 'Internal server error');
        }
      });

      socket.on('close', async () => {
        this.logger.debug({ connectionId: connection.id }, 'WebSocket connection closed');
        analytics.recordEvent('connection.close', { connectionId: connection.id });
        this.rateLimiter.removeConnection(connection.id);
        await this.handleDisconnect(connection);
      });

      socket.on('error', (error) => {
        this.logger.error({ error, connectionId: connection.id }, 'WebSocket error');
        analytics.recordEvent('error', { connectionId: connection.id, metadata: { error: String(error) } });
      });
    });
  }

  private async handleMessage(connection: Connection, data: Uint8Array): Promise<void> {
    if (data.length === 0) return;

    connection.updateActivity();

    const decoder = decoding.createDecoder(data);
    const messageType = decoding.readUint8(decoder) as MessageType;

    switch (messageType) {
      case MessageType.CONNECT:
        await this.handleConnect(connection, decoder);
        break;

      case MessageType.PING:
        this.handlePing(connection);
        break;

      case MessageType.JOIN_ROOM:
        await this.handleJoinRoom(connection, decoder);
        break;

      case MessageType.LEAVE_ROOM:
        await this.handleLeaveRoom(connection, decoder);
        break;

      case MessageType.SYNC_STEP_1:
      case MessageType.SYNC_STEP_2:
      case MessageType.SYNC_UPDATE:
        this.handleSync(connection, messageType, decoder);
        break;

      case MessageType.AWARENESS_UPDATE:
      case MessageType.AWARENESS_QUERY:
        this.handleAwareness(connection, messageType, decoder);
        break;

      case MessageType.PRESENCE_UPDATE:
        this.handlePresenceUpdate(connection, decoder);
        break;

      case MessageType.CURSOR_UPDATE:
        this.handleCursorUpdate(connection, decoder);
        break;

      default:
        this.logger.warn({ messageType }, 'Unknown message type');
    }
  }

  private async handleConnect(connection: Connection, decoder: decoding.Decoder): Promise<void> {
    const protocolVersion = decoding.readUint8(decoder);
    const clientId = decoding.readVarString(decoder);
    const authType = decoding.readUint8(decoder);

    if (protocolVersion !== PROTOCOL_VERSION) {
      this.sendError(connection, ErrorCode.INVALID_MESSAGE, 'Protocol version mismatch');
      return;
    }

    // Handle authentication
    let isAuthenticated = false;

    if (authType === 1) {
      // JWT token
      const token = decoding.readVarString(decoder);
      isAuthenticated = await this.validateToken(token, connection);
    } else if (authType === 2) {
      // API key
      const apiKey = decoding.readVarString(decoder);
      isAuthenticated = this.validateApiKey(apiKey);
    } else {
      // No auth required if no secrets configured
      isAuthenticated = !this.config.jwtSecret && this.config.apiKeys.length === 0;
    }

    if (!isAuthenticated && (this.config.jwtSecret || this.config.apiKeys.length > 0)) {
      this.sendError(connection, ErrorCode.UNAUTHORIZED, 'Authentication required');
      connection.close(4001, 'Unauthorized');
      return;
    }

    connection.clientId = clientId;
    connection.isAuthenticated = true;

    // Send connect ack
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.CONNECT_ACK);
    encoding.writeVarString(encoder, connection.clientId);
    encoding.writeFloat64(encoder, Date.now());
    connection.send(encoding.toUint8Array(encoder));

    this.logger.debug({ connectionId: connection.id, clientId }, 'Client connected');
  }

  private async validateToken(token: string, connection: Connection): Promise<boolean> {
    if (!this.config.jwtSecret) return false;

    try {
      // Simple JWT validation (in production, use jose library properly)
      const parts = token.split('.');
      const payloadPart = parts[1];
      if (parts.length !== 3 || payloadPart === undefined) return false;

      const payload = JSON.parse(Buffer.from(payloadPart, 'base64').toString());
      connection.userId = payload.sub;

      return true;
    } catch {
      return false;
    }
  }

  private validateApiKey(apiKey: string): boolean {
    return this.config.apiKeys.includes(apiKey);
  }

  private handlePing(connection: Connection): void {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.PONG);
    connection.send(encoding.toUint8Array(encoder));
  }

  private async handleJoinRoom(connection: Connection, decoder: decoding.Decoder): Promise<void> {
    const analytics = getAnalyticsCollector();

    if (!connection.isAuthenticated) {
      this.sendError(connection, ErrorCode.UNAUTHORIZED, 'Not authenticated');
      return;
    }

    const roomId = decoding.readVarString(decoder);

    // Check room join rate limit
    const roomCheck = this.rateLimiter.checkRoomJoin(connection.id, connection.rooms.size);
    if (!roomCheck.allowed) {
      this.logger.warn({ connectionId: connection.id }, 'Room join rate limit exceeded');
      analytics.recordEvent('rate_limit.room_join', { connectionId: connection.id, roomId });
      this.sendError(connection, ErrorCode.RATE_LIMITED, 'Maximum rooms per connection exceeded', roomId);
      return;
    }

    const hasPresence = decoding.readUint8(decoder) === 1;
    let initialPresence: Record<string, unknown> | undefined;

    if (hasPresence) {
      const presenceJson = decoding.readVarString(decoder);
      try {
        initialPresence = JSON.parse(presenceJson);
      } catch {
        this.sendError(connection, ErrorCode.INVALID_MESSAGE, 'Invalid presence data', roomId);
        return;
      }
    }

    try {
      const isNewRoom = !this.roomManager.hasRoom(roomId);
      await this.roomManager.joinRoom(roomId, connection, initialPresence);

      if (isNewRoom) {
        analytics.recordEvent('room.create', { roomId, connectionId: connection.id });
      }
      analytics.recordEvent('room.join', {
        roomId,
        connectionId: connection.id,
        userId: connection.userId,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to join room';
      this.sendError(connection, ErrorCode.ROOM_FULL, message, roomId);
    }
  }

  private async handleLeaveRoom(connection: Connection, decoder: decoding.Decoder): Promise<void> {
    const analytics = getAnalyticsCollector();
    const roomId = decoding.readVarString(decoder);

    analytics.recordEvent('room.leave', {
      roomId,
      connectionId: connection.id,
      userId: connection.userId,
    });

    await this.roomManager.leaveRoom(roomId, connection);
  }

  private handleSync(
    connection: Connection,
    messageType: MessageType,
    decoder: decoding.Decoder
  ): void {
    const roomId = decoding.readVarString(decoder);
    const data = decoding.readVarUint8Array(decoder);

    const room = this.roomManager.getRoom(roomId);
    if (!room || !room.hasConnection(connection.id)) {
      this.sendError(connection, ErrorCode.NOT_IN_ROOM, 'Not in room', roomId);
      return;
    }

    switch (messageType) {
      case MessageType.SYNC_STEP_1:
        room.handleSyncStep1(connection, data);
        break;

      case MessageType.SYNC_STEP_2:
        room.handleSyncStep2(data);
        break;

      case MessageType.SYNC_UPDATE:
        room.handleSyncUpdate(data);
        // Broadcast to other clients
        room.broadcast(this.encodeSyncUpdate(roomId, data), connection.id);
        break;
    }
  }

  private handleAwareness(
    connection: Connection,
    messageType: MessageType,
    decoder: decoding.Decoder
  ): void {
    const roomId = decoding.readVarString(decoder);

    const room = this.roomManager.getRoom(roomId);
    if (!room || !room.hasConnection(connection.id)) {
      return;
    }

    if (messageType === MessageType.AWARENESS_UPDATE) {
      const data = decoding.readVarUint8Array(decoder);
      room.handleAwarenessUpdate(data);
      // Broadcast to other clients
      room.broadcast(this.encodeAwarenessUpdate(roomId, data), connection.id);
    }
  }

  private handlePresenceUpdate(connection: Connection, decoder: decoding.Decoder): void {
    const roomId = decoding.readVarString(decoder);
    const presenceJson = decoding.readVarString(decoder);

    const room = this.roomManager.getRoom(roomId);
    if (!room || !room.hasConnection(connection.id)) {
      return;
    }

    try {
      const presence = JSON.parse(presenceJson);
      room.updatePresence(connection.id, presence);

      // Broadcast presence update
      const encoder = encoding.createEncoder();
      encoding.writeUint8(encoder, MessageType.PRESENCE_UPDATE);
      encoding.writeVarString(encoder, roomId);
      encoding.writeVarString(encoder, connection.userId ?? connection.clientId);
      encoding.writeVarString(encoder, presenceJson);
      room.broadcast(encoding.toUint8Array(encoder), connection.id);
    } catch {
      // Ignore invalid presence
    }
  }

  private handleCursorUpdate(connection: Connection, decoder: decoding.Decoder): void {
    const roomId = decoding.readVarString(decoder);
    const hasCursor = decoding.readUint8(decoder) === 1;

    const room = this.roomManager.getRoom(roomId);
    if (!room || !room.hasConnection(connection.id)) {
      return;
    }

    // Broadcast cursor update
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.CURSOR_UPDATE);
    encoding.writeVarString(encoder, roomId);
    encoding.writeVarString(encoder, connection.userId ?? connection.clientId);
    encoding.writeUint8(encoder, hasCursor ? 1 : 0);

    if (hasCursor) {
      const x = decoding.readFloat64(decoder);
      const y = decoding.readFloat64(decoder);
      const hasElementId = decoding.readUint8(decoder) === 1;

      encoding.writeFloat64(encoder, x);
      encoding.writeFloat64(encoder, y);
      encoding.writeUint8(encoder, hasElementId ? 1 : 0);

      if (hasElementId) {
        const elementId = decoding.readVarString(decoder);
        encoding.writeVarString(encoder, elementId);
      }
    }

    room.broadcast(encoding.toUint8Array(encoder), connection.id);
  }

  private async handleDisconnect(connection: Connection): Promise<void> {
    await this.roomManager.handleDisconnect(connection);
    this.connections.delete(connection.id);
  }

  private sendError(
    connection: Connection,
    code: ErrorCode,
    message: string,
    roomId?: string,
    retryAfter?: number
  ): void {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.ERROR);
    encoding.writeVarString(encoder, code);
    encoding.writeVarString(encoder, message);
    encoding.writeUint8(encoder, roomId ? 1 : 0);
    if (roomId) {
      encoding.writeVarString(encoder, roomId);
    }
    encoding.writeUint8(encoder, retryAfter !== undefined ? 1 : 0);
    if (retryAfter !== undefined) {
      encoding.writeFloat64(encoder, retryAfter);
    }
    connection.send(encoding.toUint8Array(encoder));
  }

  private encodeSyncUpdate(roomId: string, update: Uint8Array): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.SYNC_UPDATE);
    encoding.writeVarString(encoder, roomId);
    encoding.writeVarUint8Array(encoder, update);
    return encoding.toUint8Array(encoder);
  }

  private encodeAwarenessUpdate(roomId: string, update: Uint8Array): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.AWARENESS_UPDATE);
    encoding.writeVarString(encoder, roomId);
    encoding.writeVarUint8Array(encoder, update);
    return encoding.toUint8Array(encoder);
  }

  async start(): Promise<void> {
    await this.fastify.listen({
      port: this.config.port,
      host: this.config.host,
    });

    this.logger.info(
      { port: this.config.port, host: this.config.host },
      'Presence server started'
    );
  }

  async stop(): Promise<void> {
    await this.roomManager.close();
    await this.storage.close();
    this.rateLimiter.destroy();
    await this.fastify.close();
    this.logger.info('Presence server stopped');
  }

  getStats() {
    return {
      connections: this.connections.size,
      ...this.roomManager.getRoomStats(),
      rateLimit: this.rateLimiter.getStats(),
    };
  }
}

export function createServer(options?: PresenceServerOptions): PresenceServer {
  return new PresenceServer(options);
}
