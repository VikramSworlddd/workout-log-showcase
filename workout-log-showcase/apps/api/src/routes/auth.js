import { Router } from 'express';
import bcrypt from 'bcrypt';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import db from '../db/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { 
  authMiddleware, 
  generateToken, 
  setAuthCookie, 
  clearAuthCookie 
} from '../middleware/auth.js';

const router = Router();

// Rate limiting for login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window
  message: { error: { message: 'Too many login attempts, try again later', code: 'RATE_LIMITED' } }
});

// Validation schema
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
});

// POST /api/auth/login
router.post('/login', loginLimiter, (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email);

    if (!user) {
      return next(new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    const validPassword = bcrypt.compareSync(password, user.password_hash);

    if (!validPassword) {
      return next(new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    const token = generateToken(user.id, user.email);
    setAuthCookie(res, token);

    res.json({
      user: {
        id: user.id,
        email: user.email
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully' });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  res.json({
    user: {
      id: req.user.userId,
      email: req.user.email
    }
  });
});

export default router;

