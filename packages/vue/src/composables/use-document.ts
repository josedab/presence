import { ref, readonly, shallowRef, onUnmounted, type Ref, type ShallowRef } from 'vue';
import type { Room, IPresenceDocument } from '@presence/core';
import type * as Y from 'yjs';
import { useCurrentRoom } from './use-room';

export interface UseDocumentReturn {
  /** The Yjs document */
  document: ShallowRef<IPresenceDocument | null>;
}

/**
 * Get the shared Yjs document from a room.
 *
 * @param room - Optional room instance. If not provided, uses the current room from context.
 *
 * @example
 * ```vue
 * <script setup>
 * import { useDocument } from '@presence/vue';
 *
 * const { document } = useDocument();
 * </script>
 * ```
 */
export function useDocument<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  room?: Room<TPresence>
): UseDocumentReturn {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const document = shallowRef<IPresenceDocument | null>(null);

  if (!activeRoom) {
    console.warn('[Presence] useDocument() was called without a room. Did you forget to call useRoom()?');
    return { document };
  }

  document.value = activeRoom.document;

  return { document };
}

export interface UseMapReturn<T> {
  /** The Y.Map instance */
  map: ShallowRef<Y.Map<T> | null>;
  /** Reactive data from the map */
  data: Readonly<Ref<Map<string, T>>>;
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
 *
 * @example
 * ```vue
 * <script setup>
 * import { useMap } from '@presence/vue';
 *
 * const { data, set, delete: del } = useMap('shapes');
 *
 * // Add a shape
 * set('shape-1', { x: 100, y: 100, width: 50, height: 50 });
 * </script>
 * ```
 */
export function useMap<T = unknown, TPresence extends Record<string, unknown> = Record<string, unknown>>(
  name: string,
  room?: Room<TPresence>
): UseMapReturn<T> {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const map = shallowRef<Y.Map<T> | null>(null);
  const data = ref(new Map<string, T>()) as Ref<Map<string, T>>;

  if (!activeRoom) {
    console.warn('[Presence] useMap() was called without a room. Did you forget to call useRoom()?');
    return {
      map,
      data: readonly(data) as unknown as Readonly<Ref<Map<string, T>>>,
      set: () => {},
      delete: () => {},
      clear: () => {},
    };
  }

  const yMap = activeRoom.document.getMap<T>(name);
  map.value = yMap;

  // Initialize data
  data.value = new Map(yMap.entries());

  // Subscribe to changes
  const observer = () => {
    data.value = new Map(yMap.entries());
  };

  yMap.observe(observer);

  onUnmounted(() => {
    yMap.unobserve(observer);
  });

  return {
    map,
    data: readonly(data) as unknown as Readonly<Ref<Map<string, T>>>,
    set: (key: string, value: T) => yMap.set(key, value),
    delete: (key: string) => yMap.delete(key),
    clear: () => {
      activeRoom.document.transact(() => {
        for (const key of yMap.keys()) {
          yMap.delete(key);
        }
      });
    },
  };
}

export interface UseArrayReturn<T> {
  /** The Y.Array instance */
  array: ShallowRef<Y.Array<T> | null>;
  /** Reactive data from the array */
  data: Readonly<Ref<T[]>>;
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
 *
 * @example
 * ```vue
 * <script setup>
 * import { useArray } from '@presence/vue';
 *
 * const { data, push, delete: del } = useArray('items');
 *
 * // Add an item
 * push({ id: '1', text: 'Hello' });
 * </script>
 * ```
 */
export function useArray<T = unknown, TPresence extends Record<string, unknown> = Record<string, unknown>>(
  name: string,
  room?: Room<TPresence>
): UseArrayReturn<T> {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const array = shallowRef<Y.Array<T> | null>(null);
  const data = ref<T[]>([]) as Ref<T[]>;

  if (!activeRoom) {
    console.warn('[Presence] useArray() was called without a room. Did you forget to call useRoom()?');
    return {
      array,
      data: readonly(data) as unknown as Readonly<Ref<T[]>>,
      push: () => {},
      insert: () => {},
      delete: () => {},
      clear: () => {},
    };
  }

  const yArray = activeRoom.document.getArray<T>(name);
  array.value = yArray;

  // Initialize data
  data.value = yArray.toArray();

  // Subscribe to changes
  const observer = () => {
    data.value = yArray.toArray();
  };

  yArray.observe(observer);

  onUnmounted(() => {
    yArray.unobserve(observer);
  });

  return {
    array,
    data: readonly(data) as unknown as Readonly<Ref<T[]>>,
    push: (...items: T[]) => yArray.push(items),
    insert: (index: number, ...items: T[]) => yArray.insert(index, items),
    delete: (index: number, length: number = 1) => yArray.delete(index, length),
    clear: () => {
      activeRoom.document.transact(() => {
        yArray.delete(0, yArray.length);
      });
    },
  };
}

export interface UseTextReturn {
  /** The Y.Text instance */
  text: ShallowRef<Y.Text | null>;
  /** Reactive string value */
  value: Readonly<Ref<string>>;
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
 *
 * @example
 * ```vue
 * <script setup>
 * import { useText } from '@presence/vue';
 *
 * const { value, insert, delete: del, set } = useText('content');
 *
 * // Set text content
 * set('Hello, world!');
 * </script>
 * ```
 */
export function useText<TPresence extends Record<string, unknown> = Record<string, unknown>>(
  name: string,
  room?: Room<TPresence>
): UseTextReturn {
  const contextRoom = useCurrentRoom<TPresence>();
  const activeRoom = room ?? contextRoom;

  const text = shallowRef<Y.Text | null>(null);
  const value = ref('');

  if (!activeRoom) {
    console.warn('[Presence] useText() was called without a room. Did you forget to call useRoom()?');
    return {
      text,
      value: readonly(value),
      insert: () => {},
      delete: () => {},
      set: () => {},
    };
  }

  const yText = activeRoom.document.getText(name);
  text.value = yText;

  // Initialize value
  value.value = yText.toString();

  // Subscribe to changes
  const observer = () => {
    value.value = yText.toString();
  };

  yText.observe(observer);

  onUnmounted(() => {
    yText.unobserve(observer);
  });

  return {
    text,
    value: readonly(value),
    insert: (index: number, content: string) => yText.insert(index, content),
    delete: (index: number, length: number) => yText.delete(index, length),
    set: (content: string) => {
      activeRoom.document.transact(() => {
        yText.delete(0, yText.length);
        yText.insert(0, content);
      });
    },
  };
}
