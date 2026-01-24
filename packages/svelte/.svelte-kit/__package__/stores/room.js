import { writable, derived } from 'svelte/store';
import { RoomState } from '@presence/core';
import { getPresenceClient, getCurrentRoom, setCurrentRoom } from '../context';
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
export function createRoomStore(roomId, options = {}) {
    const client = getPresenceClient();
    const room = writable(null);
    const roomState = writable(RoomState.DISCONNECTED);
    const error = writable(null);
    let statusUnsubscribe = null;
    const isConnected = derived(roomState, ($state) => $state === RoomState.CONNECTED);
    const join = async () => {
        if (!client) {
            error.set(new Error('Presence client not available'));
            return;
        }
        try {
            error.set(null);
            roomState.set(RoomState.CONNECTING);
            const newRoom = (await client.enter(roomId, options));
            room.set(newRoom);
            // Set in context for child components
            setCurrentRoom(newRoom);
            // Subscribe to room status
            statusUnsubscribe = newRoom.subscribe('status', (status) => {
                roomState.set(status);
            });
            roomState.set(RoomState.CONNECTED);
        }
        catch (e) {
            error.set(e instanceof Error ? e : new Error(String(e)));
            roomState.set(RoomState.DISCONNECTED);
        }
    };
    const leave = async () => {
        const currentRoom = getCurrentRoom();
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
export function useRoom() {
    return getCurrentRoom();
}
