import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';

// Mock @presence/core
vi.mock('@presence/core', () => ({
  ConnectionState: {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    RECONNECTING: 'reconnecting',
  },
  RoomState: {
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    DISCONNECTING: 'disconnecting',
    DISCONNECTED: 'disconnected',
  },
  createPresenceClient: vi.fn(),
}));

describe('React Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Module exports', () => {
    it('should export all hooks from index', async () => {
      const module = await import('../src/index');

      // Context exports
      expect(module.PresenceProvider).toBeDefined();
      expect(module.usePresenceClient).toBeDefined();
      expect(module.RoomProvider).toBeDefined();
      expect(module.useRoomContext).toBeDefined();

      // Hook exports
      expect(module.usePresence).toBeDefined();
      expect(module.useSelf).toBeDefined();
      expect(module.useOthers).toBeDefined();
      expect(module.useOthersCount).toBeDefined();
      expect(module.useOthersMapped).toBeDefined();
      expect(module.useRoom).toBeDefined();
      expect(module.useCursors).toBeDefined();
      expect(module.useInterpolatedCursors).toBeDefined();
      expect(module.useDocument).toBeDefined();
      expect(module.useMap).toBeDefined();
      expect(module.useArray).toBeDefined();
      expect(module.useText).toBeDefined();
      expect(module.useUndoManager).toBeDefined();

      // Component exports
      expect(module.Cursor).toBeDefined();
      expect(module.Cursors).toBeDefined();
      expect(module.PresenceAvatars).toBeDefined();
      expect(module.ConnectionStatus).toBeDefined();

      // Re-exported types
      expect(module.ConnectionState).toBeDefined();
      expect(module.RoomState).toBeDefined();
    });
  });
});
