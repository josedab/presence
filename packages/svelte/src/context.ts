import { getContext, setContext } from 'svelte';
import type { PresenceClient, Room } from '@presence/core';

const PRESENCE_CLIENT_KEY = Symbol('presence-client');
const PRESENCE_ROOM_KEY = Symbol('presence-room');

/**
 * Set the Presence client in context.
 * Typically called in a layout or parent component.
 */
export function setPresenceClient(client: PresenceClient): void {
  setContext(PRESENCE_CLIENT_KEY, client);
}

/**
 * Get the Presence client from context.
 */
export function getPresenceClient(): PresenceClient | undefined {
  return getContext<PresenceClient>(PRESENCE_CLIENT_KEY);
}

/**
 * Set the current room in context.
 * Typically called after entering a room.
 */
export function setCurrentRoom<TPresence extends Record<string, unknown>>(
  room: Room<TPresence>
): void {
  setContext(PRESENCE_ROOM_KEY, room);
}

/**
 * Get the current room from context.
 */
export function getCurrentRoom<
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(): Room<TPresence> | undefined {
  return getContext<Room<TPresence>>(PRESENCE_ROOM_KEY);
}
