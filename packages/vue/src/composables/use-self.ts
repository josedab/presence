import { ref, readonly, onUnmounted, type Ref } from 'vue';
import type { Room, User } from '@presence/core';
import { useCurrentRoom } from './use-room';

export interface UseSelfReturn<TPresence extends Record<string, unknown>> {
  /** Current user data */
  self: Readonly<Ref<User<TPresence> | null>>;
}

/**
 * Get the current user in a room.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useSelf } from '@presence/vue';
 *
 * const { self } = useSelf();
 * </script>
 *
 * <template>
 *   <div v-if="self">
 *     <span>{{ self.info.name }}</span>
 *   </div>
 * </template>
 * ```
 */
export function useSelf<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): UseSelfReturn<TPresence> {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const self = ref<User<TPresence> | null>(null) as Ref<User<TPresence> | null>;

  if (!activeRoom) {
    console.warn('[Presence] useSelf() was called without a room. Did you forget to call useRoom()?');
    return {
      self: readonly(self) as unknown as Readonly<Ref<User<TPresence> | null>>,
    };
  }

  // Get initial self
  self.value = activeRoom.getSelf();

  // Subscribe to self changes
  const unsubscribe = activeRoom.subscribe('self', (user) => {
    self.value = user;
  });

  onUnmounted(() => {
    unsubscribe();
  });

  return {
    self: readonly(self) as unknown as Readonly<Ref<User<TPresence> | null>>,
  };
}
