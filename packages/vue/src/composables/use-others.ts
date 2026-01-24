import { ref, readonly, computed, onUnmounted, type Ref, type ComputedRef } from 'vue';
import type { Room, User } from '@presence/core';
import { useCurrentRoom } from './use-room';

export interface UseOthersReturn<TPresence extends Record<string, unknown>> {
  /** List of other users in the room */
  others: Readonly<Ref<readonly User<TPresence>[]>>;
  /** Number of other users */
  count: ComputedRef<number>;
}

/**
 * Get other users in a room.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useOthers } from '@presence/vue';
 *
 * const { others, count } = useOthers();
 * </script>
 *
 * <template>
 *   <div>{{ count }} other users</div>
 *   <div v-for="user in others" :key="user.id">
 *     {{ user.info.name }}
 *   </div>
 * </template>
 * ```
 */
export function useOthers<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): UseOthersReturn<TPresence> {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const others = ref<readonly User<TPresence>[]>([]) as Ref<readonly User<TPresence>[]>;

  const count = computed(() => others.value.length);

  if (!activeRoom) {
    console.warn('[Presence] useOthers() was called without a room. Did you forget to call useRoom()?');
    return {
      others: readonly(others) as unknown as Readonly<Ref<readonly User<TPresence>[]>>,
      count,
    };
  }

  // Get initial others
  others.value = activeRoom.getOthers();

  // Subscribe to others changes
  const unsubscribe = activeRoom.subscribe('others', (users) => {
    others.value = users;
  });

  onUnmounted(() => {
    unsubscribe();
  });

  return {
    others: readonly(others) as unknown as Readonly<Ref<readonly User<TPresence>[]>>,
    count,
  };
}

export interface UseOthersMappedReturn<TResult> {
  /** Mapped list of other users */
  mapped: Readonly<Ref<TResult[]>>;
}

/**
 * Get other users with a mapping function.
 *
 * @param selector - Function to select data from each user
 * @param room - Optional room instance
 *
 * @example
 * ```vue
 * <script setup>
 * import { useOthersMapped } from '@presence/vue';
 *
 * const { mapped } = useOthersMapped(user => ({
 *   id: user.id,
 *   name: user.info.name,
 * }));
 * </script>
 * ```
 */
export function useOthersMapped<TPresence extends Record<string, unknown> = Record<string, unknown>, TResult = unknown>(
  selector: (user: User<TPresence>) => TResult,
  room?: Room<TPresence>
): UseOthersMappedReturn<TResult> {
  const { others } = useOthers<TPresence>(room);

  const mapped = computed(() => others.value.map(selector));

  return {
    mapped: mapped as unknown as Readonly<Ref<TResult[]>>,
  };
}
