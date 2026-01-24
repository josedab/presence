import { ErrorCode } from '@presence/shared';

/**
 * Base error class for all Presence errors
 */
export class PresenceError extends Error {
  readonly code: ErrorCode;
  readonly roomId?: string;
  readonly cause?: Error;

  constructor(code: ErrorCode, message: string, options?: { roomId?: string; cause?: Error }) {
    super(message);
    this.name = 'PresenceError';
    this.code = code;
    this.roomId = options?.roomId;
    this.cause = options?.cause;

    // Maintains proper stack trace in V8 environments
    const ErrorConstructor = Error as typeof Error & { captureStackTrace?: (target: object, constructor: Function) => void };
    if (ErrorConstructor.captureStackTrace) {
      ErrorConstructor.captureStackTrace(this, PresenceError);
    }
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      roomId: this.roomId,
    };
  }
}

/**
 * Connection-related errors
 */
export class ConnectionError extends PresenceError {
  constructor(code: ErrorCode, message: string, options?: { cause?: Error }) {
    super(code, message, options);
    this.name = 'ConnectionError';
  }
}

/**
 * Authentication-related errors
 */
export class AuthenticationError extends PresenceError {
  constructor(code: ErrorCode, message: string, options?: { cause?: Error }) {
    super(code, message, options);
    this.name = 'AuthenticationError';
  }
}

/**
 * Room-related errors
 */
export class RoomError extends PresenceError {
  constructor(code: ErrorCode, message: string, options?: { roomId?: string; cause?: Error }) {
    super(code, message, options);
    this.name = 'RoomError';
  }
}

/**
 * Sync-related errors
 */
export class SyncError extends PresenceError {
  constructor(code: ErrorCode, message: string, options?: { roomId?: string; cause?: Error }) {
    super(code, message, options);
    this.name = 'SyncError';
  }
}

// Factory functions for common errors

export function createConnectionError(
  type: 'failed' | 'timeout' | 'closed',
  options?: { cause?: Error; message?: string }
): ConnectionError {
  const messages = {
    failed: 'Failed to connect to the server',
    timeout: 'Connection timed out',
    closed: 'Connection closed unexpectedly',
  };

  const codes = {
    failed: ErrorCode.CONNECTION_FAILED,
    timeout: ErrorCode.CONNECTION_TIMEOUT,
    closed: ErrorCode.CONNECTION_CLOSED,
  };

  return new ConnectionError(codes[type], options?.message ?? messages[type], {
    cause: options?.cause,
  });
}

export function createAuthError(
  type: 'unauthorized' | 'forbidden' | 'expired' | 'invalid',
  options?: { cause?: Error; message?: string }
): AuthenticationError {
  const messages = {
    unauthorized: 'Authentication required',
    forbidden: 'Access denied',
    expired: 'Token has expired',
    invalid: 'Invalid authentication token',
  };

  const codes = {
    unauthorized: ErrorCode.UNAUTHORIZED,
    forbidden: ErrorCode.FORBIDDEN,
    expired: ErrorCode.TOKEN_EXPIRED,
    invalid: ErrorCode.INVALID_TOKEN,
  };

  return new AuthenticationError(codes[type], options?.message ?? messages[type], {
    cause: options?.cause,
  });
}

export function createRoomError(
  type: 'not_found' | 'full' | 'already_in' | 'not_in',
  roomId: string,
  options?: { cause?: Error; message?: string }
): RoomError {
  const messages = {
    not_found: `Room '${roomId}' not found`,
    full: `Room '${roomId}' is full`,
    already_in: `Already in room '${roomId}'`,
    not_in: `Not in room '${roomId}'`,
  };

  const codes = {
    not_found: ErrorCode.ROOM_NOT_FOUND,
    full: ErrorCode.ROOM_FULL,
    already_in: ErrorCode.ALREADY_IN_ROOM,
    not_in: ErrorCode.NOT_IN_ROOM,
  };

  return new RoomError(codes[type], options?.message ?? messages[type], {
    roomId,
    cause: options?.cause,
  });
}

export function createSyncError(
  type: 'sync_failed' | 'document_not_found',
  options?: { roomId?: string; cause?: Error; message?: string }
): SyncError {
  const messages = {
    sync_failed: 'Document synchronization failed',
    document_not_found: 'Document not found',
  };

  const codes = {
    sync_failed: ErrorCode.SYNC_FAILED,
    document_not_found: ErrorCode.DOCUMENT_NOT_FOUND,
  };

  return new SyncError(codes[type], options?.message ?? messages[type], {
    roomId: options?.roomId,
    cause: options?.cause,
  });
}

/**
 * Check if an error is a Presence error
 */
export function isPresenceError(error: unknown): error is PresenceError {
  return error instanceof PresenceError;
}

/**
 * Check if an error is a specific type
 */
export function isConnectionError(error: unknown): error is ConnectionError {
  return error instanceof ConnectionError;
}

export function isAuthenticationError(error: unknown): error is AuthenticationError {
  return error instanceof AuthenticationError;
}

export function isRoomError(error: unknown): error is RoomError {
  return error instanceof RoomError;
}

export function isSyncError(error: unknown): error is SyncError {
  return error instanceof SyncError;
}

/**
 * Check if an error has a specific error code
 */
export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return isPresenceError(error) && error.code === code;
}
