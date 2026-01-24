import type { WebSocket } from 'ws';
import { nanoid } from 'nanoid';

export interface ConnectionInfo {
  id: string;
  clientId: string;
  userId?: string;
  ip: string;
  socket: WebSocket;
  rooms: Set<string>;
  isAuthenticated: boolean;
  lastActivityAt: number;
  createdAt: number;
}

export class Connection {
  readonly id: string;
  clientId: string;
  userId?: string;
  readonly ip: string;
  private socket: WebSocket;
  readonly rooms: Set<string> = new Set();
  isAuthenticated: boolean = false;
  lastActivityAt: number;
  readonly createdAt: number;

  constructor(socket: WebSocket, ip: string, clientId?: string) {
    this.id = nanoid();
    this.clientId = clientId ?? nanoid();
    this.ip = ip;
    this.socket = socket;
    this.createdAt = Date.now();
    this.lastActivityAt = Date.now();
  }

  send(data: Uint8Array): void {
    if (this.socket.readyState === 1) { // WebSocket.OPEN
      this.socket.send(data);
    }
  }

  close(code?: number, reason?: string): void {
    if (this.socket.readyState === 1) {
      this.socket.close(code, reason);
    }
  }

  updateActivity(): void {
    this.lastActivityAt = Date.now();
  }

  joinRoom(roomId: string): void {
    this.rooms.add(roomId);
  }

  leaveRoom(roomId: string): void {
    this.rooms.delete(roomId);
  }

  isInRoom(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  toInfo(): ConnectionInfo {
    return {
      id: this.id,
      clientId: this.clientId,
      userId: this.userId,
      ip: this.ip,
      socket: this.socket,
      rooms: this.rooms,
      isAuthenticated: this.isAuthenticated,
      lastActivityAt: this.lastActivityAt,
      createdAt: this.createdAt,
    };
  }
}
