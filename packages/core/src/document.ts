import * as Y from 'yjs';

import type {
  DocumentUpdate,
  DocumentUpdateOrigin,
  IPresenceDocument,
  PresenceDocumentOptions,
} from './types/document';
import { generateId } from './utils/id';

/**
 * Wrapper around Y.Doc that provides a cleaner API for Presence
 */
export class PresenceDocument implements IPresenceDocument {
  private _ydoc: Y.Doc;
  private updateCallbacks: Set<(update: DocumentUpdate) => void> = new Set();
  private isDestroyed: boolean = false;

  constructor(options: PresenceDocumentOptions = {}) {
    this._ydoc = new Y.Doc({
      guid: options.id ?? generateId(),
      gc: options.gc ?? true,
    });

    // Set up update listener
    this._ydoc.on('update', this.handleUpdate.bind(this));
  }

  get ydoc(): Y.Doc {
    return this._ydoc;
  }

  private handleUpdate(update: Uint8Array, origin: unknown, _doc: Y.Doc, transaction: Y.Transaction): void {
    if (this.isDestroyed) return;

    const updateOrigin = this.normalizeOrigin(origin);

    const documentUpdate: DocumentUpdate = {
      update,
      origin: updateOrigin,
      transaction,
    };

    for (const callback of this.updateCallbacks) {
      try {
        callback(documentUpdate);
      } catch (error) {
        console.error('Error in document update callback:', error);
      }
    }
  }

  private normalizeOrigin(origin: unknown): DocumentUpdateOrigin {
    if (origin === 'local' || origin === 'remote' || origin === 'undo' || origin === 'redo') {
      return origin;
    }
    if (origin === this) {
      return 'local';
    }
    if (typeof origin === 'object' && origin !== null) {
      if ('type' in origin && (origin as { type: string }).type === 'remote') {
        return 'remote';
      }
    }
    return 'local';
  }

  getMap<T = unknown>(name: string): Y.Map<T> {
    this.checkDestroyed();
    return this._ydoc.getMap<T>(name);
  }

  getArray<T = unknown>(name: string): Y.Array<T> {
    this.checkDestroyed();
    return this._ydoc.getArray<T>(name);
  }

  getText(name: string): Y.Text {
    this.checkDestroyed();
    return this._ydoc.getText(name);
  }

  getXmlFragment(name: string): Y.XmlFragment {
    this.checkDestroyed();
    return this._ydoc.getXmlFragment(name);
  }

  onUpdate(callback: (update: DocumentUpdate) => void): () => void {
    this.checkDestroyed();
    this.updateCallbacks.add(callback);
    return () => {
      this.updateCallbacks.delete(callback);
    };
  }

  transact<T>(fn: () => T, origin: string = 'local'): T {
    this.checkDestroyed();
    return this._ydoc.transact(fn, origin);
  }

  getState(): Uint8Array {
    this.checkDestroyed();
    return Y.encodeStateAsUpdate(this._ydoc);
  }

  applyState(state: Uint8Array): void {
    this.checkDestroyed();
    Y.applyUpdate(this._ydoc, state, { type: 'remote' });
  }

  applyUpdate(update: Uint8Array, origin: DocumentUpdateOrigin = 'remote'): void {
    this.checkDestroyed();
    Y.applyUpdate(this._ydoc, update, { type: origin });
  }

  createUndoManager(scope: Y.AbstractType<unknown> | Y.AbstractType<unknown>[]): Y.UndoManager {
    this.checkDestroyed();
    return new Y.UndoManager(scope, {
      trackedOrigins: new Set(['local']),
      doc: this._ydoc,
    });
  }

  /**
   * Get the state vector for sync protocol
   */
  getStateVector(): Uint8Array {
    this.checkDestroyed();
    return Y.encodeStateVector(this._ydoc);
  }

  /**
   * Get diff from a state vector
   */
  getDiff(stateVector: Uint8Array): Uint8Array {
    this.checkDestroyed();
    return Y.encodeStateAsUpdate(this._ydoc, stateVector);
  }

  /**
   * Check if document has been modified
   */
  isEmpty(): boolean {
    // Check all shared types in the document for content
    for (const [, type] of this._ydoc.share) {
      if (type instanceof Y.Map && type.size > 0) return false;
      if (type instanceof Y.Array && type.length > 0) return false;
      if (type instanceof Y.Text && type.length > 0) return false;
      if (type instanceof Y.XmlFragment && type.length > 0) return false;
    }
    return true;
  }

  private checkDestroyed(): void {
    if (this.isDestroyed) {
      throw new Error('Document has been destroyed');
    }
  }

  destroy(): void {
    if (this.isDestroyed) return;

    this.isDestroyed = true;
    this.updateCallbacks.clear();
    this._ydoc.destroy();
  }
}

/**
 * Create a new PresenceDocument
 */
export function createDocument(options?: PresenceDocumentOptions): PresenceDocument {
  return new PresenceDocument(options);
}
