import type { Logger } from 'pino';

export interface AuthResult {
  authenticated: boolean;
  userId?: string;
  error?: string;
}

export interface JWTAuthenticatorOptions {
  secret: string;
  issuer?: string;
  audience?: string;
  algorithms?: string[];
}

/**
 * JWT-based authenticator.
 * In production, use jose library for proper JWT validation.
 */
export class JWTAuthenticator {
  private secretKey: string;
  private issuer?: string;
  private audience?: string;

  constructor(options: JWTAuthenticatorOptions) {
    this.secretKey = options.secret;
    this.issuer = options.issuer;
    this.audience = options.audience;
  }

  /** Get the secret for external use (e.g., jose library) */
  get secret(): string {
    return this.secretKey;
  }

  async validate(token: string): Promise<AuthResult> {
    try {
      // Simple JWT validation (for production use jose library)
      const parts = token.split('.');
      const payloadPart = parts[1];
      if (parts.length !== 3 || payloadPart === undefined) {
        return { authenticated: false, error: 'Invalid token format' };
      }

      const payload = this.decodePayload(payloadPart);
      if (!payload) {
        return { authenticated: false, error: 'Invalid token payload' };
      }

      // Check expiration
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        return { authenticated: false, error: 'Token expired' };
      }

      // Check not before
      if (payload.nbf && Date.now() < payload.nbf * 1000) {
        return { authenticated: false, error: 'Token not yet valid' };
      }

      // Check issuer
      if (this.issuer && payload.iss !== this.issuer) {
        return { authenticated: false, error: 'Invalid issuer' };
      }

      // Check audience
      if (this.audience) {
        const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
        if (!audiences.includes(this.audience)) {
          return { authenticated: false, error: 'Invalid audience' };
        }
      }

      return {
        authenticated: true,
        userId: payload.sub,
      };
    } catch {
      return { authenticated: false, error: 'Token validation failed' };
    }
  }

  private decodePayload(encoded: string): JWTPayload | null {
    try {
      const decoded = Buffer.from(encoded, 'base64url').toString('utf8');
      return JSON.parse(decoded);
    } catch {
      return null;
    }
  }
}

interface JWTPayload {
  sub?: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  nbf?: number;
  iat?: number;
  [key: string]: unknown;
}

export interface APIKeyAuthenticatorOptions {
  keys: string[];
}

/**
 * API key authenticator.
 * Validates requests against a list of valid API keys.
 */
export class APIKeyAuthenticator {
  private keys: Set<string>;

  constructor(options: APIKeyAuthenticatorOptions) {
    this.keys = new Set(options.keys);
  }

  validate(apiKey: string): AuthResult {
    if (this.keys.has(apiKey)) {
      return { authenticated: true };
    }
    return { authenticated: false, error: 'Invalid API key' };
  }

  addKey(key: string): void {
    this.keys.add(key);
  }

  removeKey(key: string): void {
    this.keys.delete(key);
  }
}

export interface AuthManagerOptions {
  jwtSecret?: string;
  jwtIssuer?: string;
  jwtAudience?: string;
  apiKeys?: string[];
  logger?: Logger;
}

/**
 * Authentication manager that supports both JWT and API key authentication.
 */
export class AuthManager {
  private jwtAuth?: JWTAuthenticator;
  private apiKeyAuth?: APIKeyAuthenticator;
  private logger?: Logger;
  private requireAuth: boolean;

  constructor(options: AuthManagerOptions) {
    this.logger = options.logger?.child({ component: 'AuthManager' });

    if (options.jwtSecret) {
      this.jwtAuth = new JWTAuthenticator({
        secret: options.jwtSecret,
        issuer: options.jwtIssuer,
        audience: options.jwtAudience,
      });
    }

    if (options.apiKeys && options.apiKeys.length > 0) {
      this.apiKeyAuth = new APIKeyAuthenticator({ keys: options.apiKeys });
    }

    this.requireAuth = !!(this.jwtAuth || this.apiKeyAuth);
  }

  get authRequired(): boolean {
    return this.requireAuth;
  }

  async authenticateJWT(token: string): Promise<AuthResult> {
    if (!this.jwtAuth) {
      return { authenticated: false, error: 'JWT authentication not configured' };
    }

    const result = await this.jwtAuth.validate(token);
    if (!result.authenticated) {
      this.logger?.debug({ error: result.error }, 'JWT authentication failed');
    }
    return result;
  }

  authenticateAPIKey(apiKey: string): AuthResult {
    if (!this.apiKeyAuth) {
      return { authenticated: false, error: 'API key authentication not configured' };
    }

    const result = this.apiKeyAuth.validate(apiKey);
    if (!result.authenticated) {
      this.logger?.debug({ error: result.error }, 'API key authentication failed');
    }
    return result;
  }

  async authenticate(authType: 'jwt' | 'api-key', credential: string): Promise<AuthResult> {
    if (authType === 'jwt') {
      return this.authenticateJWT(credential);
    } else if (authType === 'api-key') {
      return this.authenticateAPIKey(credential);
    }
    return { authenticated: false, error: 'Unknown auth type' };
  }
}

export function createAuthManager(options: AuthManagerOptions): AuthManager {
  return new AuthManager(options);
}
