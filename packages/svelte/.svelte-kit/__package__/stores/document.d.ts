import { type Readable } from 'svelte/store';
import type { Room, IPresenceDocument } from '@presence/core';
import type * as Y from 'yjs';
/**
 * Get the shared Yjs document from a room.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 * @returns Readable store with the document
 *
 * @example
 * ```svelte
 * <script>
 *   import { useDocument } from '@presence/svelte';
 *
 *   const doc = useDocument();
 * </script>
 * ```
 */
export declare function useDocument<TPresence extends Record<string, unknown> = Record<string, unknown>>(room?: Room<TPresence>): Readable<IPresenceDocument | null>;
export interface MapStore<T> extends Readable<Map<string, T>> {
    /** The Y.Map instance */
    yMap: Y.Map<T> | null;
    /** Set a value in the map */
    set: (key: string, value: T) => void;
    /** Delete a key from the map */
    delete: (key: string) => void;
    /** Clear the map */
    clear: () => void;
}
/**
 * Get a shared Y.Map from the document.
 *
 * @param name - The name of the map in the document
 * @param room - Optional room instance
 * @returns Store with map data and operations
 *
 * @example
 * ```svelte
 * <script>
 *   import { useMap } from '@presence/svelte';
 *
 *   const shapes = useMap('shapes');
 *
 *   function addShape() {
 *     shapes.set('shape-1', { x: 100, y: 100 });
 *   }
 * </script>
 * ```
 */
export declare function useMap<T = unknown, TPresence extends Record<string, unknown> = Record<string, unknown>>(name: string, room?: Room<TPresence>): MapStore<T>;
export interface ArrayStore<T> extends Readable<T[]> {
    /** The Y.Array instance */
    yArray: Y.Array<T> | null;
    /** Push items to the array */
    push: (...items: T[]) => void;
    /** Insert items at an index */
    insert: (index: number, ...items: T[]) => void;
    /** Delete items at an index */
    delete: (index: number, length?: number) => void;
    /** Clear the array */
    clear: () => void;
}
/**
 * Get a shared Y.Array from the document.
 *
 * @param name - The name of the array in the document
 * @param room - Optional room instance
 * @returns Store with array data and operations
 *
 * @example
 * ```svelte
 * <script>
 *   import { useArray } from '@presence/svelte';
 *
 *   const items = useArray('items');
 *
 *   function addItem() {
 *     items.push({ id: '1', text: 'Hello' });
 *   }
 * </script>
 * ```
 */
export declare function useArray<T = unknown, TPresence extends Record<string, unknown> = Record<string, unknown>>(name: string, room?: Room<TPresence>): ArrayStore<T>;
export interface TextStore extends Readable<string> {
    /** The Y.Text instance */
    yText: Y.Text | null;
    /** Insert text at position */
    insert: (index: number, content: string) => void;
    /** Delete text at position */
    delete: (index: number, length: number) => void;
    /** Set the entire text content */
    set: (content: string) => void;
}
/**
 * Get a shared Y.Text from the document.
 *
 * @param name - The name of the text in the document
 * @param room - Optional room instance
 * @returns Store with text value and operations
 *
 * @example
 * ```svelte
 * <script>
 *   import { useText } from '@presence/svelte';
 *
 *   const content = useText('content');
 *
 *   function setContent() {
 *     content.set('Hello, world!');
 *   }
 * </script>
 * ```
 */
export declare function useText<TPresence extends Record<string, unknown> = Record<string, unknown>>(name: string, room?: Room<TPresence>): TextStore;
//# sourceMappingURL=document.d.ts.map