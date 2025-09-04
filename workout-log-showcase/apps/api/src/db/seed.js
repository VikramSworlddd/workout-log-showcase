import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import db from './db.js';
import dotenv from 'dotenv';

dotenv.config();

console.log('Seeding database...');

const now = new Date().toISOString();

// Seed admin user
const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);

if (!existingUser) {
  const passwordHash = bcrypt.hashSync(adminPassword, 10);
  db.prepare(`
    INSERT INTO users (id, email, password_hash, created_at)
    VALUES (?, ?, ?, ?)
  `).run(uuidv4(), adminEmail, passwordHash, now);
  console.log(`Created admin user: ${adminEmail}`);
} else {
  console.log('Admin user already exists');
}

// Seed exercises
const exercises = [
  'bench press',
  'squat',
  'deadlift',
  'overhead press',
  'barbell row',
  'pull-up',
  'push-up',
  'dumbbell curl',
  'tricep extension',
  'leg press',
  'romanian deadlift',
  'lateral raise'
];

const exerciseIds = {};

for (const name of exercises) {
  const existing = db.prepare('SELECT id FROM exercises WHERE name = ?').get(name);
  if (!existing) {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO exercises (id, name, created_at)
      VALUES (?, ?, ?)
    `).run(id, name, now);
    exerciseIds[name] = id;
    console.log(`Created exercise: ${name}`);
  } else {
    exerciseIds[name] = existing.id;
  }
}

// Get all exercise IDs for workout generation
const allExercises = db.prepare('SELECT id, name FROM exercises').all();
const exerciseList = allExercises.map(e => ({ id: e.id, name: e.name }));

// Seed workouts and sets
const existingWorkouts = db.prepare('SELECT COUNT(*) as count FROM workouts').get();

if (existingWorkouts.count === 0) {
  // Generate 18 workouts over the last 8 weeks
  const workoutData = [];
  const today = new Date();
  
  for (let i = 0; i < 18; i++) {
    const daysAgo = Math.floor(Math.random() * 56); // 8 weeks = 56 days
    const workoutDate = new Date(today);
    workoutDate.setDate(workoutDate.getDate() - daysAgo);
    
    const dateStr = workoutDate.toISOString().split('T')[0];
    const workoutId = uuidv4();
    const notes = i % 3 === 0 ? 'Good session!' : null;
    
    db.prepare(`
      INSERT INTO workouts (id, date, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(workoutId, dateStr, notes, now, now);
    
    workoutData.push({ id: workoutId, date: dateStr });
  }
  
  console.log(`Created ${workoutData.length} workouts`);
  
  // Generate ~140 sets distributed across workouts
  let totalSets = 0;
  
  for (const workout of workoutData) {
    // Each workout has 6-10 sets
    const numSets = 6 + Math.floor(Math.random() * 5);
    
    // Pick 2-4 exercises for this workout
    const numExercises = 2 + Math.floor(Math.random() * 3);
    const shuffled = [...exerciseList].sort(() => Math.random() - 0.5);
    const selectedExercises = shuffled.slice(0, numExercises);
    
    let setNumber = 1;
    
    for (let s = 0; s < numSets; s++) {
      const exercise = selectedExercises[s % selectedExercises.length];
      const reps = 5 + Math.floor(Math.random() * 10); // 5-14 reps
      const weight = Math.random() > 0.2 ? Math.floor(Math.random() * 100) + 20 : null; // 20-120 lbs or bodyweight
      const notes = Math.random() > 0.9 ? 'Felt strong' : null;
      
      db.prepare(`
        INSERT INTO sets (id, workout_id, exercise_id, set_number, reps, weight, notes, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), workout.id, exercise.id, setNumber, reps, weight, notes, now);
      
      setNumber++;
      totalSets++;
    }
  }
  
  console.log(`Created ${totalSets} sets`);
} else {
  console.log('Workouts already exist, skipping workout/set seed');
}

console.log('Seeding complete!');
process.exit(0);

