import type { IPresenceDocument } from '@presence/core';
import { useCallback, useSyncExternalStore, useRef, useMemo } from 'react';
import type * as Y from 'yjs';

import { useRoomContext } from '../context/room-context';

/**
 * Hook for accessing the shared document
 */
export function useDocument(): IPresenceDocument | null {
  const { room } = useRoomContext();
  return room?.document ?? null;
}

/**
 * Hook for using a Y.Map
 */
export function useMap<T = unknown>(
  name: string
): {
  map: Y.Map<T> | null;
  data: Map<string, T>;
  set: (key: string, value: T) => void;
  delete: (key: string) => void;
  clear: () => void;
} {
  const { room } = useRoomContext();
  const dataRef = useRef<Map<string, T>>(new Map());

  const map = useMemo(() => {
    if (!room) return null;
    return room.document.getMap<T>(name);
  }, [room, name]);

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!map) return () => {};

      const handler = () => callback();
      map.observe(handler);
      return () => map.unobserve(handler);
    },
    [map]
  );

  const getSnapshot = useCallback(() => {
    if (!map) return dataRef.current;

    const newData = new Map<string, T>();
    map.forEach((value, key) => {
      newData.set(key, value);
    });

    // Simple equality check
    if (
      newData.size !== dataRef.current.size ||
      !Array.from(newData.entries()).every(
        ([k, v]) => dataRef.current.has(k) && dataRef.current.get(k) === v
      )
    ) {
      dataRef.current = newData;
    }

    return dataRef.current;
  }, [map]);

  const data = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const set = useCallback(
    (key: string, value: T) => {
      map?.set(key, value);
    },
    [map]
  );

  const deleteItem = useCallback(
    (key: string) => {
      map?.delete(key);
    },
    [map]
  );

  const clear = useCallback(() => {
    map?.clear();
  }, [map]);

  return {
    map,
    data,
    set,
    delete: deleteItem,
    clear,
  };
}

/**
 * Hook for using a Y.Array
 */
export function useArray<T = unknown>(
  name: string
): {
  array: Y.Array<T> | null;
  data: T[];
  push: (...items: T[]) => void;
  insert: (index: number, ...items: T[]) => void;
  delete: (index: number, length?: number) => void;
  clear: () => void;
} {
  const { room } = useRoomContext();
  const dataRef = useRef<T[]>([]);

  const array = useMemo(() => {
    if (!room) return null;
    return room.document.getArray<T>(name);
  }, [room, name]);

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!array) return () => {};

      const handler = () => callback();
      array.observe(handler);
      return () => array.unobserve(handler);
    },
    [array]
  );

  const getSnapshot = useCallback(() => {
    if (!array) return dataRef.current;

    const newData = array.toArray();

    // Simple equality check
    if (
      newData.length !== dataRef.current.length ||
      !newData.every((v, i) => v === dataRef.current[i])
    ) {
      dataRef.current = newData;
    }

    return dataRef.current;
  }, [array]);

  const data = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const push = useCallback(
    (...items: T[]) => {
      array?.push(items);
    },
    [array]
  );

  const insert = useCallback(
    (index: number, ...items: T[]) => {
      array?.insert(index, items);
    },
    [array]
  );

  const deleteItems = useCallback(
    (index: number, length: number = 1) => {
      array?.delete(index, length);
    },
    [array]
  );

  const clear = useCallback(() => {
    if (array) {
      array.delete(0, array.length);
    }
  }, [array]);

  return {
    array,
    data,
    push,
    insert,
    delete: deleteItems,
    clear,
  };
}

/**
 * Hook for using a Y.Text
 */
export function useText(
  name: string
): {
  text: Y.Text | null;
  value: string;
  insert: (index: number, content: string) => void;
  delete: (index: number, length: number) => void;
  applyDelta: (delta: unknown[]) => void;
} {
  const { room } = useRoomContext();
  const valueRef = useRef<string>('');

  const text = useMemo(() => {
    if (!room) return null;
    return room.document.getText(name);
  }, [room, name]);

  const subscribe = useCallback(
    (callback: () => void) => {
      if (!text) return () => {};

      const handler = () => callback();
      text.observe(handler);
      return () => text.unobserve(handler);
    },
    [text]
  );

  const getSnapshot = useCallback(() => {
    if (!text) return valueRef.current;

    const newValue = text.toString();
    if (newValue !== valueRef.current) {
      valueRef.current = newValue;
    }

    return valueRef.current;
  }, [text]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const insert = useCallback(
    (index: number, content: string) => {
      text?.insert(index, content);
    },
    [text]
  );

  const deleteText = useCallback(
    (index: number, length: number) => {
      text?.delete(index, length);
    },
    [text]
  );

  const applyDelta = useCallback(
    (delta: unknown[]) => {
      text?.applyDelta(delta);
    },
    [text]
  );

  return {
    text,
    value,
    insert,
    delete: deleteText,
    applyDelta,
  };
}
