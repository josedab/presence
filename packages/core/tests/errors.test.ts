import { describe, it, expect } from 'vitest';
import { ErrorCode } from '@presence/shared';

import {
  PresenceError,
  ConnectionError,
  AuthenticationError,
  RoomError,
  SyncError,
  createConnectionError,
  createAuthError,
  createRoomError,
  createSyncError,
  isPresenceError,
  isConnectionError,
  isAuthenticationError,
  isRoomError,
  isSyncError,
  hasErrorCode,
} from '../src/errors';

describe('PresenceError', () => {
  it('should create error with code and message', () => {
    const error = new PresenceError(ErrorCode.CONNECTION_FAILED, 'Test error');

    expect(error.code).toBe(ErrorCode.CONNECTION_FAILED);
    expect(error.message).toBe('Test error');
    expect(error.name).toBe('PresenceError');
  });

  it('should include room ID when provided', () => {
    const error = new PresenceError(ErrorCode.ROOM_NOT_FOUND, 'Not found', {
      roomId: 'test-room',
    });

    expect(error.roomId).toBe('test-room');
  });

  it('should include cause when provided', () => {
    const cause = new Error('Original error');
    const error = new PresenceError(ErrorCode.INTERNAL_ERROR, 'Wrapper', { cause });

    expect(error.cause).toBe(cause);
  });

  it('should serialize to JSON', () => {
    const error = new PresenceError(ErrorCode.ROOM_NOT_FOUND, 'Not found', {
      roomId: 'test-room',
    });

    const json = error.toJSON();
    expect(json).toEqual({
      name: 'PresenceError',
      code: ErrorCode.ROOM_NOT_FOUND,
      message: 'Not found',
      roomId: 'test-room',
    });
  });
});

describe('Error subclasses', () => {
  it('should create ConnectionError', () => {
    const error = new ConnectionError(ErrorCode.CONNECTION_TIMEOUT, 'Timeout');
    expect(error.name).toBe('ConnectionError');
    expect(error instanceof PresenceError).toBe(true);
  });

  it('should create AuthenticationError', () => {
    const error = new AuthenticationError(ErrorCode.UNAUTHORIZED, 'Unauthorized');
    expect(error.name).toBe('AuthenticationError');
    expect(error instanceof PresenceError).toBe(true);
  });

  it('should create RoomError', () => {
    const error = new RoomError(ErrorCode.ROOM_FULL, 'Room is full', { roomId: 'test' });
    expect(error.name).toBe('RoomError');
    expect(error.roomId).toBe('test');
    expect(error instanceof PresenceError).toBe(true);
  });

  it('should create SyncError', () => {
    const error = new SyncError(ErrorCode.SYNC_FAILED, 'Sync failed');
    expect(error.name).toBe('SyncError');
    expect(error instanceof PresenceError).toBe(true);
  });
});

describe('Factory functions', () => {
  it('should create connection errors', () => {
    const failed = createConnectionError('failed');
    expect(failed.code).toBe(ErrorCode.CONNECTION_FAILED);

    const timeout = createConnectionError('timeout');
    expect(timeout.code).toBe(ErrorCode.CONNECTION_TIMEOUT);

    const closed = createConnectionError('closed');
    expect(closed.code).toBe(ErrorCode.CONNECTION_CLOSED);
  });

  it('should create auth errors', () => {
    const unauthorized = createAuthError('unauthorized');
    expect(unauthorized.code).toBe(ErrorCode.UNAUTHORIZED);

    const forbidden = createAuthError('forbidden');
    expect(forbidden.code).toBe(ErrorCode.FORBIDDEN);

    const expired = createAuthError('expired');
    expect(expired.code).toBe(ErrorCode.TOKEN_EXPIRED);

    const invalid = createAuthError('invalid');
    expect(invalid.code).toBe(ErrorCode.INVALID_TOKEN);
  });

  it('should create room errors', () => {
    const notFound = createRoomError('not_found', 'room-123');
    expect(notFound.code).toBe(ErrorCode.ROOM_NOT_FOUND);
    expect(notFound.roomId).toBe('room-123');
    expect(notFound.message).toContain('room-123');

    const full = createRoomError('full', 'room-456');
    expect(full.code).toBe(ErrorCode.ROOM_FULL);
  });

  it('should create sync errors', () => {
    const syncFailed = createSyncError('sync_failed', { roomId: 'test' });
    expect(syncFailed.code).toBe(ErrorCode.SYNC_FAILED);
    expect(syncFailed.roomId).toBe('test');

    const docNotFound = createSyncError('document_not_found');
    expect(docNotFound.code).toBe(ErrorCode.DOCUMENT_NOT_FOUND);
  });

  it('should allow custom messages', () => {
    const error = createConnectionError('failed', { message: 'Custom message' });
    expect(error.message).toBe('Custom message');
  });
});

describe('Type guards', () => {
  it('should identify PresenceError', () => {
    expect(isPresenceError(new PresenceError(ErrorCode.INTERNAL_ERROR, 'test'))).toBe(true);
    expect(isPresenceError(new ConnectionError(ErrorCode.CONNECTION_FAILED, 'test'))).toBe(true);
    expect(isPresenceError(new Error('test'))).toBe(false);
    expect(isPresenceError(null)).toBe(false);
    expect(isPresenceError('string')).toBe(false);
  });

  it('should identify ConnectionError', () => {
    expect(isConnectionError(new ConnectionError(ErrorCode.CONNECTION_FAILED, 'test'))).toBe(true);
    expect(isConnectionError(new PresenceError(ErrorCode.INTERNAL_ERROR, 'test'))).toBe(false);
  });

  it('should identify AuthenticationError', () => {
    expect(isAuthenticationError(new AuthenticationError(ErrorCode.UNAUTHORIZED, 'test'))).toBe(
      true
    );
    expect(isAuthenticationError(new PresenceError(ErrorCode.INTERNAL_ERROR, 'test'))).toBe(false);
  });

  it('should identify RoomError', () => {
    expect(isRoomError(new RoomError(ErrorCode.ROOM_NOT_FOUND, 'test'))).toBe(true);
    expect(isRoomError(new PresenceError(ErrorCode.INTERNAL_ERROR, 'test'))).toBe(false);
  });

  it('should identify SyncError', () => {
    expect(isSyncError(new SyncError(ErrorCode.SYNC_FAILED, 'test'))).toBe(true);
    expect(isSyncError(new PresenceError(ErrorCode.INTERNAL_ERROR, 'test'))).toBe(false);
  });

  it('should check error codes', () => {
    const error = new PresenceError(ErrorCode.ROOM_NOT_FOUND, 'test');
    expect(hasErrorCode(error, ErrorCode.ROOM_NOT_FOUND)).toBe(true);
    expect(hasErrorCode(error, ErrorCode.ROOM_FULL)).toBe(false);
    expect(hasErrorCode(new Error('test'), ErrorCode.ROOM_NOT_FOUND)).toBe(false);
  });
});
