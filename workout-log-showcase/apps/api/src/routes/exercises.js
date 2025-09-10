import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/db.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Validation schemas
const createExerciseSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long')
});

const updateExerciseSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long')
});

const idParamSchema = z.object({
  id: z.string().uuid('Invalid exercise ID')
});

// Helper to convert to title case
function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

// GET /api/exercises
router.get('/', (req, res) => {
  const exercises = db.prepare(`
    SELECT id, name, created_at 
    FROM exercises 
    ORDER BY name ASC
  `).all();

  // Return with display names in title case
  const formatted = exercises.map(e => ({
    ...e,
    displayName: toTitleCase(e.name)
  }));

  res.json({ exercises: formatted });
});

// POST /api/exercises
router.post('/', (req, res, next) => {
  try {
    const { name } = createExerciseSchema.parse(req.body);
    const normalizedName = name.toLowerCase().trim();

    // Check for duplicate
    const existing = db.prepare('SELECT id FROM exercises WHERE name = ?').get(normalizedName);
    if (existing) {
      return next(new AppError('Exercise with this name already exists', 409, 'DUPLICATE'));
    }

    const id = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO exercises (id, name, created_at)
      VALUES (?, ?, ?)
    `).run(id, normalizedName, now);

    res.status(201).json({
      exercise: {
        id,
        name: normalizedName,
        displayName: toTitleCase(normalizedName),
        created_at: now
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// PUT /api/exercises/:id
router.put('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const { name } = updateExerciseSchema.parse(req.body);
    const normalizedName = name.toLowerCase().trim();

    // Check exercise exists
    const exercise = db.prepare('SELECT id FROM exercises WHERE id = ?').get(id);
    if (!exercise) {
      return next(new AppError('Exercise not found', 404, 'NOT_FOUND'));
    }

    // Check for duplicate name (excluding current)
    const duplicate = db.prepare('SELECT id FROM exercises WHERE name = ? AND id != ?').get(normalizedName, id);
    if (duplicate) {
      return next(new AppError('Exercise with this name already exists', 409, 'DUPLICATE'));
    }

    db.prepare('UPDATE exercises SET name = ? WHERE id = ?').run(normalizedName, id);

    const updated = db.prepare('SELECT id, name, created_at FROM exercises WHERE id = ?').get(id);

    res.json({
      exercise: {
        ...updated,
        displayName: toTitleCase(updated.name)
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// DELETE /api/exercises/:id
router.delete('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    // Check exercise exists
    const exercise = db.prepare('SELECT id, name FROM exercises WHERE id = ?').get(id);
    if (!exercise) {
      return next(new AppError('Exercise not found', 404, 'NOT_FOUND'));
    }

    // Check if referenced by any sets
    const setCount = db.prepare('SELECT COUNT(*) as count FROM sets WHERE exercise_id = ?').get(id);
    if (setCount.count > 0) {
      return next(new AppError(
        `Cannot delete "${toTitleCase(exercise.name)}" because it is used in ${setCount.count} set(s). Remove those sets first.`,
        409,
        'EXERCISE_IN_USE'
      ));
    }

    db.prepare('DELETE FROM exercises WHERE id = ?').run(id);

    res.json({ message: 'Exercise deleted successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// GET /api/exercises/:id/history
router.get('/:id/history', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    // Check exercise exists
    const exercise = db.prepare('SELECT id, name FROM exercises WHERE id = ?').get(id);
    if (!exercise) {
      return next(new AppError('Exercise not found', 404, 'NOT_FOUND'));
    }

    // Get all sets for this exercise with workout date
    const sets = db.prepare(`
      SELECT 
        s.id, s.reps, s.weight, s.notes, s.created_at,
        w.date as workout_date
      FROM sets s
      JOIN workouts w ON s.workout_id = w.id
      WHERE s.exercise_id = ?
      ORDER BY w.date DESC, s.set_number ASC
    `).all(id);

    // Calculate best set (max weight)
    const bestWeight = db.prepare(`
      SELECT MAX(weight) as max_weight
      FROM sets
      WHERE exercise_id = ? AND weight IS NOT NULL
    `).get(id);

    // Best reps at max weight
    let bestRepsAtMaxWeight = null;
    if (bestWeight?.max_weight) {
      const best = db.prepare(`
        SELECT MAX(reps) as max_reps
        FROM sets
        WHERE exercise_id = ? AND weight = ?
      `).get(id, bestWeight.max_weight);
      bestRepsAtMaxWeight = best?.max_reps;
    }

    res.json({
      exercise: {
        id: exercise.id,
        name: exercise.name,
        displayName: toTitleCase(exercise.name)
      },
      sets,
      stats: {
        bestWeight: bestWeight?.max_weight || null,
        bestRepsAtMaxWeight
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

