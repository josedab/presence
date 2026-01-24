import { writable, derived, type Readable } from 'svelte/store';
import { RoomState, type Room, type EnterRoomOptions } from '@presence/core';
import { getPresenceClient, getCurrentRoom, setCurrentRoom } from '../context';

export interface RoomStore<TPresence extends Record<string, unknown>>
  extends Readable<Room<TPresence> | null> {
  /** Current room state */
  roomState: Readable<RoomState>;
  /** Whether the room is connected */
  isConnected: Readable<boolean>;
  /** Error if room join failed */
  error: Readable<Error | null>;
  /** Join the room */
  join: () => Promise<void>;
  /** Leave the room */
  leave: () => Promise<void>;
}

/**
 * Create a room store for managing room state.
 *
 * @param roomId - The room ID to join
 * @param options - Room options including initial presence
 * @returns Room store with state and methods
 *
 * @example
 * ```svelte
 * <script>
 *   import { createRoomStore } from '@presence/svelte';
 *
 *   const room = createRoomStore('my-room', {
 *     initialPresence: { name: 'User' }
 *   });
 *
 *   onMount(() => {
 *     room.join();
 *     return () => room.leave();
 *   });
 * </script>
 * ```
 */
export function createRoomStore<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(roomId: string, options: EnterRoomOptions<TPresence> = {}): RoomStore<TPresence> {
  const client = getPresenceClient();

  const room = writable<Room<TPresence> | null>(null);
  const roomState = writable<RoomState>(RoomState.DISCONNECTED);
  const error = writable<Error | null>(null);

  let statusUnsubscribe: (() => void) | null = null;

  const isConnected = derived(roomState, ($state) => $state === RoomState.CONNECTED);

  const join = async () => {
    if (!client) {
      error.set(new Error('Presence client not available'));
      return;
    }

    try {
      error.set(null);
      roomState.set(RoomState.CONNECTING);

      const newRoom = (await client.enter<TPresence>(roomId, options)) as Room<TPresence>;
      room.set(newRoom);

      // Set in context for child components
      setCurrentRoom(newRoom);

      // Subscribe to room status
      statusUnsubscribe = newRoom.subscribe('status', (status) => {
        roomState.set(status);
      });

      roomState.set(RoomState.CONNECTED);
    } catch (e) {
      error.set(e instanceof Error ? e : new Error(String(e)));
      roomState.set(RoomState.DISCONNECTED);
    }
  };

  const leave = async () => {
    const currentRoom = getCurrentRoom<TPresence>();
    if (currentRoom) {
      roomState.set(RoomState.DISCONNECTING);
      statusUnsubscribe?.();
      statusUnsubscribe = null;
      await currentRoom.leave();
      room.set(null);
      roomState.set(RoomState.DISCONNECTED);
    }
  };

  return {
    subscribe: room.subscribe,
    roomState: { subscribe: roomState.subscribe },
    isConnected,
    error: { subscribe: error.subscribe },
    join,
    leave,
  };
}

/**
 * Use the current room from context.
 * Must be used within a component where the room is set.
 */
export function useRoom<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): Room<TPresence> | undefined {
  return getCurrentRoom<TPresence>();
}
