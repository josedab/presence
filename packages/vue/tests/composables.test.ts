import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ref, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { PresenceClientKey, PresenceRoomKey } from '../src/plugin';
import { ConnectionState } from '@presence/core';

// Mock PresenceClient
const createMockClient = () => ({
  connectionState: ConnectionState.DISCONNECTED,
  connect: vi.fn().mockResolvedValue(undefined),
  disconnect: vi.fn(),
  onConnectionStateChange: vi.fn().mockReturnValue(() => {}),
  enter: vi.fn().mockResolvedValue(createMockRoom()),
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

describe('usePresenceClient', () => {
  it('should warn when no client is provided', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { usePresenceClient } = await import('../src/composables/use-presence-client');

    // Create a test component
    const TestComponent = {
      setup() {
        const result = usePresenceClient();
        return { result };
      },
      template: '<div></div>',
    };

    mount(TestComponent);

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('usePresenceClient() was called without a Presence plugin')
    );

    warnSpy.mockRestore();
  });

  it('should return client when provided', async () => {
    const mockClient = createMockClient();

    const { usePresenceClient } = await import('../src/composables/use-presence-client');

    const TestComponent = {
      setup() {
        const result = usePresenceClient();
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceClientKey as symbol]: mockClient,
        },
      },
    });

    expect(wrapper.vm.result.client).toBe(mockClient);
  });

  it('should track connection state', async () => {
    let connectionCallback: ((state: ConnectionState) => void) | null = null;

    const mockClient = createMockClient();
    mockClient.onConnectionStateChange.mockImplementation((callback) => {
      connectionCallback = callback;
      return () => {};
    });

    const { usePresenceClient } = await import('../src/composables/use-presence-client');

    const TestComponent = {
      setup() {
        const result = usePresenceClient();
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceClientKey as symbol]: mockClient,
        },
      },
    });

    expect(wrapper.vm.result.connectionState.value).toBe(ConnectionState.DISCONNECTED);

    // Simulate connection state change
    connectionCallback?.(ConnectionState.CONNECTED);
    await nextTick();

    expect(wrapper.vm.result.connectionState.value).toBe(ConnectionState.CONNECTED);
    expect(wrapper.vm.result.isConnected.value).toBe(true);
  });
});

describe('useSelf', () => {
  it('should warn when no room is provided', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { useSelf } = await import('../src/composables/use-self');

    const TestComponent = {
      setup() {
        const result = useSelf();
        return { result };
      },
      template: '<div></div>',
    };

    mount(TestComponent);

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('useSelf() was called without a room')
    );

    warnSpy.mockRestore();
  });

  it('should return self when room is provided', async () => {
    const mockRoom = createMockRoom();

    const { useSelf } = await import('../src/composables/use-self');

    const TestComponent = {
      setup() {
        const result = useSelf();
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    expect(wrapper.vm.result.self.value).toEqual({ id: 'self-id', presence: { name: 'Self' } });
  });
});

describe('useOthers', () => {
  it('should return others from room', async () => {
    const mockRoom = createMockRoom();
    mockRoom.getOthers.mockReturnValue([
      { id: 'user-1', presence: { name: 'User 1' } },
      { id: 'user-2', presence: { name: 'User 2' } },
    ]);

    const { useOthers } = await import('../src/composables/use-others');

    const TestComponent = {
      setup() {
        const result = useOthers();
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    expect(wrapper.vm.result.others.value).toHaveLength(2);
    expect(wrapper.vm.result.count.value).toBe(2);
  });
});

describe('usePresence', () => {
  it('should return presence and updatePresence', async () => {
    const mockRoom = createMockRoom();

    const { usePresence } = await import('../src/composables/use-presence');

    const TestComponent = {
      setup() {
        const result = usePresence();
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    expect(wrapper.vm.result.presence.value).toEqual({ name: 'Self' });

    // Test updatePresence
    wrapper.vm.result.updatePresence({ status: 'away' });
    expect(mockRoom.updatePresence).toHaveBeenCalledWith({ status: 'away' });
  });
});

describe('useCursors', () => {
  it('should return cursors and updateCursor', async () => {
    const mockRoom = createMockRoom();
    mockRoom.cursors.getCursors.mockReturnValue(
      new Map([['user-1', { x: 100, y: 200, timestamp: Date.now() }]])
    );

    const { useCursors } = await import('../src/composables/use-cursors');

    const TestComponent = {
      setup() {
        const result = useCursors({ interpolate: false });
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    expect(wrapper.vm.result.cursors.value.size).toBe(1);

    // Test updateCursor
    wrapper.vm.result.updateCursor({ x: 50, y: 75 });
    expect(mockRoom.updateCursor).toHaveBeenCalledWith({ x: 50, y: 75 });
  });
});

describe('useMap', () => {
  it('should provide map operations', async () => {
    const mockRoom = createMockRoom();
    const mockMap = mockRoom.document.getMap();

    const { useMap } = await import('../src/composables/use-document');

    const TestComponent = {
      setup() {
        const result = useMap('test-map');
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    // Test set
    wrapper.vm.result.set('key1', 'value1');
    expect(mockMap.set).toHaveBeenCalledWith('key1', 'value1');

    // Test delete
    wrapper.vm.result.delete('key1');
    expect(mockMap.delete).toHaveBeenCalledWith('key1');
  });
});

describe('useArray', () => {
  it('should provide array operations', async () => {
    const mockRoom = createMockRoom();
    const mockArray = mockRoom.document.getArray();

    const { useArray } = await import('../src/composables/use-document');

    const TestComponent = {
      setup() {
        const result = useArray('test-array');
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    // Test push
    wrapper.vm.result.push('item1', 'item2');
    expect(mockArray.push).toHaveBeenCalledWith(['item1', 'item2']);

    // Test delete
    wrapper.vm.result.delete(0, 1);
    expect(mockArray.delete).toHaveBeenCalledWith(0, 1);
  });
});

describe('useText', () => {
  it('should provide text operations', async () => {
    const mockRoom = createMockRoom();
    const mockText = mockRoom.document.getText();

    const { useText } = await import('../src/composables/use-document');

    const TestComponent = {
      setup() {
        const result = useText('test-text');
        return { result };
      },
      template: '<div></div>',
    };

    const wrapper = mount(TestComponent, {
      global: {
        provide: {
          [PresenceRoomKey as symbol]: mockRoom,
        },
      },
    });

    // Test insert
    wrapper.vm.result.insert(0, 'Hello');
    expect(mockText.insert).toHaveBeenCalledWith(0, 'Hello');

    // Test delete
    wrapper.vm.result.delete(0, 5);
    expect(mockText.delete).toHaveBeenCalledWith(0, 5);
  });
});
