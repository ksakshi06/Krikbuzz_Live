import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  signToken,
  toSafeUser,
  verifyPassword,
  verifyToken,
} from '../src/services/authService.js';
import { authenticate, requireRole } from '../src/middleware/authMiddleware.js';

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
}

describe('authService', () => {
  it('hashes passwords securely and verifies matches / rejects invalid password', async () => {
    const hash = await hashPassword('supersecret');
    assert.notEqual(hash, 'supersecret');
    assert.equal(await verifyPassword('supersecret', hash), true);
    assert.equal(await verifyPassword('wrongpassword', hash), false);
  });

  it('never exposes passwordHash in toSafeUser', () => {
    const safe = toSafeUser({
      id: '123',
      name: 'Test Fan',
      email: 'fan@example.com',
      role: 'FAN',
      passwordHash: '$2a$10$hiddenhash',
    });
    assert.equal('passwordHash' in safe, false);
    assert.equal(safe.email, 'fan@example.com');
    assert.equal(safe.role, 'FAN');
  });

  it('signs and verifies valid JWT and rejects expired JWT', () => {
    const token = signToken({ id: 'u1', email: 'fan@example.com', role: 'FAN' });
    const decoded = verifyToken(token);
    assert.equal(decoded.sub, 'u1');
    assert.equal(decoded.role, 'FAN');

    const expired = signToken(
      { id: 'u1', email: 'fan@example.com', role: 'FAN' },
      { expiresIn: -1 }
    );
    assert.throws(() => verifyToken(expired));
  });
});

describe('authMiddleware', () => {
  it('rejects missing JWT with 401', () => {
    const req = { cookies: {}, headers: {} };
    const res = mockRes();
    let called = false;
    authenticate(req, res, () => {
      called = true;
    });
    assert.equal(called, false);
    assert.equal(res.statusCode, 401);
  });

  it('rejects invalid JWT with 401', () => {
    const req = { cookies: { krikbuzz_token: 'not-a-valid-jwt' }, headers: {} };
    const res = mockRes();
    let called = false;
    authenticate(req, res, () => {
      called = true;
    });
    assert.equal(called, false);
    assert.equal(res.statusCode, 401);
  });

  it('rejects expired JWT with 401', () => {
    const expired = signToken(
      { id: 'u1', email: 'fan@example.com', role: 'FAN' },
      { expiresIn: -1 }
    );
    const req = { cookies: { krikbuzz_token: expired }, headers: {} };
    const res = mockRes();
    let called = false;
    authenticate(req, res, () => {
      called = true;
    });
    assert.equal(called, false);
    assert.equal(res.statusCode, 401);
    assert.match(res.body.error, /expired/i);
  });

  it('denies FAN access to ADMIN route with 403 and allows ADMIN', () => {
    const guard = requireRole('ADMIN');

    const fanReq = { user: { id: 'u1', role: 'FAN' } };
    const fanRes = mockRes();
    let fanNext = false;
    guard(fanReq, fanRes, () => {
      fanNext = true;
    });
    assert.equal(fanNext, false);
    assert.equal(fanRes.statusCode, 403);

    const adminReq = { user: { id: 'u2', role: 'ADMIN' } };
    const adminRes = mockRes();
    let adminNext = false;
    guard(adminReq, adminRes, () => {
      adminNext = true;
    });
    assert.equal(adminNext, true);
  });
});
