import { writable } from 'svelte/store';
import { getCurrentRoom } from '../context';
import { onDestroy } from 'svelte';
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
export function useDocument(room) {
    const activeRoom = room ?? getCurrentRoom();
    const document = writable(null);
    if (!activeRoom) {
        console.warn('[Presence] useDocument() was called without a room.');
        return { subscribe: document.subscribe };
    }
    document.set(activeRoom.document);
    return { subscribe: document.subscribe };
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
export function useMap(name, room) {
    const activeRoom = room ?? getCurrentRoom();
    const data = writable(new Map());
    let yMap = null;
    if (!activeRoom) {
        console.warn('[Presence] useMap() was called without a room.');
        return {
            subscribe: data.subscribe,
            yMap: null,
            set: () => { },
            delete: () => { },
            clear: () => { },
        };
    }
    yMap = activeRoom.document.getMap(name);
    // Initialize data
    data.set(new Map(yMap.entries()));
    // Subscribe to changes
    const observer = () => {
        data.set(new Map(yMap.entries()));
    };
    yMap.observe(observer);
    onDestroy(() => {
        yMap?.unobserve(observer);
    });
    return {
        subscribe: data.subscribe,
        yMap,
        set: (key, value) => yMap?.set(key, value),
        delete: (key) => yMap?.delete(key),
        clear: () => {
            activeRoom.document.transact(() => {
                if (yMap) {
                    for (const key of yMap.keys()) {
                        yMap.delete(key);
                    }
                }
            });
        },
    };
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
export function useArray(name, room) {
    const activeRoom = room ?? getCurrentRoom();
    const data = writable([]);
    let yArray = null;
    if (!activeRoom) {
        console.warn('[Presence] useArray() was called without a room.');
        return {
            subscribe: data.subscribe,
            yArray: null,
            push: () => { },
            insert: () => { },
            delete: () => { },
            clear: () => { },
        };
    }
    yArray = activeRoom.document.getArray(name);
    // Initialize data
    data.set(yArray.toArray());
    // Subscribe to changes
    const observer = () => {
        data.set(yArray.toArray());
    };
    yArray.observe(observer);
    onDestroy(() => {
        yArray?.unobserve(observer);
    });
    return {
        subscribe: data.subscribe,
        yArray,
        push: (...items) => yArray?.push(items),
        insert: (index, ...items) => yArray?.insert(index, items),
        delete: (index, length = 1) => yArray?.delete(index, length),
        clear: () => {
            activeRoom.document.transact(() => {
                if (yArray) {
                    yArray.delete(0, yArray.length);
                }
            });
        },
    };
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
export function useText(name, room) {
    const activeRoom = room ?? getCurrentRoom();
    const value = writable('');
    let yText = null;
    if (!activeRoom) {
        console.warn('[Presence] useText() was called without a room.');
        return {
            subscribe: value.subscribe,
            yText: null,
            insert: () => { },
            delete: () => { },
            set: () => { },
        };
    }
    yText = activeRoom.document.getText(name);
    // Initialize value
    value.set(yText.toString());
    // Subscribe to changes
    const observer = () => {
        value.set(yText.toString());
    };
    yText.observe(observer);
    onDestroy(() => {
        yText?.unobserve(observer);
    });
    return {
        subscribe: value.subscribe,
        yText,
        insert: (index, content) => yText?.insert(index, content),
        delete: (index, length) => yText?.delete(index, length),
        set: (content) => {
            activeRoom.document.transact(() => {
                if (yText) {
                    yText.delete(0, yText.length);
                    yText.insert(0, content);
                }
            });
        },
    };
}
