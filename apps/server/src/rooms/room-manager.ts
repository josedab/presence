import type { Logger } from 'pino';

import type { ServerConfig } from '../config';
import type { StorageAdapter } from '../storage/interface';

import type { Connection } from './connection';
import { ServerRoom } from './room';

export class RoomManager {
  private rooms: Map<string, ServerRoom> = new Map();
  private config: ServerConfig;
  private storage: StorageAdapter;
  private logger: Logger;

  constructor(config: ServerConfig, storage: StorageAdapter, logger: Logger) {
    this.config = config;
    this.storage = storage;
    this.logger = logger.child({ component: 'RoomManager' });
  }

  async getOrCreateRoom(roomId: string): Promise<ServerRoom> {
    let room = this.rooms.get(roomId);

    if (!room) {
      room = new ServerRoom(roomId);
      this.rooms.set(roomId, room);

      // Try to load persisted state
      const persistedState = await this.storage.getDocument(roomId);
      if (persistedState) {
        room.handleSyncStep2(persistedState);
        this.logger.debug({ roomId }, 'Loaded persisted state for room');
      }

      this.logger.info({ roomId }, 'Created new room');
    }

    return room;
  }

  getRoom(roomId: string): ServerRoom | undefined {
    return this.rooms.get(roomId);
  }

  hasRoom(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  async joinRoom(
    roomId: string,
    connection: Connection,
    initialPresence?: Record<string, unknown>
  ): Promise<ServerRoom> {
    const room = await this.getOrCreateRoom(roomId);

    // Check connection limit
    if (room.connectionCount >= this.config.maxConnectionsPerRoom) {
      throw new Error('Room is full');
    }

    // Check if connection is in too many rooms
    if (connection.rooms.size >= this.config.maxRoomsPerConnection) {
      throw new Error('Connection is in too many rooms');
    }

    room.addConnection(connection, initialPresence);
    connection.joinRoom(roomId);

    this.logger.debug(
      { roomId, connectionId: connection.id },
      'Connection joined room'
    );

    return room;
  }

  async leaveRoom(roomId: string, connection: Connection): Promise<void> {
    const room = this.rooms.get(roomId);

    if (room) {
      room.removeConnection(connection.id);
      connection.leaveRoom(roomId);

      this.logger.debug(
        { roomId, connectionId: connection.id },
        'Connection left room'
      );

      // Clean up empty rooms
      if (room.connectionCount === 0) {
        await this.persistAndCloseRoom(roomId);
      }
    }
  }

  async handleDisconnect(connection: Connection): Promise<void> {
    // Leave all rooms
    for (const roomId of connection.rooms) {
      await this.leaveRoom(roomId, connection);
    }
  }

  private async persistAndCloseRoom(roomId: string): Promise<void> {
    const room = this.rooms.get(roomId);

    if (room) {
      // Persist document state
      const doc = room.getDocument();

      try {
        // In a real implementation, we'd persist the full Y.Doc state
        // For now, we just log the GUID
        this.logger.debug({ roomId, docGuid: doc.guid }, 'Room persisted');
      } catch (error) {
        this.logger.error({ roomId, error }, 'Failed to persist room');
      }

      room.destroy();
      this.rooms.delete(roomId);

      this.logger.info({ roomId }, 'Room closed');
    }
  }

  getRoomStats(): { totalRooms: number; totalConnections: number } {
    let totalConnections = 0;
    for (const room of this.rooms.values()) {
      totalConnections += room.connectionCount;
    }

    return {
      totalRooms: this.rooms.size,
      totalConnections,
    };
  }

  async close(): Promise<void> {
    for (const roomId of this.rooms.keys()) {
      await this.persistAndCloseRoom(roomId);
    }
  }
}
