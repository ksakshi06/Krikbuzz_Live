import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const AUTH_COOKIE_NAME = 'krikbuzz_token';
const SALT_ROUNDS = 10;

function getJwtSecret() {
  if (!env.jwtSecret) {
    const err = new Error('JWT_SECRET is not configured on the server');
    err.statusCode = 500;
    throw err;
  }
  return env.jwtSecret;
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signToken(user, options = {}) {
  const payload = {
    sub: user.id || user._id?.toString(),
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: options.expiresIn || '7d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: env.isProduction ? 'strict' : 'lax',
    secure: env.isProduction,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export function toSafeUser(user) {
  if (!user) return null;
  if (typeof user.toSafeObject === 'function') {
    return user.toSafeObject();
  }
  return {
    id: user._id ? user._id.toString() : user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}
