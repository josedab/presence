import { describe, it, expect } from 'vitest';
import { JWTAuthenticator, APIKeyAuthenticator, AuthManager } from '../src/auth';

// Helper to create a simple JWT token (for testing only)
function createTestJWT(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadStr = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = 'test-signature'; // Not verified in our simple implementation
  return `${header}.${payloadStr}.${signature}`;
}

describe('JWTAuthenticator', () => {
  const authenticator = new JWTAuthenticator({
    secret: 'test-secret',
  });

  describe('validate', () => {
    it('should reject invalid token format', async () => {
      const result = await authenticator.validate('invalid-token');
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Invalid token format');
    });

    it('should reject token with invalid payload', async () => {
      const result = await authenticator.validate('header.invalid.signature');
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Invalid token payload');
    });

    it('should reject expired token', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
      });

      const result = await authenticator.validate(token);
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Token expired');
    });

    it('should reject token that is not yet valid', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        nbf: Math.floor(Date.now() / 1000) + 3600, // 1 hour in future
      });

      const result = await authenticator.validate(token);
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Token not yet valid');
    });

    it('should accept valid token', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
      });

      const result = await authenticator.validate(token);
      expect(result.authenticated).toBe(true);
      expect(result.userId).toBe('user-123');
    });

    it('should accept token without expiration', async () => {
      const token = createTestJWT({
        sub: 'user-456',
      });

      const result = await authenticator.validate(token);
      expect(result.authenticated).toBe(true);
      expect(result.userId).toBe('user-456');
    });
  });

  describe('with issuer validation', () => {
    const authWithIssuer = new JWTAuthenticator({
      secret: 'test-secret',
      issuer: 'test-issuer',
    });

    it('should reject token with wrong issuer', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        iss: 'wrong-issuer',
      });

      const result = await authWithIssuer.validate(token);
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Invalid issuer');
    });

    it('should accept token with correct issuer', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        iss: 'test-issuer',
      });

      const result = await authWithIssuer.validate(token);
      expect(result.authenticated).toBe(true);
    });
  });

  describe('with audience validation', () => {
    const authWithAudience = new JWTAuthenticator({
      secret: 'test-secret',
      audience: 'test-audience',
    });

    it('should reject token with wrong audience', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        aud: 'wrong-audience',
      });

      const result = await authWithAudience.validate(token);
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Invalid audience');
    });

    it('should accept token with correct audience', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        aud: 'test-audience',
      });

      const result = await authWithAudience.validate(token);
      expect(result.authenticated).toBe(true);
    });

    it('should accept token with audience in array', async () => {
      const token = createTestJWT({
        sub: 'user-123',
        aud: ['other-audience', 'test-audience'],
      });

      const result = await authWithAudience.validate(token);
      expect(result.authenticated).toBe(true);
    });
  });
});

describe('APIKeyAuthenticator', () => {
  const authenticator = new APIKeyAuthenticator({
    keys: ['key-1', 'key-2', 'key-3'],
  });

  describe('validate', () => {
    it('should reject invalid API key', () => {
      const result = authenticator.validate('invalid-key');
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('Invalid API key');
    });

    it('should accept valid API key', () => {
      const result = authenticator.validate('key-2');
      expect(result.authenticated).toBe(true);
    });
  });

  describe('addKey', () => {
    it('should add a new key', () => {
      authenticator.addKey('key-4');
      const result = authenticator.validate('key-4');
      expect(result.authenticated).toBe(true);
    });
  });

  describe('removeKey', () => {
    it('should remove a key', () => {
      authenticator.addKey('key-to-remove');
      authenticator.removeKey('key-to-remove');
      const result = authenticator.validate('key-to-remove');
      expect(result.authenticated).toBe(false);
    });
  });
});

describe('AuthManager', () => {
  describe('without configuration', () => {
    const manager = new AuthManager({});

    it('should not require auth', () => {
      expect(manager.authRequired).toBe(false);
    });
  });

  describe('with JWT configuration', () => {
    const manager = new AuthManager({
      jwtSecret: 'test-secret',
    });

    it('should require auth', () => {
      expect(manager.authRequired).toBe(true);
    });

    it('should authenticate valid JWT', async () => {
      const token = createTestJWT({ sub: 'user-123' });
      const result = await manager.authenticateJWT(token);
      expect(result.authenticated).toBe(true);
      expect(result.userId).toBe('user-123');
    });

    it('should reject invalid JWT', async () => {
      const result = await manager.authenticateJWT('invalid');
      expect(result.authenticated).toBe(false);
    });

    it('should reject API key auth when not configured', () => {
      const result = manager.authenticateAPIKey('some-key');
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('API key authentication not configured');
    });
  });

  describe('with API key configuration', () => {
    const manager = new AuthManager({
      apiKeys: ['valid-key'],
    });

    it('should require auth', () => {
      expect(manager.authRequired).toBe(true);
    });

    it('should authenticate valid API key', () => {
      const result = manager.authenticateAPIKey('valid-key');
      expect(result.authenticated).toBe(true);
    });

    it('should reject invalid API key', () => {
      const result = manager.authenticateAPIKey('invalid-key');
      expect(result.authenticated).toBe(false);
    });

    it('should reject JWT auth when not configured', async () => {
      const result = await manager.authenticateJWT('some-token');
      expect(result.authenticated).toBe(false);
      expect(result.error).toBe('JWT authentication not configured');
    });
  });

  describe('authenticate method', () => {
    const manager = new AuthManager({
      jwtSecret: 'test-secret',
      apiKeys: ['valid-key'],
    });

    it('should authenticate JWT via generic method', async () => {
      const token = createTestJWT({ sub: 'user-123' });
      const result = await manager.authenticate('jwt', token);
      expect(result.authenticated).toBe(true);
    });

    it('should authenticate API key via generic method', async () => {
      const result = await manager.authenticate('api-key', 'valid-key');
      expect(result.authenticated).toBe(true);
    });
  });
});
