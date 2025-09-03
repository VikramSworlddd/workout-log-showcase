import db from './db.js';

console.log('Running migrations...');

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);

// Create exercises table
db.exec(`
  CREATE TABLE IF NOT EXISTS exercises (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL
  )
`);

// Create workouts table
db.exec(`
  CREATE TABLE IF NOT EXISTS workouts (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

// Create sets table
db.exec(`
  CREATE TABLE IF NOT EXISTS sets (
    id TEXT PRIMARY KEY,
    workout_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    set_number INTEGER NOT NULL,
    reps INTEGER NOT NULL,
    weight REAL,
    notes TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id)
  )
`);

// Create indexes (idempotent with IF NOT EXISTS)
db.exec(`CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_workouts_updated_at ON workouts(updated_at)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_sets_workout_id ON sets(workout_id)`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_sets_exercise_id ON sets(exercise_id)`);

console.log('Migrations complete!');
process.exit(0);

