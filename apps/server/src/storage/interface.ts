export interface StorageAdapter {
  /**
   * Get persisted document state
   */
  getDocument(roomId: string): Promise<Uint8Array | null>;

  /**
   * Save document state
   */
  saveDocument(roomId: string, state: Uint8Array): Promise<void>;

  /**
   * Delete document state
   */
  deleteDocument(roomId: string): Promise<void>;

  /**
   * Check if document exists
   */
  hasDocument(roomId: string): Promise<boolean>;

  /**
   * Get all room IDs
   */
  listRooms(): Promise<string[]>;

  /**
   * Close the storage adapter
   */
  close(): Promise<void>;
}
