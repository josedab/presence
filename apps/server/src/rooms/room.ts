import { MessageType } from '@presence/shared';
import * as Y from 'yjs';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import { Awareness } from 'y-protocols/awareness';

import type { Connection } from './connection';

export interface RoomUser {
  id: string;
  connectionId: string;
  presence: Record<string, unknown>;
}

export class ServerRoom {
  readonly id: string;
  private doc: Y.Doc;
  private awareness: Awareness;
  private connections: Map<string, Connection> = new Map();
  private userPresence: Map<string, Record<string, unknown>> = new Map();

  constructor(id: string) {
    this.id = id;
    this.doc = new Y.Doc();
    this.awareness = new Awareness(this.doc);

    // Set up document update handler
    this.doc.on('update', (update: Uint8Array, origin: unknown) => {
      if (origin !== 'remote') {
        this.broadcastUpdate(update);
      }
    });

    // Set up awareness update handler
    this.awareness.on('update', ({ added, updated, removed }: {
      added: number[];
      updated: number[];
      removed: number[];
    }) => {
      const changedClients = [...added, ...updated, ...removed];
      if (changedClients.length > 0) {
        const update = awarenessProtocol.encodeAwarenessUpdate(this.awareness, changedClients);
        this.broadcastAwareness(update);
      }
    });
  }

  get connectionCount(): number {
    return this.connections.size;
  }

  getDocument(): Y.Doc {
    return this.doc;
  }

  getAwareness(): Awareness {
    return this.awareness;
  }

  addConnection(connection: Connection, initialPresence?: Record<string, unknown>): void {
    this.connections.set(connection.id, connection);

    if (initialPresence) {
      this.userPresence.set(connection.id, initialPresence);
    }

    // Send current state to the new connection
    this.sendStateToConnection(connection);
  }

  removeConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (connection) {
      this.connections.delete(connectionId);
      this.userPresence.delete(connectionId);

      // Remove from awareness
      const clientId = this.getClientIdForConnection(connectionId);
      if (clientId !== undefined) {
        awarenessProtocol.removeAwarenessStates(this.awareness, [clientId], 'disconnect');
      }
    }
  }

  private getClientIdForConnection(connectionId: string): number | undefined {
    // In a real implementation, we'd track this mapping
    // For now, we use a hash of the connection ID
    const hash = connectionId.split('').reduce((a, b) => {
      const h = ((a << 5) - a) + b.charCodeAt(0);
      return h & h;
    }, 0);
    return Math.abs(hash);
  }

  hasConnection(connectionId: string): boolean {
    return this.connections.has(connectionId);
  }

  getConnection(connectionId: string): Connection | undefined {
    return this.connections.get(connectionId);
  }

  getUsers(): RoomUser[] {
    return Array.from(this.connections.entries()).map(([id, conn]) => ({
      id: conn.userId ?? conn.clientId,
      connectionId: id,
      presence: this.userPresence.get(id) ?? {},
    }));
  }

  updatePresence(connectionId: string, presence: Record<string, unknown>): void {
    const existing = this.userPresence.get(connectionId) ?? {};
    this.userPresence.set(connectionId, { ...existing, ...presence });
  }

  private sendStateToConnection(connection: Connection): void {
    // Send room state
    const users = this.getUsers();
    const roomStateMessage = this.encodeRoomState(users);
    connection.send(roomStateMessage);

    // Send document state
    const stateVector = Y.encodeStateVector(this.doc);
    const syncStep1 = this.encodeSyncStep1(stateVector);
    connection.send(syncStep1);

    // Send awareness state
    const awarenessUpdate = awarenessProtocol.encodeAwarenessUpdate(
      this.awareness,
      Array.from(this.awareness.getStates().keys())
    );
    if (awarenessUpdate.length > 0) {
      const awarenessMessage = this.encodeAwarenessUpdate(awarenessUpdate);
      connection.send(awarenessMessage);
    }
  }

  handleSyncStep1(connection: Connection, stateVector: Uint8Array): void {
    // Calculate diff and send sync step 2
    const diff = Y.encodeStateAsUpdate(this.doc, stateVector);
    const syncStep2 = this.encodeSyncStep2(diff);
    connection.send(syncStep2);
  }

  handleSyncStep2(diff: Uint8Array): void {
    Y.applyUpdate(this.doc, diff, 'remote');
  }

  handleSyncUpdate(update: Uint8Array): void {
    Y.applyUpdate(this.doc, update, 'remote');
  }

  handleAwarenessUpdate(update: Uint8Array): void {
    awarenessProtocol.applyAwarenessUpdate(this.awareness, update, 'remote');
  }

  private broadcastUpdate(update: Uint8Array): void {
    const message = this.encodeSyncUpdate(update);
    this.broadcast(message);
  }

  private broadcastAwareness(update: Uint8Array): void {
    const message = this.encodeAwarenessUpdate(update);
    this.broadcast(message);
  }

  broadcast(data: Uint8Array, excludeConnectionId?: string): void {
    for (const [id, connection] of this.connections) {
      if (id !== excludeConnectionId) {
        connection.send(data);
      }
    }
  }

  // Message encoding helpers
  private encodeRoomState(users: RoomUser[]): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.ROOM_STATE);
    encoding.writeVarString(encoder, this.id);
    encoding.writeVarUint(encoder, users.length);

    for (const user of users) {
      encoding.writeVarString(encoder, user.id);
      encoding.writeVarString(encoder, user.connectionId);
      encoding.writeVarString(encoder, JSON.stringify(user.presence));
    }

    return encoding.toUint8Array(encoder);
  }

  private encodeSyncStep1(stateVector: Uint8Array): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.SYNC_STEP_1);
    encoding.writeVarString(encoder, this.id);
    encoding.writeVarUint8Array(encoder, stateVector);
    return encoding.toUint8Array(encoder);
  }

  private encodeSyncStep2(diff: Uint8Array): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.SYNC_STEP_2);
    encoding.writeVarString(encoder, this.id);
    encoding.writeVarUint8Array(encoder, diff);
    return encoding.toUint8Array(encoder);
  }

  private encodeSyncUpdate(update: Uint8Array): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.SYNC_UPDATE);
    encoding.writeVarString(encoder, this.id);
    encoding.writeVarUint8Array(encoder, update);
    return encoding.toUint8Array(encoder);
  }

  private encodeAwarenessUpdate(update: Uint8Array): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeUint8(encoder, MessageType.AWARENESS_UPDATE);
    encoding.writeVarString(encoder, this.id);
    encoding.writeVarUint8Array(encoder, update);
    return encoding.toUint8Array(encoder);
  }

  destroy(): void {
    this.awareness.destroy();
    this.doc.destroy();
    this.connections.clear();
    this.userPresence.clear();
  }
}
