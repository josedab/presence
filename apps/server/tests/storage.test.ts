import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryStorage } from '../src/storage/memory';

describe('MemoryStorage', () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  describe('getDocument', () => {
    it('should return null for non-existent document', async () => {
      const result = await storage.getDocument('non-existent');
      expect(result).toBeNull();
    });

    it('should return saved document', async () => {
      const data = new Uint8Array([1, 2, 3, 4]);
      await storage.saveDocument('room-1', data);

      const result = await storage.getDocument('room-1');
      expect(result).toEqual(data);
    });
  });

  describe('saveDocument', () => {
    it('should save a document', async () => {
      const data = new Uint8Array([1, 2, 3, 4]);
      await storage.saveDocument('room-1', data);

      expect(await storage.hasDocument('room-1')).toBe(true);
    });

    it('should overwrite existing document', async () => {
      const data1 = new Uint8Array([1, 2, 3]);
      const data2 = new Uint8Array([4, 5, 6, 7]);

      await storage.saveDocument('room-1', data1);
      await storage.saveDocument('room-1', data2);

      const result = await storage.getDocument('room-1');
      expect(result).toEqual(data2);
    });
  });

  describe('deleteDocument', () => {
    it('should delete an existing document', async () => {
      const data = new Uint8Array([1, 2, 3]);
      await storage.saveDocument('room-1', data);

      await storage.deleteDocument('room-1');

      expect(await storage.hasDocument('room-1')).toBe(false);
    });

    it('should not throw when deleting non-existent document', async () => {
      await expect(storage.deleteDocument('non-existent')).resolves.not.toThrow();
    });
  });

  describe('hasDocument', () => {
    it('should return false for non-existent document', async () => {
      expect(await storage.hasDocument('non-existent')).toBe(false);
    });

    it('should return true for existing document', async () => {
      await storage.saveDocument('room-1', new Uint8Array([1]));
      expect(await storage.hasDocument('room-1')).toBe(true);
    });
  });

  describe('listRooms', () => {
    it('should return empty array when no documents', async () => {
      const rooms = await storage.listRooms();
      expect(rooms).toEqual([]);
    });

    it('should list all room IDs', async () => {
      await storage.saveDocument('room-1', new Uint8Array([1]));
      await storage.saveDocument('room-2', new Uint8Array([2]));
      await storage.saveDocument('room-3', new Uint8Array([3]));

      const rooms = await storage.listRooms();
      expect(rooms.sort()).toEqual(['room-1', 'room-2', 'room-3']);
    });
  });

  describe('close', () => {
    it('should clear all documents', async () => {
      await storage.saveDocument('room-1', new Uint8Array([1]));
      await storage.saveDocument('room-2', new Uint8Array([2]));

      await storage.close();

      expect(await storage.listRooms()).toEqual([]);
    });
  });
});
