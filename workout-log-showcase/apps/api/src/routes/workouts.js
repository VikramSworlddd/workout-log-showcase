import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Validation schemas
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const createWorkoutSchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD format'),
  notes: z.string().max(500).optional().nullable()
});

const updateWorkoutSchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD format').optional(),
  notes: z.string().max(500).optional().nullable()
});

const idParamSchema = z.object({
  id: z.string().uuid('Invalid workout ID')
});

const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).default('1')
});

const PAGE_SIZE = 10;

// Helper to convert exercise name to title case
function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

// GET /api/workouts
router.get('/', (req, res, next) => {
  try {
    const { page } = paginationSchema.parse(req.query);
    const offset = (page - 1) * PAGE_SIZE;

    const workouts = db.prepare(`
      SELECT id, date, notes, created_at, updated_at
      FROM workouts
      ORDER BY date DESC, created_at DESC
      LIMIT ? OFFSET ?
    `).all(PAGE_SIZE, offset);

    const totalCount = db.prepare('SELECT COUNT(*) as count FROM workouts').get();
    const totalPages = Math.ceil(totalCount.count / PAGE_SIZE);

    // Add set count and exercise summary to each workout
    const enriched = workouts.map(w => {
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
      workouts: enriched,
      pagination: {
        page,
        pageSize: PAGE_SIZE,
        totalCount: totalCount.count,
        totalPages
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// POST /api/workouts
router.post('/', (req, res, next) => {
  try {
    const { date, notes } = createWorkoutSchema.parse(req.body);

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO workouts (id, date, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, date, notes || null, now, now);

    const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);

    res.status(201).json({ workout });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// GET /api/workouts/:id
router.get('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
    if (!workout) {
      return next(new AppError('Workout not found', 404, 'NOT_FOUND'));
    }

    // Get sets with exercise info
    const sets = db.prepare(`
      SELECT 
        s.id, s.exercise_id, s.set_number, s.reps, s.weight, s.notes, s.created_at,
        e.name as exercise_name
      FROM sets s
      JOIN exercises e ON s.exercise_id = e.id
      WHERE s.workout_id = ?
      ORDER BY s.set_number ASC
    `).all(id);

    // Format sets with title case exercise names
    const formattedSets = sets.map(s => ({
      ...s,
      exerciseDisplayName: toTitleCase(s.exercise_name)
    }));

    // Calculate summary
    const uniqueExercises = [...new Set(sets.map(s => s.exercise_name))];
    const totalVolume = sets.reduce((sum, s) => {
      if (s.weight) {
        return sum + (s.reps * s.weight);
      }
      return sum;
    }, 0);

    res.json({
      workout,
      sets: formattedSets,
      summary: {
        totalSets: sets.length,
        uniqueExercises: uniqueExercises.length,
        estimatedVolume: Math.round(totalVolume)
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// PUT /api/workouts/:id
router.put('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const updates = updateWorkoutSchema.parse(req.body);

    const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
    if (!workout) {
      return next(new AppError('Workout not found', 404, 'NOT_FOUND'));
    }

    const now = new Date().toISOString();
    const newDate = updates.date ?? workout.date;
    const newNotes = updates.notes !== undefined ? updates.notes : workout.notes;

    db.prepare(`
      UPDATE workouts 
      SET date = ?, notes = ?, updated_at = ?
      WHERE id = ?
    `).run(newDate, newNotes, now, id);

    const updated = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);

    res.json({ workout: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// DELETE /api/workouts/:id
router.delete('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    const workout = db.prepare('SELECT * FROM workouts WHERE id = ?').get(id);
    if (!workout) {
      return next(new AppError('Workout not found', 404, 'NOT_FOUND'));
    }

    // CASCADE will delete associated sets
    db.prepare('DELETE FROM workouts WHERE id = ?').run(id);

    res.json({ message: 'Workout deleted successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// POST /api/workouts/:id/sets
router.post('/:id/sets', (req, res, next) => {
  try {
    const { id: workoutId } = idParamSchema.parse(req.params);

    const setSchema = z.object({
      exercise_id: z.string().uuid('Invalid exercise ID'),
      reps: z.number().int().min(1, 'Reps must be at least 1'),
      weight: z.number().min(0).optional().nullable(),
      notes: z.string().max(200).optional().nullable()
    });

    const { exercise_id, reps, weight, notes } = setSchema.parse(req.body);

    // Check workout exists
    const workout = db.prepare('SELECT id FROM workouts WHERE id = ?').get(workoutId);
    if (!workout) {
      return next(new AppError('Workout not found', 404, 'NOT_FOUND'));
    }

    // Check exercise exists
    const exercise = db.prepare('SELECT id, name FROM exercises WHERE id = ?').get(exercise_id);
    if (!exercise) {
      return next(new AppError('Exercise not found', 404, 'NOT_FOUND'));
    }

    // Auto-increment set number
    const maxSet = db.prepare('SELECT MAX(set_number) as max FROM sets WHERE workout_id = ?').get(workoutId);
    const setNumber = (maxSet?.max || 0) + 1;

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO sets (id, workout_id, exercise_id, set_number, reps, weight, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, workoutId, exercise_id, setNumber, reps, weight ?? null, notes ?? null, now);

    // Update workout updated_at
    db.prepare('UPDATE workouts SET updated_at = ? WHERE id = ?').run(now, workoutId);

    const newSet = db.prepare(`
      SELECT s.*, e.name as exercise_name
      FROM sets s
      JOIN exercises e ON s.exercise_id = e.id
      WHERE s.id = ?
    `).get(id);

    res.status(201).json({
      set: {
        ...newSet,
        exerciseDisplayName: toTitleCase(newSet.exercise_name)
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

export default router;

