import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ServerRoom } from '../src/rooms/room';
import { Connection } from '../src/rooms/connection';

// Mock WebSocket
const createMockSocket = () => ({
  readyState: 1, // OPEN
  send: vi.fn(),
  close: vi.fn(),
  on: vi.fn(),
});

// Default test IP
const TEST_IP = '127.0.0.1';

describe('ServerRoom', () => {
  let room: ServerRoom;

  beforeEach(() => {
    room = new ServerRoom('test-room');
  });

  describe('constructor', () => {
    it('should create room with given ID', () => {
      expect(room.id).toBe('test-room');
    });

    it('should initialize with 0 connections', () => {
      expect(room.connectionCount).toBe(0);
    });

    it('should create Y.Doc', () => {
      const doc = room.getDocument();
      expect(doc).toBeDefined();
      expect(doc.guid).toBeDefined();
    });

    it('should create Awareness', () => {
      const awareness = room.getAwareness();
      expect(awareness).toBeDefined();
    });
  });

  describe('addConnection', () => {
    it('should add a connection', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection);

      expect(room.connectionCount).toBe(1);
      expect(room.hasConnection(connection.id)).toBe(true);
    });

    it('should add connection with initial presence', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);
      const presence = { name: 'Test User', color: 'red' };

      room.addConnection(connection, presence);

      const users = room.getUsers();
      expect(users[0].presence).toEqual(presence);
    });

    it('should send room state to new connection', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection);

      // Should send room state, sync step 1, and awareness
      expect(socket.send).toHaveBeenCalled();
    });
  });

  describe('removeConnection', () => {
    it('should remove a connection', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection);
      room.removeConnection(connection.id);

      expect(room.connectionCount).toBe(0);
      expect(room.hasConnection(connection.id)).toBe(false);
    });

    it('should remove presence when connection leaves', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);
      const presence = { name: 'Test User' };

      room.addConnection(connection, presence);
      room.removeConnection(connection.id);

      expect(room.getUsers()).toEqual([]);
    });

    it('should not throw when removing non-existent connection', () => {
      expect(() => room.removeConnection('non-existent')).not.toThrow();
    });
  });

  describe('getUsers', () => {
    it('should return all users', () => {
      const socket1 = createMockSocket();
      const socket2 = createMockSocket();
      const conn1 = new Connection(socket1 as any, TEST_IP);
      const conn2 = new Connection(socket2 as any, TEST_IP);

      room.addConnection(conn1, { name: 'User 1' });
      room.addConnection(conn2, { name: 'User 2' });

      const users = room.getUsers();
      expect(users.length).toBe(2);
    });

    it('should include user IDs and presence', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);
      connection.userId = 'user-123';

      room.addConnection(connection, { status: 'online' });

      const users = room.getUsers();
      expect(users[0].id).toBe('user-123');
      expect(users[0].presence).toEqual({ status: 'online' });
    });
  });

  describe('updatePresence', () => {
    it('should update presence for connection', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection, { name: 'User' });
      room.updatePresence(connection.id, { status: 'busy' });

      const users = room.getUsers();
      expect(users[0].presence).toEqual({ name: 'User', status: 'busy' });
    });

    it('should create presence if none exists', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection);
      room.updatePresence(connection.id, { name: 'New User' });

      const users = room.getUsers();
      expect(users[0].presence).toEqual({ name: 'New User' });
    });
  });

  describe('broadcast', () => {
    it('should send to all connections', () => {
      const socket1 = createMockSocket();
      const socket2 = createMockSocket();
      const conn1 = new Connection(socket1 as any, TEST_IP);
      const conn2 = new Connection(socket2 as any, TEST_IP);

      room.addConnection(conn1);
      room.addConnection(conn2);

      // Clear initial sends
      socket1.send.mockClear();
      socket2.send.mockClear();

      const data = new Uint8Array([1, 2, 3]);
      room.broadcast(data);

      expect(socket1.send).toHaveBeenCalledWith(data);
      expect(socket2.send).toHaveBeenCalledWith(data);
    });

    it('should exclude specified connection', () => {
      const socket1 = createMockSocket();
      const socket2 = createMockSocket();
      const conn1 = new Connection(socket1 as any, TEST_IP);
      const conn2 = new Connection(socket2 as any, TEST_IP);

      room.addConnection(conn1);
      room.addConnection(conn2);

      socket1.send.mockClear();
      socket2.send.mockClear();

      const data = new Uint8Array([1, 2, 3]);
      room.broadcast(data, conn1.id);

      expect(socket1.send).not.toHaveBeenCalled();
      expect(socket2.send).toHaveBeenCalledWith(data);
    });
  });

  describe('handleSyncStep1', () => {
    it('should send sync step 2 response', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection);
      socket.send.mockClear();

      const stateVector = new Uint8Array([0]);
      room.handleSyncStep1(connection, stateVector);

      expect(socket.send).toHaveBeenCalled();
    });
  });

  describe('handleSyncStep2', () => {
    it('should apply update to document', () => {
      const doc = room.getDocument();
      const initialGuid = doc.guid;

      // Apply an empty update (valid for testing)
      const update = new Uint8Array([0, 0]);
      expect(() => room.handleSyncStep2(update)).not.toThrow();
    });
  });

  describe('destroy', () => {
    it('should clear all connections', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      room.addConnection(connection);
      room.destroy();

      expect(room.connectionCount).toBe(0);
    });
  });
});

describe('Connection', () => {
  describe('constructor', () => {
    it('should generate unique ID', () => {
      const socket1 = createMockSocket();
      const socket2 = createMockSocket();
      const conn1 = new Connection(socket1 as any, TEST_IP);
      const conn2 = new Connection(socket2 as any, TEST_IP);

      expect(conn1.id).not.toBe(conn2.id);
    });

    it('should store IP address', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, '192.168.1.1');

      expect(connection.ip).toBe('192.168.1.1');
    });

    it('should use provided clientId', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP, 'custom-client-id');

      expect(connection.clientId).toBe('custom-client-id');
    });

    it('should generate clientId if not provided', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      expect(connection.clientId).toBeDefined();
      expect(connection.clientId.length).toBeGreaterThan(0);
    });
  });

  describe('send', () => {
    it('should send data to socket', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);
      const data = new Uint8Array([1, 2, 3]);

      connection.send(data);

      expect(socket.send).toHaveBeenCalledWith(data);
    });

    it('should not send if socket is not open', () => {
      const socket = createMockSocket();
      socket.readyState = 3; // CLOSED
      const connection = new Connection(socket as any, TEST_IP);

      connection.send(new Uint8Array([1, 2, 3]));

      expect(socket.send).not.toHaveBeenCalled();
    });
  });

  describe('close', () => {
    it('should close socket', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      connection.close(1000, 'Normal closure');

      expect(socket.close).toHaveBeenCalledWith(1000, 'Normal closure');
    });

    it('should not close if socket is not open', () => {
      const socket = createMockSocket();
      socket.readyState = 3; // CLOSED
      const connection = new Connection(socket as any, TEST_IP);

      connection.close();

      expect(socket.close).not.toHaveBeenCalled();
    });
  });

  describe('room management', () => {
    it('should track joined rooms', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      connection.joinRoom('room-1');
      connection.joinRoom('room-2');

      expect(connection.isInRoom('room-1')).toBe(true);
      expect(connection.isInRoom('room-2')).toBe(true);
      expect(connection.isInRoom('room-3')).toBe(false);
    });

    it('should remove room when leaving', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);

      connection.joinRoom('room-1');
      connection.leaveRoom('room-1');

      expect(connection.isInRoom('room-1')).toBe(false);
    });
  });

  describe('updateActivity', () => {
    it('should update lastActivityAt', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP);
      const initialTime = connection.lastActivityAt;

      // Wait a bit and update
      vi.useFakeTimers();
      vi.advanceTimersByTime(1000);
      connection.updateActivity();
      vi.useRealTimers();

      expect(connection.lastActivityAt).toBeGreaterThan(initialTime);
    });
  });

  describe('toInfo', () => {
    it('should return connection info object', () => {
      const socket = createMockSocket();
      const connection = new Connection(socket as any, TEST_IP, 'client-123');
      connection.userId = 'user-456';
      connection.isAuthenticated = true;
      connection.joinRoom('room-1');

      const info = connection.toInfo();

      expect(info.id).toBe(connection.id);
      expect(info.clientId).toBe('client-123');
      expect(info.userId).toBe('user-456');
      expect(info.ip).toBe(TEST_IP);
      expect(info.isAuthenticated).toBe(true);
      expect(info.rooms.has('room-1')).toBe(true);
    });
  });
});
