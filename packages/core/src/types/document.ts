import type * as Y from 'yjs';

/**
 * Document update origin types
 */
export type DocumentUpdateOrigin = 'local' | 'remote' | 'undo' | 'redo';

/**
 * Document update event
 */
export interface DocumentUpdate {
  /**
   * Binary update data
   */
  update: Uint8Array;

  /**
   * Origin of the update
   */
  origin: DocumentUpdateOrigin;

  /**
   * Transaction
   */
  transaction: Y.Transaction;
}

/**
 * Interface for the presence document wrapper
 */
export interface IPresenceDocument {
  /**
   * The underlying Yjs document
   */
  readonly ydoc: Y.Doc;

  /**
   * Get a Y.Map by name
   * @param name - Name of the map
   */
  getMap<T = unknown>(name: string): Y.Map<T>;

  /**
   * Get a Y.Array by name
   * @param name - Name of the array
   */
  getArray<T = unknown>(name: string): Y.Array<T>;

  /**
   * Get a Y.Text by name
   * @param name - Name of the text
   */
  getText(name: string): Y.Text;

  /**
   * Get a Y.XmlFragment by name
   * @param name - Name of the fragment
   */
  getXmlFragment(name: string): Y.XmlFragment;

  /**
   * Subscribe to document updates
   */
  onUpdate(callback: (update: DocumentUpdate) => void): () => void;

  /**
   * Perform a transaction
   * @param fn - Transaction function
   * @param origin - Origin identifier for the transaction
   */
  transact<T>(fn: () => T, origin?: string): T;

  /**
   * Get binary state of the document
   */
  getState(): Uint8Array;

  /**
   * Apply binary state to the document
   * @param state - Binary state
   */
  applyState(state: Uint8Array): void;

  /**
   * Apply an update to the document
   * @param update - Binary update
   */
  applyUpdate(update: Uint8Array, origin?: DocumentUpdateOrigin): void;

  /**
   * Create an undo manager for specific shared types
   */
  createUndoManager(scope: Y.AbstractType<unknown> | Y.AbstractType<unknown>[]): Y.UndoManager;

  /**
   * Destroy the document and clean up
   */
  destroy(): void;
}

/**
 * Options for the presence document
 */
export interface PresenceDocumentOptions {
  /**
   * Unique document identifier (usually same as room ID)
   */
  id?: string;

  /**
   * Enable garbage collection (default: true)
   */
  gc?: boolean;
}
