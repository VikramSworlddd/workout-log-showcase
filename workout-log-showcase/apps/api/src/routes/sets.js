import { Router } from 'express';
import { z } from 'zod';
import db from '../db/db.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Validation schemas
const idParamSchema = z.object({
  id: z.string().uuid('Invalid set ID')
});

const updateSetSchema = z.object({
  exercise_id: z.string().uuid('Invalid exercise ID').optional(),
  reps: z.number().int().min(1, 'Reps must be at least 1').optional(),
  weight: z.number().min(0).optional().nullable(),
  notes: z.string().max(200).optional().nullable()
});

// Helper to convert to title case
function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

// PUT /api/sets/:id
router.put('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);
    const updates = updateSetSchema.parse(req.body);

    // Check set exists
    const set = db.prepare('SELECT * FROM sets WHERE id = ?').get(id);
    if (!set) {
      return next(new AppError('Set not found', 404, 'NOT_FOUND'));
    }

    // If changing exercise, verify it exists
    if (updates.exercise_id) {
      const exercise = db.prepare('SELECT id FROM exercises WHERE id = ?').get(updates.exercise_id);
      if (!exercise) {
        return next(new AppError('Exercise not found', 404, 'NOT_FOUND'));
      }
    }

    const newExerciseId = updates.exercise_id ?? set.exercise_id;
    const newReps = updates.reps ?? set.reps;
    const newWeight = updates.weight !== undefined ? updates.weight : set.weight;
    const newNotes = updates.notes !== undefined ? updates.notes : set.notes;

    db.prepare(`
      UPDATE sets 
      SET exercise_id = ?, reps = ?, weight = ?, notes = ?
      WHERE id = ?
    `).run(newExerciseId, newReps, newWeight, newNotes, id);

    // Update workout updated_at
    const now = new Date().toISOString();
    db.prepare('UPDATE workouts SET updated_at = ? WHERE id = ?').run(now, set.workout_id);

    const updated = db.prepare(`
      SELECT s.*, e.name as exercise_name
      FROM sets s
      JOIN exercises e ON s.exercise_id = e.id
      WHERE s.id = ?
    `).get(id);

    res.json({
      set: {
        ...updated,
        exerciseDisplayName: toTitleCase(updated.exercise_name)
      }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

// DELETE /api/sets/:id
router.delete('/:id', (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    // Check set exists
    const set = db.prepare('SELECT * FROM sets WHERE id = ?').get(id);
    if (!set) {
      return next(new AppError('Set not found', 404, 'NOT_FOUND'));
    }

    db.prepare('DELETE FROM sets WHERE id = ?').run(id);

    // Update workout updated_at
    const now = new Date().toISOString();
    db.prepare('UPDATE workouts SET updated_at = ? WHERE id = ?').run(now, set.workout_id);

    res.json({ message: 'Set deleted successfully' });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return next(new AppError(err.errors[0].message, 400, 'VALIDATION_ERROR'));
    }
    next(err);
  }
});

export default router;

