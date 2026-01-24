import { type Readable } from 'svelte/store';
import { RoomState, type Room, type EnterRoomOptions } from '@presence/core';
export interface RoomStore<TPresence extends Record<string, unknown>> extends Readable<Room<TPresence> | null> {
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
export declare function createRoomStore<TPresence extends Record<string, unknown> = Record<string, unknown>>(roomId: string, options?: EnterRoomOptions<TPresence>): RoomStore<TPresence>;
/**
 * Use the current room from context.
 * Must be used within a component where the room is set.
 */
export declare function useRoom<TPresence extends Record<string, unknown> = Record<string, unknown>>(): Room<TPresence> | undefined;
//# sourceMappingURL=room.d.ts.map