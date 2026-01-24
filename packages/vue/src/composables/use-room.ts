import {
  inject,
  ref,
  shallowRef,
  computed,
  provide,
  onUnmounted,
  watch,
  readonly,
  type Ref,
  type ComputedRef,
} from 'vue';
import type { Room, EnterRoomOptions } from '@presence/core';
import { RoomState } from '@presence/core';
import { PresenceClientKey, PresenceRoomKey } from '../plugin';

export interface UseRoomOptions<TPresence extends Record<string, unknown>> extends EnterRoomOptions<TPresence> {
  /**
   * Auto-join the room on mount
   * @default true
   */
  autoJoin?: boolean;
}

export interface UseRoomReturn<TPresence extends Record<string, unknown>> {
  /** The room instance */
  room: Ref<Room<TPresence> | null>;
  /** Current room state */
  roomState: Readonly<Ref<RoomState>>;
  /** Whether the room is connected */
  isConnected: ComputedRef<boolean>;
  /** Error if room join failed */
  error: Readonly<Ref<Error | null>>;
  /** Join the room */
  join: () => Promise<void>;
  /** Leave the room */
  leave: () => Promise<void>;
}

/**
 * Join and manage a Presence room.
 *
 * @param roomId - The room ID to join
 * @param options - Room options including initial presence
 *
 * @example
 * ```vue
 * <script setup>
 * import { useRoom } from '@presence/vue';
 *
 * const { room, roomState, isConnected, error } = useRoom('my-room', {
 *   initialPresence: { name: 'User', cursor: null }
 * });
 * </script>
 * ```
 */
export function useRoom<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  roomId: string | Ref<string>,
  options: UseRoomOptions<TPresence> = {}
): UseRoomReturn<TPresence> {
  const client = inject(PresenceClientKey);
  const { autoJoin = true, ...roomOptions } = options;

  const room = shallowRef<Room<TPresence> | null>(null);
  const roomState = ref<RoomState>(RoomState.DISCONNECTED);
  const error = ref<Error | null>(null);

  const isConnected = computed(() => roomState.value === RoomState.CONNECTED);

  const resolvedRoomId = computed(() =>
    typeof roomId === 'string' ? roomId : roomId.value
  );

  let statusUnsubscribe: (() => void) | null = null;

  const join = async () => {
    if (!client) {
      error.value = new Error('Presence client not available');
      return;
    }

    try {
      error.value = null;
      roomState.value = RoomState.CONNECTING;

      const newRoom = await client.enter<TPresence>(resolvedRoomId.value, roomOptions);
      room.value = newRoom as Room<TPresence>;

      // Subscribe to room status
      statusUnsubscribe = newRoom.subscribe('status', (status) => {
        roomState.value = status;
      });

      roomState.value = RoomState.CONNECTED;

      // Provide room for child components
      provide(PresenceRoomKey, newRoom as Room<Record<string, unknown>>);
    } catch (e) {
      error.value = e instanceof Error ? e : new Error(String(e));
      roomState.value = RoomState.DISCONNECTED;
    }
  };

  const leave = async () => {
    if (room.value) {
      roomState.value = RoomState.DISCONNECTING;
      statusUnsubscribe?.();
      statusUnsubscribe = null;
      await room.value.leave();
      room.value = null;
      roomState.value = RoomState.DISCONNECTED;
    }
  };

  // Watch for room ID changes
  watch(resolvedRoomId, async (newId, oldId) => {
    if (newId !== oldId && room.value) {
      await leave();
      if (autoJoin) {
        await join();
      }
    }
  });

  // Auto-join on mount
  if (autoJoin && client) {
    join();
  }

  // Cleanup on unmount
  onUnmounted(() => {
    leave();
  });

  return {
    room,
    roomState: readonly(roomState),
    isConnected,
    error: readonly(error),
    join,
    leave,
  };
}

/**
 * Get the current room from context.
 * Must be used within a component that has called useRoom().
 */
export function useCurrentRoom<TPresence extends Record<string, unknown> = Record<string, unknown>>(): Room<TPresence> | undefined {
  return inject(PresenceRoomKey) as Room<TPresence> | undefined;
}
