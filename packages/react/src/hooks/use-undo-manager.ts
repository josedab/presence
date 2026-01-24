import { useCallback, useEffect, useState, useRef } from 'react';
import type * as Y from 'yjs';

import { useRoomContext } from '../context/room-context';

export interface UseUndoManagerOptions {
  /**
   * Names of shared types to track
   */
  scope: string | string[];

  /**
   * Type of shared type (default: 'map')
   */
  type?: 'map' | 'array' | 'text';
}

export interface UseUndoManagerResult {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  clear: () => void;
}

/**
 * Hook for undo/redo functionality
 */
export function useUndoManager(options: UseUndoManagerOptions): UseUndoManagerResult {
  const { room } = useRoomContext();
  const undoManagerRef = useRef<Y.UndoManager | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const scopeNames = Array.isArray(options.scope) ? options.scope : [options.scope];
  const type = options.type ?? 'map';

  useEffect(() => {
    if (!room) return;

    // Get the shared types to track
    const sharedTypes = scopeNames.map((name) => {
      switch (type) {
        case 'array':
          return room.document.getArray(name);
        case 'text':
          return room.document.getText(name);
        default:
          return room.document.getMap(name);
      }
    }) as Y.AbstractType<unknown>[];

    // Create undo manager
    const undoManager = room.document.createUndoManager(sharedTypes);
    undoManagerRef.current = undoManager;

    // Update state
    const updateState = () => {
      setCanUndo(undoManager.canUndo());
      setCanRedo(undoManager.canRedo());
    };

    undoManager.on('stack-item-added', updateState);
    undoManager.on('stack-item-popped', updateState);
    undoManager.on('stack-cleared', updateState);

    updateState();

    return () => {
      undoManager.destroy();
      undoManagerRef.current = null;
    };
  }, [room, scopeNames.join(','), type]);

  const undo = useCallback(() => {
    undoManagerRef.current?.undo();
  }, []);

  const redo = useCallback(() => {
    undoManagerRef.current?.redo();
  }, []);

  const clear = useCallback(() => {
    undoManagerRef.current?.clear();
  }, []);

  return {
    undo,
    redo,
    canUndo,
    canRedo,
    clear,
  };
}
