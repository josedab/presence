import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WebhookDispatcher, createWebhookDispatcher } from '../src/webhooks';

describe('WebhookDispatcher', () => {
  let dispatcher: WebhookDispatcher;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('constructor', () => {
    it('should create dispatcher with url', () => {
      dispatcher = new WebhookDispatcher({ url: 'https://example.com/webhook' });
      expect(dispatcher).toBeDefined();
    });

    it('should use default retry settings', () => {
      dispatcher = new WebhookDispatcher({ url: 'https://example.com/webhook' });
      // Default values are internal but we can test behavior
      expect(dispatcher).toBeDefined();
    });

    it('should accept custom retry settings', () => {
      dispatcher = new WebhookDispatcher({
        url: 'https://example.com/webhook',
        retryAttempts: 5,
        retryDelay: 2000,
      });
      expect(dispatcher).toBeDefined();
    });
  });

  describe('dispatch', () => {
    beforeEach(() => {
      dispatcher = new WebhookDispatcher({ url: 'https://example.com/webhook' });
    });

    it('should send POST request to webhook URL', async () => {
      fetchMock.mockResolvedValueOnce({ ok: true });

      await dispatcher.dispatch('room.created', { roomId: 'room-1' });

      expect(fetchMock).toHaveBeenCalledWith(
        'https://example.com/webhook',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-Presence-Event': 'room.created',
          }),
        })
      );
    });

    it('should include event data in body', async () => {
      fetchMock.mockResolvedValueOnce({ ok: true });

      await dispatcher.dispatch('room.created', { roomId: 'room-1' });

      const call = fetchMock.mock.calls[0];
      const body = JSON.parse(call[1].body);

      expect(body.type).toBe('room.created');
      expect(body.data).toEqual({ roomId: 'room-1' });
      expect(body.id).toBeDefined();
      expect(body.timestamp).toBeDefined();
    });

    it('should include event ID in headers', async () => {
      fetchMock.mockResolvedValueOnce({ ok: true });

      await dispatcher.dispatch('room.created', { roomId: 'room-1' });

      const call = fetchMock.mock.calls[0];
      expect(call[1].headers['X-Presence-Event-Id']).toBeDefined();
    });
  });

  describe('signature', () => {
    beforeEach(() => {
      dispatcher = new WebhookDispatcher({
        url: 'https://example.com/webhook',
        secret: 'my-webhook-secret',
      });
    });

    it('should include signature header when secret is provided', async () => {
      fetchMock.mockResolvedValueOnce({ ok: true });

      await dispatcher.dispatch('room.created', { roomId: 'room-1' });

      const call = fetchMock.mock.calls[0];
      expect(call[1].headers['X-Presence-Signature']).toBeDefined();
      expect(call[1].headers['X-Presence-Signature']).toMatch(/^sha256=/);
    });

    it('should not include signature when no secret', async () => {
      dispatcher = new WebhookDispatcher({ url: 'https://example.com/webhook' });
      fetchMock.mockResolvedValueOnce({ ok: true });

      await dispatcher.dispatch('room.created', { roomId: 'room-1' });

      const call = fetchMock.mock.calls[0];
      expect(call[1].headers['X-Presence-Signature']).toBeUndefined();
    });
  });

  describe('retry logic', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      dispatcher = new WebhookDispatcher({
        url: 'https://example.com/webhook',
        retryAttempts: 3,
        retryDelay: 100,
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should retry on server error', async () => {
      fetchMock
        .mockResolvedValueOnce({ ok: false, status: 500 })
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValueOnce({ ok: true });

      const promise = dispatcher.dispatch('room.created', { roomId: 'room-1' });

      // Wait for first retry
      await vi.advanceTimersByTimeAsync(100);
      // Wait for second retry
      await vi.advanceTimersByTimeAsync(200);

      await promise;

      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it('should not retry on client error', async () => {
      fetchMock.mockResolvedValueOnce({ ok: false, status: 400 });

      const promise = dispatcher.dispatch('room.created', { roomId: 'room-1' });
      await promise;

      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('should retry on network error', async () => {
      fetchMock
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({ ok: true });

      const promise = dispatcher.dispatch('room.created', { roomId: 'room-1' });

      // Wait for first retry
      await vi.advanceTimersByTimeAsync(100);

      await promise;

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('helper methods', () => {
    beforeEach(() => {
      dispatcher = new WebhookDispatcher({ url: 'https://example.com/webhook' });
      fetchMock.mockResolvedValue({ ok: true });
    });

    it('should dispatch room.created event', async () => {
      await dispatcher.roomCreated('room-1');

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('room.created');
      expect(body.data.roomId).toBe('room-1');
    });

    it('should dispatch room.deleted event', async () => {
      await dispatcher.roomDeleted('room-1');

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('room.deleted');
      expect(body.data.roomId).toBe('room-1');
    });

    it('should dispatch user.joined event', async () => {
      await dispatcher.userJoined('room-1', 'user-1', 'conn-1');

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('user.joined');
      expect(body.data).toEqual({
        roomId: 'room-1',
        userId: 'user-1',
        connectionId: 'conn-1',
      });
    });

    it('should dispatch user.left event', async () => {
      await dispatcher.userLeft('room-1', 'user-1', 'conn-1');

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('user.left');
      expect(body.data).toEqual({
        roomId: 'room-1',
        userId: 'user-1',
        connectionId: 'conn-1',
      });
    });

    it('should dispatch document.updated event', async () => {
      await dispatcher.documentUpdated('room-1', 1024);

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('document.updated');
      expect(body.data).toEqual({
        roomId: 'room-1',
        updateSize: 1024,
      });
    });

    it('should dispatch connection.established event', async () => {
      await dispatcher.connectionEstablished('conn-1', 'client-1', 'user-1');

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('connection.established');
      expect(body.data).toEqual({
        connectionId: 'conn-1',
        clientId: 'client-1',
        userId: 'user-1',
      });
    });

    it('should dispatch connection.closed event', async () => {
      await dispatcher.connectionClosed('conn-1', 'client-1');

      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.type).toBe('connection.closed');
      expect(body.data.connectionId).toBe('conn-1');
      expect(body.data.clientId).toBe('client-1');
    });
  });

  describe('queue processing', () => {
    beforeEach(() => {
      dispatcher = new WebhookDispatcher({ url: 'https://example.com/webhook' });
    });

    it('should process multiple events', async () => {
      fetchMock.mockResolvedValue({ ok: true });

      // Dispatch events sequentially
      await dispatcher.roomCreated('room-1');
      await dispatcher.roomCreated('room-2');
      await dispatcher.roomCreated('room-3');

      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
  });
});

describe('createWebhookDispatcher', () => {
  it('should create a WebhookDispatcher instance', () => {
    const dispatcher = createWebhookDispatcher({
      url: 'https://example.com/webhook',
    });

    expect(dispatcher).toBeInstanceOf(WebhookDispatcher);
  });
});
