import { type Readable } from 'svelte/store';
import type { Room, User } from '@presence/core';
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
export declare function useSelf<TPresence extends Record<string, unknown> = Record<string, unknown>>(room?: Room<TPresence>): Readable<User<TPresence> | null>;
export interface OthersStore<TPresence extends Record<string, unknown>> extends Readable<readonly User<TPresence>[]> {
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
export declare function useOthers<TPresence extends Record<string, unknown> = Record<string, unknown>>(room?: Room<TPresence>): OthersStore<TPresence>;
export interface PresenceStore<TPresence extends Record<string, unknown>> extends Readable<TPresence | null> {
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
export declare function usePresence<TPresence extends Record<string, unknown> = Record<string, unknown>>(room?: Room<TPresence>): PresenceStore<TPresence>;
//# sourceMappingURL=presence.d.ts.map