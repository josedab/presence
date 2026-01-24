import { describe, it, expect, vi } from 'vitest';

import { PresenceDocument, createDocument } from '../src/document';

describe('PresenceDocument', () => {
  it('should create document with default options', () => {
    const doc = createDocument();
    expect(doc).toBeInstanceOf(PresenceDocument);
    expect(doc.ydoc).toBeDefined();
  });

  it('should create document with custom ID', () => {
    const doc = createDocument({ id: 'custom-id' });
    expect(doc.ydoc.guid).toBe('custom-id');
  });

  it('should get Y.Map by name', () => {
    const doc = createDocument();
    const map = doc.getMap('test-map');

    expect(map).toBeDefined();
    map.set('key', 'value');
    expect(map.get('key')).toBe('value');
  });

  it('should get Y.Array by name', () => {
    const doc = createDocument();
    const array = doc.getArray<number>('test-array');

    expect(array).toBeDefined();
    array.push([1, 2, 3]);
    expect(array.toArray()).toEqual([1, 2, 3]);
  });

  it('should get Y.Text by name', () => {
    const doc = createDocument();
    const text = doc.getText('test-text');

    expect(text).toBeDefined();
    text.insert(0, 'Hello');
    expect(text.toString()).toBe('Hello');
  });

  it('should get same shared type for same name', () => {
    const doc = createDocument();
    const map1 = doc.getMap('same-name');
    const map2 = doc.getMap('same-name');

    expect(map1).toBe(map2);
  });

  it('should notify on updates', () => {
    const doc = createDocument();
    const handler = vi.fn();

    doc.onUpdate(handler);
    doc.getMap('test').set('key', 'value');

    expect(handler).toHaveBeenCalled();
    const update = handler.mock.calls[0][0];
    expect(update.update).toBeInstanceOf(Uint8Array);
    expect(update.origin).toBe('local');
    expect(update.transaction).toBeDefined();
  });

  it('should unsubscribe from updates', () => {
    const doc = createDocument();
    const handler = vi.fn();

    const unsubscribe = doc.onUpdate(handler);
    unsubscribe();
    doc.getMap('test').set('key', 'value');

    expect(handler).not.toHaveBeenCalled();
  });

  it('should perform transactions', () => {
    const doc = createDocument();
    const map = doc.getMap<number>('test');

    doc.transact(() => {
      map.set('a', 1);
      map.set('b', 2);
    });

    expect(map.get('a')).toBe(1);
    expect(map.get('b')).toBe(2);
  });

  it('should get and apply state', () => {
    const doc1 = createDocument();
    doc1.getMap('test').set('key', 'value');

    const state = doc1.getState();
    expect(state).toBeInstanceOf(Uint8Array);

    const doc2 = createDocument();
    doc2.applyState(state);

    expect(doc2.getMap('test').get('key')).toBe('value');
  });

  it('should apply updates', () => {
    const doc1 = createDocument();
    const doc2 = createDocument();

    doc1.onUpdate((update) => {
      doc2.applyUpdate(update.update, 'remote');
    });

    doc1.getMap('test').set('key', 'value');
    expect(doc2.getMap('test').get('key')).toBe('value');
  });

  it('should get state vector', () => {
    const doc = createDocument();
    const stateVector = doc.getStateVector();

    expect(stateVector).toBeInstanceOf(Uint8Array);
  });

  it('should get diff from state vector', () => {
    const doc1 = createDocument();
    doc1.getMap('test').set('key', 'initial');

    const stateVector = doc1.getStateVector();
    doc1.getMap('test').set('key', 'updated');

    const diff = doc1.getDiff(stateVector);
    expect(diff).toBeInstanceOf(Uint8Array);
    expect(diff.length).toBeGreaterThan(0);
  });

  it('should create undo manager', () => {
    const doc = createDocument();
    const map = doc.getMap<string>('test');
    const undoManager = doc.createUndoManager(map);

    map.set('key', 'value1');
    expect(map.get('key')).toBe('value1');

    doc.transact(() => {
      map.set('key', 'value2');
    }, 'local');

    expect(map.get('key')).toBe('value2');
    expect(undoManager.canUndo()).toBe(true);

    undoManager.undo();
    expect(map.get('key')).toBe('value1');
  });

  it('should check if empty', () => {
    const doc = createDocument();
    expect(doc.isEmpty()).toBe(true);

    doc.getMap('test').set('key', 'value');
    expect(doc.isEmpty()).toBe(false);
  });

  it('should destroy and throw on subsequent access', () => {
    const doc = createDocument();
    doc.destroy();

    expect(() => doc.getMap('test')).toThrow('Document has been destroyed');
  });
});
