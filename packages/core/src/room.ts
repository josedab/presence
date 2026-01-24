import { RoomState, MessageType } from '@presence/shared';

import { AwarenessManager, createAwarenessManager } from './awareness';
import { CursorManager, createCursorManager } from './cursors';
import { PresenceDocument, createDocument } from './document';
import { PresenceManager, createPresenceManager } from './presence';
import { PresenceProvider, createProvider } from './sync/provider';
import { decodeMessage, peekMessageType } from './sync/decoder';
import type { IRoom } from './types/room';
import type { CursorPosition, Cursor, CursorsManager } from './types/cursor';
import type { User } from './types/presence';
import { EventEmitter } from './utils/event-emitter';

interface RoomEvents<TPresence extends Record<string, unknown> = Record<string, unknown>> {
  status: [state: RoomState];
  self: [user: User<TPresence> | null];
  others: [users: readonly User<TPresence>[]];
  cursors: [cursors: Map<string, Cursor<TPresence>>];
  error: [error: Error];
  synced: [];
  [key: string]: unknown[];
}

export interface RoomOptions<TPresence extends Record<string, unknown>> {
  /**
   * Room ID
   */
  id: string;

  /**
   * User ID
   */
  userId: string;

  /**
   * Connection ID
   */
  connectionId: string;

  /**
   * Function to send messages
   */
  send: (data: Uint8Array) => void;

  /**
   * Initial presence state
   */
  initialPresence?: TPresence;

  /**
   * Leave callback
   */
  onLeave?: () => Promise<void>;
}

/**
 * Represents a room that a user has joined
 */
export class Room<TPresence extends Record<string, unknown> = Record<string, unknown>>
  extends EventEmitter<RoomEvents<TPresence>>
  implements IRoom<TPresence>
{
  private _id: string;
  private _state: RoomState = RoomState.CONNECTING;
  private _document: PresenceDocument;
  private _provider: PresenceProvider;
  private _awareness: AwarenessManager;
  private _presence: PresenceManager<TPresence>;
  private _cursors: CursorManager<TPresence>;
  private onLeaveCallback?: () => Promise<void>;
  private cleanupFns: Array<() => void> = [];

  constructor(options: RoomOptions<TPresence>) {
    super();

    this._id = options.id;
    this.onLeaveCallback = options.onLeave;

    // Create document
    this._document = createDocument({ id: options.id });

    // Create provider for sync
    this._provider = createProvider(this._document, {
      roomId: options.id,
      send: options.send,
    });

    // Create awareness manager
    this._awareness = createAwarenessManager(this._document, {
      roomId: options.id,
      send: options.send,
    });

    // Create presence manager
    this._presence = createPresenceManager<TPresence>(this._awareness, {
      userId: options.userId,
      connectionId: options.connectionId,
      initialPresence: options.initialPresence,
    });

    // Create cursor manager
    this._cursors = createCursorManager<TPresence>(this._awareness, {
      userId: options.userId,
    });

    this.setupEventForwarding();
  }

  private setupEventForwarding(): void {
    // Forward provider synced event
    this.cleanupFns.push(
      this._provider.on('synced', () => {
        this.setState(RoomState.CONNECTED);
        this.emit('synced');
      })
    );

    // Forward presence events
    this.cleanupFns.push(
      this._presence.on('self', (user) => {
        this.emit('self', user);
      })
    );

    this.cleanupFns.push(
      this._presence.on('others', (users) => {
        this.emit('others', users);
      })
    );

    // Forward cursor events
    this.cleanupFns.push(
      this._cursors.on('update', (cursors) => {
        this.emit('cursors', cursors);
      })
    );
  }

  get id(): string {
    return this._id;
  }

  get state(): RoomState {
    return this._state;
  }

  get document(): PresenceDocument {
    return this._document;
  }

  get cursors(): CursorsManager<TPresence> {
    return this._cursors;
  }

  private setState(state: RoomState): void {
    if (this._state !== state) {
      this._state = state;
      this.emit('status', state);
    }
  }

  /**
   * Initialize the room (start sync)
   */
  initialize(): void {
    this._provider.startSync();
    this._awareness.queryAwareness();
    this._cursors.startInterpolation();
  }

  /**
   * Handle incoming message
   */
  handleMessage(data: Uint8Array): void {
    const messageType = peekMessageType(data);

    // Route to appropriate handler
    switch (messageType) {
      case MessageType.SYNC_STEP_1:
      case MessageType.SYNC_STEP_2:
      case MessageType.SYNC_UPDATE:
        this._provider.handleMessage(data);
        break;

      case MessageType.AWARENESS_UPDATE:
      case MessageType.AWARENESS_QUERY:
        this._awareness.handleMessage(data);
        break;

      case MessageType.ROOM_STATE:
        this.handleRoomState(data);
        break;

      case MessageType.ERROR:
        this.handleError(data);
        break;
    }
  }

  private handleRoomState(data: Uint8Array): void {
    const message = decodeMessage(data);
    if (message.type !== MessageType.ROOM_STATE) return;

    // Room state received means we're connected
    this.setState(RoomState.CONNECTED);
  }

  private handleError(data: Uint8Array): void {
    const message = decodeMessage(data);
    if (message.type !== MessageType.ERROR) return;

    const error = new Error(message.message);
    this.emit('error', error);
  }

  getSelf(): User<TPresence> | null {
    return this._presence.getSelf();
  }

  getOthers(): readonly User<TPresence>[] {
    return this._presence.getOthers();
  }

  getUsers(): readonly User<TPresence>[] {
    const self = this.getSelf();
    const others = this.getOthers();
    return self ? [self, ...others] : [...others];
  }

  updatePresence(presence: Partial<TPresence>): void {
    this._presence.updatePresence(presence);
  }

  updateCursor(cursor: CursorPosition | null): void {
    this._cursors.updateCursor(cursor);
  }

  subscribe(type: 'status', callback: (state: RoomState) => void): () => void;
  subscribe(type: 'self', callback: (self: User<TPresence> | null) => void): () => void;
  subscribe(type: 'others', callback: (others: readonly User<TPresence>[]) => void): () => void;
  subscribe(
    type: 'cursors',
    callback: (cursors: Map<string, Cursor<TPresence>>) => void
  ): () => void;
  subscribe(type: 'error', callback: (error: Error) => void): () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subscribe(type: string, callback: (...args: any[]) => void): () => void {
    return this.on(type as keyof RoomEvents<TPresence>, callback);
  }

  async leave(): Promise<void> {
    this.setState(RoomState.DISCONNECTING);

    if (this.onLeaveCallback) {
      await this.onLeaveCallback();
    }

    this.destroy();
    this.setState(RoomState.DISCONNECTED);
  }

  /**
   * Get the awareness manager (for advanced use)
   */
  getAwareness(): AwarenessManager {
    return this._awareness;
  }

  /**
   * Get the provider (for advanced use)
   */
  getProvider(): PresenceProvider {
    return this._provider;
  }

  /**
   * Check if room is synced
   */
  isSynced(): boolean {
    return this._provider.synced;
  }

  /**
   * Force resync
   */
  resync(): void {
    this._provider.resync();
  }

  /**
   * Destroy the room and clean up resources
   */
  destroy(): void {
    // Stop interpolation
    this._cursors.stopInterpolation();

    // Clean up event forwarding
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];

    // Destroy components
    this._cursors.destroy();
    this._presence.destroy();
    this._awareness.destroy();
    this._provider.destroy();
    this._document.destroy();

    // Remove all listeners
    this.removeAllListeners();
  }
}

/**
 * Create a room
 */
export function createRoom<TPresence extends Record<string, unknown>>(
  options: RoomOptions<TPresence>
): Room<TPresence> {
  return new Room(options);
}
