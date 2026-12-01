import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { AdminUser } from '../models/AdminUser.js';
import { loginInput } from '../validation/schemas.js';
import { HttpError } from '../utils/http.js';
import { SESSION_COOKIE, requireAuth, sessionCookieOptions, signSession } from '../middleware/auth.js';
import { env } from '../config/env.js';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please try again in 15 minutes.' },
});

// Pre-computed hash so unknown emails take the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', 10);

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = loginInput.parse(req.body);
  const user = await AdminUser.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Incorrect email or password');

  user.lastLoginAt = new Date();
  await user.save();

  res.cookie(SESSION_COOKIE, signSession(String(user._id)), sessionCookieOptions());
  res.json({ user: { id: String(user._id), email: user.email, name: user.name, role: user.role } });
});

authRouter.post('/logout', (_req, res) => {
  const { maxAge: _maxAge, ...opts } = sessionCookieOptions();
  res.clearCookie(SESSION_COOKIE, opts);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.admin });
});
