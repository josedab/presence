import type { PresenceClient, Room } from '@presence/core';
/**
 * Set the Presence client in context.
 * Typically called in a layout or parent component.
 */
export declare function setPresenceClient(client: PresenceClient): void;
/**
 * Get the Presence client from context.
 */
export declare function getPresenceClient(): PresenceClient | undefined;
/**
 * Set the current room in context.
 * Typically called after entering a room.
 */
export declare function setCurrentRoom<TPresence extends Record<string, unknown>>(room: Room<TPresence>): void;
/**
 * Get the current room from context.
 */
export declare function getCurrentRoom<TPresence extends Record<string, unknown> = Record<string, unknown>>(): Room<TPresence> | undefined;
//# sourceMappingURL=context.d.ts.map