import { ref, readonly, onUnmounted, type Ref } from 'vue';
import type { Room } from '@presence/core';
import { useCurrentRoom } from './use-room';

export interface UsePresenceReturn<TPresence extends Record<string, unknown>> {
  /** Current user's presence */
  presence: Readonly<Ref<TPresence | null>>;
  /** Update the current user's presence */
  updatePresence: (updates: Partial<TPresence>) => void;
}

/**
 * Manage the current user's presence in a room.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 *
 * @example
 * ```vue
 * <script setup>
 * import { usePresence } from '@presence/vue';
 *
 * const { presence, updatePresence } = usePresence();
 *
 * // Update presence
 * updatePresence({ status: 'online' });
 * </script>
 * ```
 */
export function usePresence<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): UsePresenceReturn<TPresence> {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const presence = ref<TPresence | null>(null) as Ref<TPresence | null>;

  if (!activeRoom) {
    console.warn('[Presence] usePresence() was called without a room. Did you forget to call useRoom()?');
    return {
      presence: readonly(presence) as unknown as Readonly<Ref<TPresence | null>>,
      updatePresence: () => {},
    };
  }

  // Get initial presence
  const self = activeRoom.getSelf();
  presence.value = self?.presence ?? null;

  // Subscribe to self changes
  const unsubscribe = activeRoom.subscribe('self', (user) => {
    presence.value = user?.presence ?? null;
  });

  onUnmounted(() => {
    unsubscribe();
  });

  const updatePresence = (updates: Partial<TPresence>) => {
    activeRoom.updatePresence(updates);
  };

  return {
    presence: readonly(presence) as unknown as Readonly<Ref<TPresence | null>>,
    updatePresence,
  };
}
