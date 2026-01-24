import { writable, derived, type Readable } from 'svelte/store';
import type { Room, User } from '@presence/core';
import { getCurrentRoom } from '../context';
import { onDestroy } from 'svelte';

/**
 * Create a store for the current user's self data.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 * @returns Readable store with current user data
 *
 * @example
 * ```svelte
 * <script>
 *   import { useSelf } from '@presence/svelte';
 *
 *   const self = useSelf();
 *
 *   $: if ($self) {
 *     console.log('My name:', $self.presence.name);
 *   }
 * </script>
 * ```
 */
export function useSelf<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): Readable<User<TPresence> | null> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const self = writable<User<TPresence> | null>(null);

  if (!activeRoom) {
    console.warn('[Presence] useSelf() was called without a room.');
    return { subscribe: self.subscribe };
  }

  // Get initial self
  self.set(activeRoom.getSelf());

  // Subscribe to self changes
  const unsubscribe = activeRoom.subscribe('self', (user) => {
    self.set(user);
  });

  onDestroy(() => {
    unsubscribe();
  });

  return { subscribe: self.subscribe };
}

export interface OthersStore<TPresence extends Record<string, unknown>>
  extends Readable<readonly User<TPresence>[]> {
  /** Number of other users */
  count: Readable<number>;
}

/**
 * Create a store for other users in the room.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 * @returns Store with other users and count
 *
 * @example
 * ```svelte
 * <script>
 *   import { useOthers } from '@presence/svelte';
 *
 *   const others = useOthers();
 *
 *   $: console.log('Other users:', $others.length);
 * </script>
 * ```
 */
export function useOthers<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): OthersStore<TPresence> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const others = writable<readonly User<TPresence>[]>([]);

  if (!activeRoom) {
    console.warn('[Presence] useOthers() was called without a room.');
    return {
      subscribe: others.subscribe,
      count: derived(others, () => 0),
    };
  }

  // Get initial others
  others.set(activeRoom.getOthers());

  // Subscribe to others changes
  const unsubscribe = activeRoom.subscribe('others', (users) => {
    others.set(users);
  });

  onDestroy(() => {
    unsubscribe();
  });

  const count = derived(others, ($others) => $others.length);

  return {
    subscribe: others.subscribe,
    count,
  };
}

export interface PresenceStore<TPresence extends Record<string, unknown>>
  extends Readable<TPresence | null> {
  /** Update the current user's presence */
  update: (updates: Partial<TPresence>) => void;
}

/**
 * Create a store for the current user's presence.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 * @returns Store with presence data and update method
 *
 * @example
 * ```svelte
 * <script>
 *   import { usePresence } from '@presence/svelte';
 *
 *   const presence = usePresence();
 *
 *   function setOnline() {
 *     presence.update({ status: 'online' });
 *   }
 * </script>
 * ```
 */
export function usePresence<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): PresenceStore<TPresence> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const presence = writable<TPresence | null>(null);

  if (!activeRoom) {
    console.warn('[Presence] usePresence() was called without a room.');
    return {
      subscribe: presence.subscribe,
      update: () => {},
    };
  }

  // Get initial presence
  const self = activeRoom.getSelf();
  presence.set(self?.presence ?? null);

  // Subscribe to self changes
  const unsubscribe = activeRoom.subscribe('self', (user) => {
    presence.set(user?.presence ?? null);
  });

  onDestroy(() => {
    unsubscribe();
  });

  return {
    subscribe: presence.subscribe,
    update: (updates: Partial<TPresence>) => {
      activeRoom.updatePresence(updates);
    },
  };
}
