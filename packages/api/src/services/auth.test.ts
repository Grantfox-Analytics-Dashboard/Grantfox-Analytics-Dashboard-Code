/**
 * Unit tests for AuthService
 *
 * Covers password hashing, JWT generation/verification, API key
 * generation/validation, token extraction, and role permissions.
 */

import { AuthService } from './auth';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService('test-secret-at-least-32-characters-long');
  });

  // ── Password hashing ───────────────────────────────────────────────────────

  describe('hashPassword / verifyPassword', () => {
    it('hashes a password and verifies it correctly', async () => {
      const hash = await service.hashPassword('MySecureP@ssw0rd');
      expect(hash).not.toBe('MySecureP@ssw0rd');
      await expect(service.verifyPassword('MySecureP@ssw0rd', hash)).resolves.toBe(true);
    });

    it('returns false for a wrong password', async () => {
      const hash = await service.hashPassword('correct');
      await expect(service.verifyPassword('wrong', hash)).resolves.toBe(false);
    });

    it('produces a different hash each call (bcrypt salting)', async () => {
      const h1 = await service.hashPassword('same');
      const h2 = await service.hashPassword('same');
      expect(h1).not.toBe(h2);
    });
  });

  // ── JWT generation & verification ─────────────────────────────────────────

  describe('generateToken / verifyToken', () => {
    const user = {
      id: 'u-1',
      email: 'alice@example.com',
      name: 'Alice',
      role: 'user' as const,
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    it('generates a token and verifies it successfully', () => {
      const token = service.generateToken(user);
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // valid JWT shape

      const payload = service.verifyToken(token);
      expect(payload).not.toBeNull();
      expect(payload!.userId).toBe('u-1');
      expect(payload!.email).toBe('alice@example.com');
      expect(payload!.role).toBe('user');
    });

    it('returns null for a tampered token', () => {
      const token = service.generateToken(user);
      const tampered = token.slice(0, -5) + 'XXXXX';
      expect(service.verifyToken(tampered)).toBeNull();
    });

    it('returns null for an empty string', () => {
      expect(service.verifyToken('')).toBeNull();
    });

    it('returns null for a token signed with a different secret', () => {
      const otherService = new AuthService('completely-different-secret-32chars');
      const token = otherService.generateToken(user);
      expect(service.verifyToken(token)).toBeNull();
    });
  });

  // ── extractToken ──────────────────────────────────────────────────────────

  describe('extractToken', () => {
    it('extracts the token from a valid Bearer header', () => {
      expect(service.extractToken('Bearer my.jwt.token')).toBe('my.jwt.token');
    });

    it('returns null when there is no header', () => {
      expect(service.extractToken(undefined)).toBeNull();
    });

    it('returns null for a non-Bearer scheme', () => {
      expect(service.extractToken('Basic dXNlcjpwYXNz')).toBeNull();
    });

    it('returns null for a malformed header', () => {
      expect(service.extractToken('Bearertoken')).toBeNull();
    });
  });

  // ── API key generation & validation ───────────────────────────────────────

  describe('generateApiKey / validateApiKey', () => {
    it('generates keys with the expected prefix', () => {
      const key = service.generateApiKey();
      expect(key).toMatch(/^sad_/);
    });

    it('generates unique keys on each call', () => {
      const keys = new Set(Array.from({ length: 10 }, () => service.generateApiKey()));
      expect(keys.size).toBe(10);
    });

    it('validates a generated key', () => {
      const key = service.generateApiKey();
      expect(service.validateApiKey(key)).toBe(true);
    });

    it('rejects a key with a wrong prefix', () => {
      expect(service.validateApiKey('bad_abc123')).toBe(false);
    });

    it('rejects an empty string', () => {
      expect(service.validateApiKey('')).toBe(false);
    });

    it('rejects a key that is only the prefix', () => {
      expect(service.validateApiKey('sad_')).toBe(false);
    });
  });

  // ── Role-based permission checks ──────────────────────────────────────────

  describe('hasPermission', () => {
    it('viewer has viewer-level permissions', () => {
      expect(service.hasPermission('viewer', 'viewer')).toBe(true);
    });

    it('viewer does not have user-level permissions', () => {
      expect(service.hasPermission('viewer', 'user')).toBe(false);
    });

    it('user has viewer-level permissions (higher rank satisfies lower)', () => {
      expect(service.hasPermission('user', 'viewer')).toBe(true);
    });

    it('admin has all permission levels', () => {
      expect(service.hasPermission('admin', 'viewer')).toBe(true);
      expect(service.hasPermission('admin', 'user')).toBe(true);
      expect(service.hasPermission('admin', 'admin')).toBe(true);
    });

    it('unknown role has no permissions', () => {
      expect(service.hasPermission('unknown', 'viewer')).toBe(false);
    });
  });
});
