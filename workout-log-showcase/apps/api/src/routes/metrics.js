import { Router } from 'express';
import { z } from 'zod';
import db from '../db/db.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Helper to convert to title case
function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

// GET /api/metrics/dashboard
router.get('/dashboard', (req, res, next) => {
  try {
    const monthSchema = z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM format').optional()
    });

    const { month } = monthSchema.parse(req.query);

    // Default to current month
    const targetMonth = month || new Date().toISOString().slice(0, 7);
    const monthStart = `${targetMonth}-01`;
    const monthEnd = `${targetMonth}-31`;

    // Workouts this month
    const workoutsThisMonth = db.prepare(`
      SELECT COUNT(*) as count
      FROM workouts
      WHERE date >= ? AND date <= ?
    `).get(monthStart, monthEnd);

    // Sets this month
    const setsThisMonth = db.prepare(`
      SELECT COUNT(*) as count
      FROM sets s
      JOIN workouts w ON s.workout_id = w.id
      WHERE w.date >= ? AND w.date <= ?
    `).get(monthStart, monthEnd);

    // Most trained exercise this month
    const topExercise = db.prepare(`
      SELECT e.id, e.name, COUNT(s.id) as set_count
      FROM sets s
      JOIN workouts w ON s.workout_id = w.id
      JOIN exercises e ON s.exercise_id = e.id
      WHERE w.date >= ? AND w.date <= ?
      GROUP BY e.id
      ORDER BY set_count DESC
      LIMIT 1
    `).get(monthStart, monthEnd);

    // Recent workouts (latest 5)
    const recentWorkouts = db.prepare(`
      SELECT id, date, notes, created_at, updated_at
      FROM workouts
      ORDER BY date DESC, created_at DESC
      LIMIT 5
    `).all();

    // Add set count to each recent workout
    const enrichedRecent = recentWorkouts.map(w => {
      const setCount = db.prepare('SELECT COUNT(*) as count FROM sets WHERE workout_id = ?').get(w.id);
      const exercises = db.prepare(`
        SELECT DISTINCT e.name
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.workout_id = ?
      `).all(w.id);

      return {
        ...w,
        setCount: setCount.count,
        exercises: exercises.map(e => toTitleCase(e.name))
      };
    });

    res.json({
      month: targetMonth,
      workoutsThisMonth: workoutsThisMonth.count,
      setsThisMonth: setsThisMonth.count,
      topExercise: topExercise ? {
        id: topExercise.id,
        name: topExercise.name,
        displayName: toTitleCase(topExercise.name),
        setCount: topExercise.set_count
      } : null,
      recentWorkouts: enrichedRecent
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

export default router;

