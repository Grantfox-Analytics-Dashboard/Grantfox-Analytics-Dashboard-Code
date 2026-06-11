/**
 * Unit tests for GraphQL mutation and query resolvers.
 *
 * We mock the database, auth service, and validation service so these tests
 * run without any external infrastructure.
 */

// ── Mocks ─────────────────────────────────────────────────────────────────────

jest.mock('../database/connection', () => ({
  db: {
    query: jest.fn(),
    queryOne: jest.fn(),
    cacheGet: jest.fn().mockResolvedValue(null),
    cacheSet: jest.fn().mockResolvedValue(undefined),
  },
  CACHE_TTL: {
    LEDGER_DATA: 30,
    ACCOUNT_STATS: 60,
    ASSET_DATA: 60,
    NETWORK_METRICS: 30,
  },
}));

jest.mock('../services/auth', () => ({
  authService: {
    hashPassword: jest.fn().mockResolvedValue('hashed_password'),
    verifyPassword: jest.fn(),
    generateToken: jest.fn().mockReturnValue('jwt.token.here'),
    generateApiKey: jest.fn().mockReturnValue('sad_testapikey'),
    validateApiKey: jest.fn().mockReturnValue(true),
    extractToken: jest.fn(),
    verifyToken: jest.fn(),
  },
}));

jest.mock('../pubsub', () => ({
  pubsub: { asyncIterator: jest.fn() },
  EVENTS: {
    LEDGER_ADDED: 'LEDGER_ADDED',
    TRANSACTION_ADDED: 'TRANSACTION_ADDED',
    OPERATION_ADDED: 'OPERATION_ADDED',
    NETWORK_METRICS_UPDATED: 'NETWORK_METRICS_UPDATED',
  },
}));

// ── Imports (after mocks) ─────────────────────────────────────────────────────

import { resolvers } from './index';
import { db } from '../database/connection';
import { authService } from '../services/auth';
import { AuthError, NotFoundError } from '../utils/resolver-error';

const mockDb = db as jest.Mocked<typeof db>;
const mockAuth = authService as jest.Mocked<typeof authService>;

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeContext(user: any = null) {
  return {
    user,
    db,
    loaders: {},
    logger: {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      debug: jest.fn(),
    },
    authService,
  };
}

const mockUser = {
  id: 'user-1',
  email: 'alice@example.com',
  name: 'Alice',
  role: 'viewer' as const,
  api_key: 'sad_testapikey',
  created_at: '2024-01-01T00:00:00.000Z',
};

// ── Query.me ──────────────────────────────────────────────────────────────────

describe('Query.me', () => {
  it('returns null when unauthenticated', async () => {
    const result = await resolvers.Query.me(null, null, makeContext(null), null);
    expect(result).toBeNull();
  });

  it('returns the authenticated user', async () => {
    const user = { id: 'user-1', email: 'alice@example.com', role: 'viewer' };
    const result = await resolvers.Query.me(null, null, makeContext(user), null);
    expect(result).toEqual(user);
  });
});

// ── Mutation.register ─────────────────────────────────────────────────────────

describe('Mutation.register', () => {
  const validInput = {
    email: 'bob@example.com',
    password: 'SecurePass1',
    name: 'Bob',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.queryOne.mockResolvedValue(null); // no existing user
    mockDb.queryOne.mockResolvedValueOnce(null);  // first call: duplicate check
    mockDb.queryOne.mockResolvedValueOnce({       // second call: INSERT RETURNING
      ...mockUser,
      id: 'user-2',
      email: validInput.email,
      name: validInput.name,
    });
  });

  it('creates a new user and returns a token', async () => {
    const result = await resolvers.Mutation.register(
      null,
      { input: validInput },
      makeContext(null),
      null
    );

    expect(result).toHaveProperty('token', 'jwt.token.here');
    expect(result).toHaveProperty('user');
    expect(result.user.email).toBe(validInput.email);
  });

  it('throws when email is invalid', async () => {
    await expect(
      resolvers.Mutation.register(
        null,
        { input: { ...validInput, email: 'not-an-email' } },
        makeContext(null),
        null
      )
    ).rejects.toThrow();
  });

  it('throws when password is too weak', async () => {
    await expect(
      resolvers.Mutation.register(
        null,
        { input: { ...validInput, password: 'weak' } },
        makeContext(null),
        null
      )
    ).rejects.toThrow();
  });

  it('throws when user already exists', async () => {
    // Override: duplicate check returns a row
    mockDb.queryOne.mockReset();
    mockDb.queryOne.mockResolvedValueOnce({ id: 'existing-user' });

    await expect(
      resolvers.Mutation.register(
        null,
        { input: validInput },
        makeContext(null),
        null
      )
    ).rejects.toThrow();
  });
});

// ── Mutation.login ────────────────────────────────────────────────────────────

describe('Mutation.login', () => {
  const validInput = { email: mockUser.email, password: 'SecurePass1' };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a token for valid credentials', async () => {
    mockDb.queryOne.mockResolvedValue(mockUser);
    mockAuth.verifyPassword.mockResolvedValue(true);

    const result = await resolvers.Mutation.login(
      null,
      { input: validInput },
      makeContext(null),
      null
    );

    expect(result).toHaveProperty('token', 'jwt.token.here');
    expect(result.user.email).toBe(mockUser.email);
  });

  it('throws AuthError when user is not found', async () => {
    mockDb.queryOne.mockResolvedValue(null);

    await expect(
      resolvers.Mutation.login(null, { input: validInput }, makeContext(null), null)
    ).rejects.toThrow(AuthError);
  });

  it('throws AuthError when password is wrong', async () => {
    mockDb.queryOne.mockResolvedValue(mockUser);
    mockAuth.verifyPassword.mockResolvedValue(false);

    await expect(
      resolvers.Mutation.login(null, { input: validInput }, makeContext(null), null)
    ).rejects.toThrow(AuthError);
  });

  it('throws when email format is invalid', async () => {
    await expect(
      resolvers.Mutation.login(
        null,
        { input: { email: 'bad', password: 'pass' } },
        makeContext(null),
        null
      )
    ).rejects.toThrow();
  });
});

// ── Mutation.generateApiKey ───────────────────────────────────────────────────

describe('Mutation.generateApiKey', () => {
  it('throws AuthError when unauthenticated', async () => {
    await expect(
      resolvers.Mutation.generateApiKey(null, null, makeContext(null), null)
    ).rejects.toThrow(AuthError);
  });

  it('returns a new API key for authenticated user', async () => {
    mockDb.query.mockResolvedValue([]);

    const result = await resolvers.Mutation.generateApiKey(
      null,
      null,
      makeContext({ id: 'user-1', email: 'alice@example.com', role: 'viewer' }),
      null
    );

    expect(result).toHaveProperty('apiKey', 'sad_testapikey');
    expect(mockDb.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET api_key'),
      ['sad_testapikey', 'user-1']
    );
  });
});

// ── Mutation.revokeApiKey ─────────────────────────────────────────────────────

describe('Mutation.revokeApiKey', () => {
  it('throws AuthError when unauthenticated', async () => {
    await expect(
      resolvers.Mutation.revokeApiKey(null, null, makeContext(null), null)
    ).rejects.toThrow(AuthError);
  });

  it('nulls the api_key for authenticated user and returns true', async () => {
    mockDb.query.mockResolvedValue([]);

    const result = await resolvers.Mutation.revokeApiKey(
      null,
      null,
      makeContext({ id: 'user-1', email: 'alice@example.com', role: 'viewer' }),
      null
    );

    expect(result).toBe(true);
    expect(mockDb.query).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE users SET api_key = NULL'),
      ['user-1']
    );
  });
});

// ── Subscription shapes ───────────────────────────────────────────────────────

describe('Subscription resolvers', () => {
  it('ledgerAdded resolve returns payload.ledgerAdded', () => {
    const payload = { ledgerAdded: { sequence: 1 } };
    expect(resolvers.Subscription.ledgerAdded.resolve(payload)).toEqual({ sequence: 1 });
  });

  it('transactionAdded resolve returns payload.transactionAdded', () => {
    const payload = { transactionAdded: { hash: 'abc' } };
    expect(resolvers.Subscription.transactionAdded.resolve(payload)).toEqual({ hash: 'abc' });
  });

  it('networkMetricsUpdated resolve returns payload.networkMetricsUpdated', () => {
    const payload = { networkMetricsUpdated: { timestamp: '2024-01-01T00:00:00Z' } };
    expect(resolvers.Subscription.networkMetricsUpdated.resolve(payload)).toEqual({
      timestamp: '2024-01-01T00:00:00Z',
    });
  });
});
