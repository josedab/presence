import { describe, it, expect, vi, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { ConnectionState, RoomState } from '@presence/core';

// Mock context functions
const mockGetContext = vi.fn();
const mockSetContext = vi.fn();
const mockOnDestroy = vi.fn();

vi.mock('svelte', () => ({
  getContext: (...args: unknown[]) => mockGetContext(...args),
  setContext: (...args: unknown[]) => mockSetContext(...args),
  onDestroy: (fn: () => void) => mockOnDestroy(fn),
}));

// Mock PresenceClient
const createMockClient = () => ({
  connectionState: ConnectionState.DISCONNECTED,
  connect: vi.fn().mockResolvedValue(undefined),
  disconnect: vi.fn(),
  onConnectionStateChange: vi.fn().mockReturnValue(() => {}),
  enter: vi.fn(),
});

// Mock Room
const createMockRoom = () => ({
  id: 'test-room',
  document: {
    getMap: vi.fn().mockReturnValue({
      entries: vi.fn().mockReturnValue([]),
      observe: vi.fn(),
      unobserve: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
      keys: vi.fn().mockReturnValue([]),
    }),
    getArray: vi.fn().mockReturnValue({
      toArray: vi.fn().mockReturnValue([]),
      observe: vi.fn(),
      unobserve: vi.fn(),
      push: vi.fn(),
      insert: vi.fn(),
      delete: vi.fn(),
      length: 0,
    }),
    getText: vi.fn().mockReturnValue({
      toString: vi.fn().mockReturnValue(''),
      observe: vi.fn(),
      unobserve: vi.fn(),
      insert: vi.fn(),
      delete: vi.fn(),
      length: 0,
    }),
    transact: vi.fn((fn) => fn()),
  },
  getSelf: vi.fn().mockReturnValue({ id: 'self-id', presence: { name: 'Self' } }),
  getOthers: vi.fn().mockReturnValue([]),
  cursors: {
    getCursors: vi.fn().mockReturnValue(new Map()),
    getInterpolatedCursors: vi.fn().mockReturnValue(new Map()),
  },
  updatePresence: vi.fn(),
  updateCursor: vi.fn(),
  subscribe: vi.fn().mockReturnValue(() => {}),
  leave: vi.fn().mockResolvedValue(undefined),
});

describe('Context functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('setPresenceClient should set context', async () => {
    const mockClient = createMockClient();
    const { setPresenceClient } = await import('../src/context');

    setPresenceClient(mockClient as never);

    expect(mockSetContext).toHaveBeenCalled();
  });

  it('getPresenceClient should get context', async () => {
    const mockClient = createMockClient();
    mockGetContext.mockReturnValue(mockClient);

    const { getPresenceClient } = await import('../src/context');

    const client = getPresenceClient();
    expect(client).toBe(mockClient);
  });
});

describe('useSelf store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return null when no room is provided', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetContext.mockReturnValue(undefined);

    const { useSelf } = await import('../src/stores/presence');

    const self = useSelf();
    expect(get(self)).toBeNull();
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('should return self when room is provided', async () => {
    const mockRoom = createMockRoom();
    mockGetContext.mockReturnValue(mockRoom);

    const { useSelf } = await import('../src/stores/presence');

    const self = useSelf(mockRoom as never);
    expect(get(self)).toEqual({ id: 'self-id', presence: { name: 'Self' } });
  });
});

describe('useOthers store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return empty array when no room is provided', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockGetContext.mockReturnValue(undefined);

    const { useOthers } = await import('../src/stores/presence');

    const others = useOthers();
    expect(get(others)).toEqual([]);

    warnSpy.mockRestore();
  });

  it('should return others and count', async () => {
    const mockRoom = createMockRoom();
    mockRoom.getOthers.mockReturnValue([
      { id: 'user-1', presence: { name: 'User 1' } },
      { id: 'user-2', presence: { name: 'User 2' } },
    ]);
    mockGetContext.mockReturnValue(mockRoom);

    const { useOthers } = await import('../src/stores/presence');

    const others = useOthers(mockRoom as never);
    expect(get(others)).toHaveLength(2);
    expect(get(others.count)).toBe(2);
  });
});

describe('usePresence store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return presence and update method', async () => {
    const mockRoom = createMockRoom();
    mockGetContext.mockReturnValue(mockRoom);

    const { usePresence } = await import('../src/stores/presence');

    const presence = usePresence(mockRoom as never);
    expect(get(presence)).toEqual({ name: 'Self' });

    presence.update({ status: 'away' });
    expect(mockRoom.updatePresence).toHaveBeenCalledWith({ status: 'away' });
  });
});

describe('useCursors store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return cursors and updateCursor', async () => {
    const mockRoom = createMockRoom();
    mockRoom.cursors.getCursors.mockReturnValue(
      new Map([['user-1', { x: 100, y: 200 }]])
    );
    mockGetContext.mockReturnValue(mockRoom);

    const { useCursors } = await import('../src/stores/cursors');

    const cursors = useCursors({ interpolate: false }, mockRoom as never);
    expect(get(cursors).size).toBe(1);

    cursors.updateCursor({ x: 50, y: 75 });
    expect(mockRoom.updateCursor).toHaveBeenCalledWith({ x: 50, y: 75 });
  });
});

describe('useMap store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should provide map operations', async () => {
    const mockRoom = createMockRoom();
    const mockMap = mockRoom.document.getMap();
    mockGetContext.mockReturnValue(mockRoom);

    const { useMap } = await import('../src/stores/document');

    const map = useMap('test-map', mockRoom as never);

    map.set('key1', 'value1');
    expect(mockMap.set).toHaveBeenCalledWith('key1', 'value1');

    map.delete('key1');
    expect(mockMap.delete).toHaveBeenCalledWith('key1');
  });
});

describe('useArray store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should provide array operations', async () => {
    const mockRoom = createMockRoom();
    const mockArray = mockRoom.document.getArray();
    mockGetContext.mockReturnValue(mockRoom);

    const { useArray } = await import('../src/stores/document');

    const array = useArray('test-array', mockRoom as never);

    array.push('item1', 'item2');
    expect(mockArray.push).toHaveBeenCalledWith(['item1', 'item2']);

    array.delete(0, 1);
    expect(mockArray.delete).toHaveBeenCalledWith(0, 1);
  });
});

describe('useText store', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should provide text operations', async () => {
    const mockRoom = createMockRoom();
    const mockText = mockRoom.document.getText();
    mockGetContext.mockReturnValue(mockRoom);

    const { useText } = await import('../src/stores/document');

    const text = useText('test-text', mockRoom as never);

    text.insert(0, 'Hello');
    expect(mockText.insert).toHaveBeenCalledWith(0, 'Hello');

    text.delete(0, 5);
    expect(mockText.delete).toHaveBeenCalledWith(0, 5);
  });
});
