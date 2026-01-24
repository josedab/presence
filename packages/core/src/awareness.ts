import { MessageType, DEFAULT_AWARENESS_TIMEOUT } from '@presence/shared';
import { Awareness } from 'y-protocols/awareness';
import * as awarenessProtocol from 'y-protocols/awareness';

import type { PresenceDocument } from './document';
import { encodeAwarenessUpdate, encodeAwarenessQuery } from './sync/encoder';
import { decodeMessage, peekMessageType, type DecodedAwarenessMessage } from './sync/decoder';
import { EventEmitter } from './utils/event-emitter';

/**
 * Awareness state for a user
 */
export interface AwarenessState {
  user?: {
    id: string;
    name?: string;
    color?: string;
    [key: string]: unknown;
  };
  cursor?: {
    x: number;
    y: number;
    elementId?: string;
  } | null;
  presence?: Record<string, unknown>;
}

interface AwarenessEvents {
  change: [changes: AwarenessChange];
  update: [update: Uint8Array];
  [key: string]: unknown[];
}

export interface AwarenessChange {
  added: number[];
  updated: number[];
  removed: number[];
}

export interface AwarenessManagerOptions {
  /**
   * Room ID for this awareness instance
   */
  roomId: string;

  /**
   * Function to send messages
   */
  send: (data: Uint8Array) => void;

  /**
   * Timeout for awareness cleanup (default: 30000ms)
   */
  timeout?: number;
}

/**
 * Wrapper around Yjs Awareness for Presence
 */
export class AwarenessManager extends EventEmitter<AwarenessEvents> {
  private awareness: Awareness;
  private roomId: string;
  private send: (data: Uint8Array) => void;
  private timeout: number;
  private changeHandler: ((changes: AwarenessChange, origin: unknown) => void) | null = null;

  constructor(doc: PresenceDocument, options: AwarenessManagerOptions) {
    super();

    this.awareness = new Awareness(doc.ydoc);
    this.roomId = options.roomId;
    this.send = options.send;
    this.timeout = options.timeout ?? DEFAULT_AWARENESS_TIMEOUT;

    this.setupListeners();
  }

  private setupListeners(): void {
    this.changeHandler = (changes: AwarenessChange, origin: unknown) => {
      // Emit change event
      this.emit('change', changes);

      // Broadcast if this is a local change
      if (origin === 'local' || origin === this) {
        const update = awarenessProtocol.encodeAwarenessUpdate(
          this.awareness,
          [...changes.added, ...changes.updated]
        );
        this.broadcastUpdate(update);
      }
    };

    this.awareness.on('change', this.changeHandler);
  }

  /**
   * Get the client ID of this awareness instance
   */
  get clientId(): number {
    return this.awareness.clientID;
  }

  /**
   * Get the underlying Awareness instance
   */
  get raw(): Awareness {
    return this.awareness;
  }

  /**
   * Get the local state
   */
  getLocalState(): AwarenessState | null {
    return this.awareness.getLocalState() as AwarenessState | null;
  }

  /**
   * Set the local state
   */
  setLocalState(state: AwarenessState): void {
    this.awareness.setLocalState(state);
  }

  /**
   * Update the local state (merge with existing)
   */
  updateLocalState(update: Partial<AwarenessState>): void {
    const current = this.getLocalState() || {};
    this.setLocalState({ ...current, ...update });
  }

  /**
   * Set a specific field in the local state
   */
  setLocalStateField<K extends keyof AwarenessState>(
    field: K,
    value: AwarenessState[K]
  ): void {
    this.awareness.setLocalStateField(field, value);
  }

  /**
   * Get states for all clients
   */
  getStates(): Map<number, AwarenessState> {
    return this.awareness.getStates() as Map<number, AwarenessState>;
  }

  /**
   * Get state for a specific client
   */
  getState(clientId: number): AwarenessState | undefined {
    return this.awareness.getStates().get(clientId) as AwarenessState | undefined;
  }

  /**
   * Handle incoming awareness message
   */
  handleMessage(data: Uint8Array): void {
    const messageType = peekMessageType(data);

    if (
      messageType !== MessageType.AWARENESS_UPDATE &&
      messageType !== MessageType.AWARENESS_QUERY
    ) {
      return;
    }

    const message = decodeMessage(data) as DecodedAwarenessMessage;

    if (message.roomId !== this.roomId) {
      return;
    }

    switch (message.type) {
      case MessageType.AWARENESS_UPDATE:
        if (message.data) {
          this.applyUpdate(message.data);
        }
        break;

      case MessageType.AWARENESS_QUERY:
        // Someone is requesting awareness state, send ours
        this.broadcastFullState();
        break;
    }
  }

  /**
   * Apply an awareness update
   */
  applyUpdate(update: Uint8Array): void {
    awarenessProtocol.applyAwarenessUpdate(this.awareness, update, 'remote');
  }

  /**
   * Broadcast an awareness update
   */
  private broadcastUpdate(update: Uint8Array): void {
    const message = encodeAwarenessUpdate(this.roomId, update);
    this.send(message);
    this.emit('update', update);
  }

  /**
   * Broadcast full awareness state
   */
  broadcastFullState(): void {
    const states = this.awareness.getStates();
    if (states.size > 0) {
      const update = awarenessProtocol.encodeAwarenessUpdate(
        this.awareness,
        Array.from(states.keys())
      );
      this.broadcastUpdate(update);
    }
  }

  /**
   * Request awareness state from other clients
   */
  queryAwareness(): void {
    const message = encodeAwarenessQuery(this.roomId);
    this.send(message);
  }

  /**
   * Remove a client from awareness
   */
  removeClient(clientId: number): void {
    awarenessProtocol.removeAwarenessStates(this.awareness, [clientId], 'local');
  }

  /**
   * Clean up stale awareness states
   */
  cleanup(): void {
    const now = Date.now();
    const states = this.awareness.getStates();
    const meta = this.awareness.meta;
    const staleClients: number[] = [];

    states.forEach((_state, clientId) => {
      const clientMeta = meta.get(clientId);
      if (clientMeta && now - clientMeta.lastUpdated > this.timeout) {
        staleClients.push(clientId);
      }
    });

    if (staleClients.length > 0) {
      awarenessProtocol.removeAwarenessStates(this.awareness, staleClients, 'timeout');
    }
  }

  /**
   * Subscribe to awareness changes
   */
  subscribe(callback: (states: Map<number, AwarenessState>) => void): () => void {
    const handler = () => {
      callback(this.getStates());
    };

    return this.on('change', handler);
  }

  /**
   * Destroy the awareness manager
   */
  destroy(): void {
    if (this.changeHandler) {
      this.awareness.off('change', this.changeHandler);
      this.changeHandler = null;
    }

    // Clear local state before destroying
    this.awareness.setLocalState(null);
    this.awareness.destroy();
    this.removeAllListeners();
  }
}

/**
 * Create an awareness manager
 */
export function createAwarenessManager(
  doc: PresenceDocument,
  options: AwarenessManagerOptions
): AwarenessManager {
  return new AwarenessManager(doc, options);
}
