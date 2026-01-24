import { getContext, setContext } from 'svelte';
const PRESENCE_CLIENT_KEY = Symbol('presence-client');
const PRESENCE_ROOM_KEY = Symbol('presence-room');
/**
 * Set the Presence client in context.
 * Typically called in a layout or parent component.
 */
export function setPresenceClient(client) {
    setContext(PRESENCE_CLIENT_KEY, client);
}
/**
 * Get the Presence client from context.
 */
export function getPresenceClient() {
    return getContext(PRESENCE_CLIENT_KEY);
}
/**
 * Set the current room in context.
 * Typically called after entering a room.
 */
export function setCurrentRoom(room) {
    setContext(PRESENCE_ROOM_KEY, room);
}
/**
 * Get the current room from context.
 */
export function getCurrentRoom() {
    return getContext(PRESENCE_ROOM_KEY);
}
