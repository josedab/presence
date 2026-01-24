import { writable, type Readable } from 'svelte/store';
import type { Room, IPresenceDocument } from '@presence/core';
import type * as Y from 'yjs';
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
export function useDocument<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): Readable<IPresenceDocument | null> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const document = writable<IPresenceDocument | null>(null);

  if (!activeRoom) {
    console.warn('[Presence] useDocument() was called without a room.');
    return { subscribe: document.subscribe };
  }

  document.set(activeRoom.document);

  return { subscribe: document.subscribe };
}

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
export function useMap<
  T = unknown,
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(name: string, room?: Room<TPresence>): MapStore<T> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const data = writable<Map<string, T>>(new Map());
  let yMap: Y.Map<T> | null = null;

  if (!activeRoom) {
    console.warn('[Presence] useMap() was called without a room.');
    return {
      subscribe: data.subscribe,
      yMap: null,
      set: () => {},
      delete: () => {},
      clear: () => {},
    };
  }

  yMap = activeRoom.document.getMap<T>(name);

  // Initialize data
  data.set(new Map(yMap.entries()));

  // Subscribe to changes
  const observer = () => {
    data.set(new Map(yMap!.entries()));
  };

  yMap.observe(observer);

  onDestroy(() => {
    yMap?.unobserve(observer);
  });

  return {
    subscribe: data.subscribe,
    yMap,
    set: (key: string, value: T) => yMap?.set(key, value),
    delete: (key: string) => yMap?.delete(key),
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
export function useArray<
  T = unknown,
  TPresence extends Record<string, unknown> = Record<string, unknown>,
>(name: string, room?: Room<TPresence>): ArrayStore<T> {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const data = writable<T[]>([]);
  let yArray: Y.Array<T> | null = null;

  if (!activeRoom) {
    console.warn('[Presence] useArray() was called without a room.');
    return {
      subscribe: data.subscribe,
      yArray: null,
      push: () => {},
      insert: () => {},
      delete: () => {},
      clear: () => {},
    };
  }

  yArray = activeRoom.document.getArray<T>(name);

  // Initialize data
  data.set(yArray.toArray());

  // Subscribe to changes
  const observer = () => {
    data.set(yArray!.toArray());
  };

  yArray.observe(observer);

  onDestroy(() => {
    yArray?.unobserve(observer);
  });

  return {
    subscribe: data.subscribe,
    yArray,
    push: (...items: T[]) => yArray?.push(items),
    insert: (index: number, ...items: T[]) => yArray?.insert(index, items),
    delete: (index: number, length: number = 1) => yArray?.delete(index, length),
    clear: () => {
      activeRoom.document.transact(() => {
        if (yArray) {
          yArray.delete(0, yArray.length);
        }
      });
    },
  };
}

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
export function useText<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  name: string,
  room?: Room<TPresence>
): TextStore {
  const activeRoom = room ?? getCurrentRoom<TPresence>();
  const value = writable<string>('');
  let yText: Y.Text | null = null;

  if (!activeRoom) {
    console.warn('[Presence] useText() was called without a room.');
    return {
      subscribe: value.subscribe,
      yText: null,
      insert: () => {},
      delete: () => {},
      set: () => {},
    };
  }

  yText = activeRoom.document.getText(name);

  // Initialize value
  value.set(yText.toString());

  // Subscribe to changes
  const observer = () => {
    value.set(yText!.toString());
  };

  yText.observe(observer);

  onDestroy(() => {
    yText?.unobserve(observer);
  });

  return {
    subscribe: value.subscribe,
    yText,
    insert: (index: number, content: string) => yText?.insert(index, content),
    delete: (index: number, length: number) => yText?.delete(index, length),
    set: (content: string) => {
      activeRoom.document.transact(() => {
        if (yText) {
          yText.delete(0, yText.length);
          yText.insert(0, content);
        }
      });
    },
  };
}
