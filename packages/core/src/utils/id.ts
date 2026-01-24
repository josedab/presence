/**
 * Alphabet for nanoid-like ID generation
 */
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

/**
 * Generate cryptographically secure random bytes
 */
function getRandomBytes(size: number): Uint8Array {
  const bytes = new Uint8Array(size);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    // Fallback for environments without crypto (mainly for testing)
    for (let i = 0; i < size; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

/**
 * Generate a random ID with the given length
 *
 * @param size - Length of the ID (default: 21)
 * @returns Random ID string
 */
export function generateId(size: number = 21): string {
  const bytes = getRandomBytes(size);
  let id = '';

  for (let i = 0; i < size; i++) {
    const byte = bytes[i];
    if (byte !== undefined) {
      id += ALPHABET[byte % ALPHABET.length];
    }
  }

  return id;
}

/**
 * Generate a client ID (prefixed with 'cl_')
 */
export function generateClientId(): string {
  return `cl_${generateId(16)}`;
}

/**
 * Generate a connection ID (prefixed with 'cn_')
 */
export function generateConnectionId(): string {
  return `cn_${generateId(16)}`;
}

/**
 * Generate a room ID (prefixed with 'rm_')
 */
export function generateRoomId(): string {
  return `rm_${generateId(16)}`;
}

/**
 * Generate a user ID (prefixed with 'us_')
 */
export function generateUserId(): string {
  return `us_${generateId(16)}`;
}

/**
 * Validate that a string matches the expected ID format
 *
 * @param id - ID to validate
 * @param prefix - Expected prefix (optional)
 * @returns True if valid
 */
export function isValidId(id: string, prefix?: string): boolean {
  if (!id || typeof id !== 'string') {
    return false;
  }

  if (prefix) {
    if (!id.startsWith(`${prefix}_`)) {
      return false;
    }
    // Check the part after prefix is valid
    const idPart = id.slice(prefix.length + 1);
    return idPart.length > 0 && /^[0-9A-Za-z]+$/.test(idPart);
  }

  // General ID validation (alphanumeric, optionally with prefix)
  return /^([a-z]{2}_)?[0-9A-Za-z]+$/.test(id);
}
