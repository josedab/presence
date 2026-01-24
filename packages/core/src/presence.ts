import { DEFAULT_PRESENCE_THROTTLE } from '@presence/shared';

import type { AwarenessManager, AwarenessState, AwarenessChange } from './awareness';
import type { User, IPresenceManager, PresenceOptions } from './types/presence';
import { EventEmitter } from './utils/event-emitter';
import { throttle, type ThrottledFunction } from './utils/throttle';

interface PresenceEvents<TPresence extends Record<string, unknown> = Record<string, unknown>> {
  self: [user: User<TPresence> | null];
  others: [users: readonly User<TPresence>[]];
  userJoined: [user: User<TPresence>];
  userLeft: [user: User<TPresence>];
  [key: string]: unknown[];
}

export interface PresenceManagerOptions<TPresence extends Record<string, unknown>> {
  /**
   * User ID for this client
   */
  userId: string;

  /**
   * Connection ID for this client
   */
  connectionId: string;

  /**
   * Initial presence state
   */
  initialPresence?: TPresence;

  /**
   * Throttle interval for presence updates (default: 100ms)
   */
  throttle?: number;
}

/**
 * Manages presence state for a room
 */
export class PresenceManager<TPresence extends Record<string, unknown> = Record<string, unknown>>
  extends EventEmitter<PresenceEvents<TPresence>>
  implements IPresenceManager<TPresence>
{
  private awareness: AwarenessManager;
  private userId: string;
  private connectionId: string;
  private throttleInterval: number;
  private throttledUpdate: ThrottledFunction<(presence: Partial<TPresence>) => void> | null = null;
  private userCache: Map<number, User<TPresence>> = new Map();
  private cleanupHandler: (() => void) | null = null;

  constructor(awareness: AwarenessManager, options: PresenceManagerOptions<TPresence>) {
    super();

    this.awareness = awareness;
    this.userId = options.userId;
    this.connectionId = options.connectionId;
    this.throttleInterval = options.throttle ?? DEFAULT_PRESENCE_THROTTLE;

    // Set initial presence
    if (options.initialPresence) {
      this.awareness.setLocalStateField('presence', options.initialPresence);
    }

    // Set user info
    this.awareness.setLocalStateField('user', {
      id: this.userId,
    });

    this.setupListeners();
    this.setupThrottledUpdate();
  }

  private setupListeners(): void {
    this.cleanupHandler = this.awareness.on('change', (changes: AwarenessChange) => {
      this.handleAwarenessChange(changes);
    });
  }

  private setupThrottledUpdate(): void {
    this.throttledUpdate = throttle(
      (presence: Partial<TPresence>) => {
        const current = (this.awareness.getLocalState()?.presence || {}) as TPresence;
        this.awareness.setLocalStateField('presence', { ...current, ...presence });
      },
      this.throttleInterval,
      { leading: true, trailing: true }
    );
  }

  private handleAwarenessChange(changes: AwarenessChange): void {
    const states = this.awareness.getStates();

    // Process added users
    for (const clientId of changes.added) {
      const user = this.stateToUser(clientId, states.get(clientId));
      if (user && !user.isSelf) {
        this.userCache.set(clientId, user);
        this.emit('userJoined', user);
      }
    }

    // Process updated users
    for (const clientId of changes.updated) {
      const user = this.stateToUser(clientId, states.get(clientId));
      if (user) {
        this.userCache.set(clientId, user);
        if (user.isSelf) {
          this.emit('self', user);
        }
      }
    }

    // Process removed users
    for (const clientId of changes.removed) {
      const cachedUser = this.userCache.get(clientId);
      if (cachedUser) {
        this.userCache.delete(clientId);
        if (!cachedUser.isSelf) {
          this.emit('userLeft', cachedUser);
        }
      }
    }

    // Emit self update
    const self = this.getSelf();
    if (changes.updated.includes(this.awareness.clientId)) {
      this.emit('self', self);
    }

    // Emit others update
    this.emit('others', this.getOthers());
  }

  private stateToUser(clientId: number, state: AwarenessState | null | undefined): User<TPresence> | null {
    if (!state?.user) {
      return null;
    }

    const isSelf = clientId === this.awareness.clientId;

    return {
      id: state.user.id,
      connectionId: isSelf ? this.connectionId : `cn_${clientId}`,
      presence: (state.presence || {}) as TPresence,
      isSelf,
      joinedAt: Date.now(), // We don't have exact join time from awareness
      lastUpdatedAt: Date.now(),
    };
  }

  getSelf(): User<TPresence> | null {
    const state = this.awareness.getLocalState();
    return this.stateToUser(this.awareness.clientId, state);
  }

  getOthers(): readonly User<TPresence>[] {
    const states = this.awareness.getStates();
    const others: User<TPresence>[] = [];

    states.forEach((state, clientId) => {
      if (clientId !== this.awareness.clientId) {
        const user = this.stateToUser(clientId, state);
        if (user) {
          others.push(user);
        }
      }
    });

    return Object.freeze(others);
  }

  updatePresence(presence: Partial<TPresence>, options?: PresenceOptions): void {
    if (options?.immediate) {
      const current = (this.awareness.getLocalState()?.presence || {}) as TPresence;
      this.awareness.setLocalStateField('presence', { ...current, ...presence });
    } else {
      this.throttledUpdate?.(presence);
    }
  }

  subscribe(callback: (users: readonly User<TPresence>[]) => void): () => void {
    return this.on('others', callback);
  }

  /**
   * Subscribe to self updates
   */
  subscribeSelf(callback: (user: User<TPresence> | null) => void): () => void {
    return this.on('self', callback);
  }

  /**
   * Subscribe to user joined events
   */
  subscribeUserJoined(callback: (user: User<TPresence>) => void): () => void {
    return this.on('userJoined', callback);
  }

  /**
   * Subscribe to user left events
   */
  subscribeUserLeft(callback: (user: User<TPresence>) => void): () => void {
    return this.on('userLeft', callback);
  }

  clear(): void {
    this.userCache.clear();
    this.throttledUpdate?.cancel();
  }

  /**
   * Destroy the presence manager
   */
  destroy(): void {
    this.clear();
    if (this.cleanupHandler) {
      this.cleanupHandler();
      this.cleanupHandler = null;
    }
    this.throttledUpdate = null;
    this.removeAllListeners();
  }
}

/**
 * Create a presence manager
 */
export function createPresenceManager<TPresence extends Record<string, unknown>>(
  awareness: AwarenessManager,
  options: PresenceManagerOptions<TPresence>
): PresenceManager<TPresence> {
  return new PresenceManager(awareness, options);
}
