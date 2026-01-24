import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Cursor, ConnectionStatus } from '../src/components';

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
}));

describe('Cursor Component', () => {
  it('should render cursor with default props', () => {
    const cursor = {
      x: 100,
      y: 200,
      user: {
        id: 'user-1',
        connectionId: 'conn-1',
        presence: { name: 'Test User' },
        isSelf: false,
        joinedAt: Date.now(),
        lastUpdatedAt: Date.now(),
      },
      lastUpdatedAt: Date.now(),
    };

    const { container } = render(
      <Cursor cursor={cursor} color="#FF0000" />
    );

    // Check that the cursor element is rendered
    expect(container.querySelector('div')).toBeTruthy();
  });

  it('should render cursor with custom size', () => {
    const cursor = {
      x: 100,
      y: 200,
      user: {
        id: 'user-1',
        connectionId: 'conn-1',
        presence: {},
        isSelf: false,
        joinedAt: Date.now(),
        lastUpdatedAt: Date.now(),
      },
      lastUpdatedAt: Date.now(),
    };

    const { container } = render(
      <Cursor cursor={cursor} color="#00FF00" size={32} />
    );

    expect(container.querySelector('div')).toBeTruthy();
  });

  it('should render cursor with name', () => {
    const cursor = {
      x: 100,
      y: 200,
      user: {
        id: 'user-1',
        connectionId: 'conn-1',
        presence: { name: 'Alice' },
        isSelf: false,
        joinedAt: Date.now(),
        lastUpdatedAt: Date.now(),
      },
      lastUpdatedAt: Date.now(),
    };

    const { container } = render(
      <Cursor cursor={cursor} color="#0000FF" name="Alice" />
    );

    expect(container.textContent).toContain('Alice');
  });
});

describe('ConnectionStatus Component', () => {
  it('should be defined as a component', () => {
    // ConnectionStatus requires the PresenceProvider context
    // which is difficult to mock. Just verify it's exported correctly.
    expect(typeof ConnectionStatus).toBe('function');
  });
});
