import express from 'express';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

import { errorHandler } from './middleware/errorHandler.js';
import { authMiddleware } from './middleware/auth.js';
import { mutationGuard } from './middleware/mutationGuard.js';
import authRoutes from './routes/auth.js';
import exerciseRoutes from './routes/exercises.js';
import workoutRoutes from './routes/workouts.js';
import setRoutes from './routes/sets.js';
import metricsRoutes from './routes/metrics.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4004;

// Middleware
app.use(express.json());
app.use(cookieParser());

// Mutation guard for POST/PUT/DELETE
app.use(mutationGuard);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/exercises', authMiddleware, exerciseRoutes);
app.use('/api/workouts', authMiddleware, workoutRoutes);
app.use('/api/sets', authMiddleware, setRoutes);
app.use('/api/metrics', authMiddleware, metricsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

