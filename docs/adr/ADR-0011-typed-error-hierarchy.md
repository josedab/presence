# ADR-0011: Comprehensive Typed Error Hierarchy

## Status

Accepted

## Context

A real-time collaboration SDK encounters many error conditions:

- **Connection Errors**: Network unreachable, WebSocket handshake failed, connection timeout
- **Authentication Errors**: Invalid token, expired credentials, unauthorized
- **Room Errors**: Room not found, access denied, room at capacity
- **Sync Errors**: Document corruption, version mismatch, invalid update

Applications need to handle these errors differently:

- Connection errors → Show "reconnecting" UI, retry automatically
- Auth errors → Redirect to login, don't retry
- Room errors → Show error message, maybe allow retry
- Sync errors → May require manual intervention, report to monitoring

Traditional approaches have problems:

### Plain Error Objects
```javascript
throw new Error('Connection failed');
// Consumer has to parse message string 😱
if (error.message.includes('Connection')) { ... }
```

### Error Codes as Strings
```javascript
throw { code: 'CONNECTION_FAILED', message: '...' };
// No type safety, easy to typo codes
if (error.code === 'CONECTION_FAILED') { ... } // Oops, typo compiles fine
```

### HTTP Status Codes
```javascript
throw { status: 401, message: '...' };
// Limited vocabulary, designed for HTTP not WebSocket
// What status code is "room at capacity"?
```

## Decision

We will implement a **typed error hierarchy** with:

1. Base `PresenceError` class extending `Error`
2. Specific subclasses for each error category
3. Typed error codes as enums
4. Factory functions for creating errors
5. Type guard functions for checking error types

### Error Classes

```typescript
// Base class
class PresenceError extends Error {
  readonly code: ErrorCode;
  readonly isPresenceError = true;
}

// Subclasses
class ConnectionError extends PresenceError { ... }
class AuthenticationError extends PresenceError { ... }
class RoomError extends PresenceError { ... }
class SyncError extends PresenceError { ... }
```

### Error Codes

```typescript
enum ErrorCode {
  // Connection (1xxx)
  CONNECTION_FAILED = 1001,
  CONNECTION_TIMEOUT = 1002,
  CONNECTION_CLOSED = 1003,

  // Authentication (2xxx)
  AUTH_FAILED = 2001,
  AUTH_EXPIRED = 2002,
  AUTH_INVALID_TOKEN = 2003,

  // Room (3xxx)
  ROOM_NOT_FOUND = 3001,
  ROOM_ACCESS_DENIED = 3002,
  ROOM_FULL = 3003,

  // Sync (4xxx)
  SYNC_FAILED = 4001,
  SYNC_VERSION_MISMATCH = 4002,
  SYNC_INVALID_UPDATE = 4003,
}
```

## Consequences

### Positive

- **Type Safety**: TypeScript catches typos in error codes at compile time.

- **Exhaustive Handling**: Switch statements with `ErrorCode` enum get exhaustiveness checking.
  ```typescript
  switch (error.code) {
    case ErrorCode.AUTH_FAILED:
    case ErrorCode.AUTH_EXPIRED:
      // Handle auth errors
      break;
    // TypeScript warns if we miss a case
  }
  ```

- **Instance Checking**: `instanceof` works reliably.
  ```typescript
  if (error instanceof AuthenticationError) {
    redirectToLogin();
  }
  ```

- **Structured Information**: Errors carry code, message, and optional details.
  ```typescript
  {
    code: ErrorCode.ROOM_FULL,
    message: 'Room has reached maximum capacity',
    details: { roomId: 'abc', maxCapacity: 50, currentCount: 50 }
  }
  ```

- **Serializable**: Error codes are numbers, easy to send over the wire.

- **Monitoring Friendly**: Numeric codes aggregate well in dashboards. "Show all 2xxx errors" = auth problems.

### Negative

- **Verbosity**: More code to define errors. Each new error type needs class, code, factory, type guard.

- **Learning Curve**: Developers must learn the error hierarchy rather than just catching generic errors.

- **Bundle Size**: Error classes add some bytes. Mitigated by tree-shaking unused errors.

### Neutral

- **Stack Traces**: Subclasses preserve stack traces correctly (we call `Error.captureStackTrace`).

## Implementation Details

### Error Classes

```typescript
// packages/core/src/errors.ts

export enum ErrorCode {
  // Connection errors (1xxx)
  CONNECTION_FAILED = 1001,
  CONNECTION_TIMEOUT = 1002,
  CONNECTION_CLOSED = 1003,
  RECONNECTION_FAILED = 1004,

  // Authentication errors (2xxx)
  AUTH_FAILED = 2001,
  AUTH_EXPIRED = 2002,
  AUTH_INVALID_TOKEN = 2003,
  AUTH_MISSING = 2004,

  // Room errors (3xxx)
  ROOM_NOT_FOUND = 3001,
  ROOM_ACCESS_DENIED = 3002,
  ROOM_FULL = 3003,
  ROOM_ALREADY_JOINED = 3004,
  ROOM_NOT_JOINED = 3005,

  // Sync errors (4xxx)
  SYNC_FAILED = 4001,
  SYNC_VERSION_MISMATCH = 4002,
  SYNC_INVALID_UPDATE = 4003,
  SYNC_TIMEOUT = 4004,

  // Generic errors (9xxx)
  UNKNOWN = 9999,
}

export class PresenceError extends Error {
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;
  readonly isPresenceError = true as const;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'PresenceError';
    this.code = code;
    this.details = details;

    // Maintains proper stack trace in V8
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class ConnectionError extends PresenceError {
  readonly isConnectionError = true as const;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = 'ConnectionError';
  }
}

export class AuthenticationError extends PresenceError {
  readonly isAuthenticationError = true as const;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = 'AuthenticationError';
  }
}

export class RoomError extends PresenceError {
  readonly isRoomError = true as const;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = 'RoomError';
  }
}

export class SyncError extends PresenceError {
  readonly isSyncError = true as const;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = 'SyncError';
  }
}
```

### Factory Functions

```typescript
// packages/core/src/errors.ts

export function createConnectionError(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>
): ConnectionError {
  return new ConnectionError(code, message, details);
}

export function createAuthError(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>
): AuthenticationError {
  return new AuthenticationError(code, message, details);
}

export function createRoomError(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>
): RoomError {
  return new RoomError(code, message, details);
}

export function createSyncError(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>
): SyncError {
  return new SyncError(code, message, details);
}
```

### Type Guards

```typescript
// packages/core/src/errors.ts

export function isPresenceError(error: unknown): error is PresenceError {
  return (
    error instanceof Error &&
    'isPresenceError' in error &&
    error.isPresenceError === true
  );
}

export function isConnectionError(error: unknown): error is ConnectionError {
  return (
    error instanceof Error &&
    'isConnectionError' in error &&
    error.isConnectionError === true
  );
}

export function isAuthenticationError(error: unknown): error is AuthenticationError {
  return (
    error instanceof Error &&
    'isAuthenticationError' in error &&
    error.isAuthenticationError === true
  );
}

export function isRoomError(error: unknown): error is RoomError {
  return (
    error instanceof Error &&
    'isRoomError' in error &&
    error.isRoomError === true
  );
}

export function isSyncError(error: unknown): error is SyncError {
  return (
    error instanceof Error &&
    'isSyncError' in error &&
    error.isSyncError === true
  );
}

export function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return isPresenceError(error) && error.code === code;
}
```

### Usage Examples

```typescript
// Throwing errors
if (!token) {
  throw createAuthError(
    ErrorCode.AUTH_MISSING,
    'Authentication token is required',
    { endpoint: '/connect' }
  );
}

// Catching and handling
try {
  await client.connect();
} catch (error) {
  if (isAuthenticationError(error)) {
    // Redirect to login
    router.push('/login');
  } else if (isConnectionError(error)) {
    // Show retry UI
    showRetryDialog();
  } else {
    // Unknown error, report to monitoring
    reportError(error);
  }
}

// Exhaustive switch
function getErrorMessage(error: PresenceError): string {
  switch (error.code) {
    case ErrorCode.CONNECTION_FAILED:
      return 'Unable to connect. Check your internet connection.';
    case ErrorCode.AUTH_EXPIRED:
      return 'Your session has expired. Please log in again.';
    case ErrorCode.ROOM_FULL:
      return 'This room is at capacity. Try again later.';
    // ... TypeScript ensures all codes are handled
    default:
      return 'An unexpected error occurred.';
  }
}
```

## References

- [TypeScript Error Handling](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates)
- Related files:
  - `packages/core/src/errors.ts` - Error classes and utilities
  - `packages/shared/src/index.ts` - ErrorCode enum (shared with server)
