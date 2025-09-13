# Workout Log

A clean, production-quality workout tracking application built as a portfolio project. Track your exercises, log workouts with sets, and monitor your training progress.

## Tech Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** SQLite (better-sqlite3)
- **Validation:** Zod
- **Auth:** JWT in httpOnly cookie, bcrypt password hashing

## Features

- Single-user authentication (admin seeded from environment)
- Exercise management (create, rename, delete)
- Workout logging with sets (reps, weight, notes)
- Dashboard with monthly stats
- Exercise history with best weight tracking
- Clean, responsive UI

## Getting Started

### 1. Clone and Install

```bash
git clone <your-repo-url>
cd workout-log
npm install
```

### 2. Environment Setup

Create the following `.env` files:

**`apps/api/.env`**
```env
PORT=4004
JWT_SECRET=dev_secret_change_me
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
DB_PATH=./data/dev.db
```

**`apps/web/.env`**
```env
VITE_API_BASE=/api
```

> ⚠️ For production, use a strong random JWT_SECRET and secure credentials.

### 3. Initialize Database

Run migrations to create tables:

```bash
npm run db:migrate
```

### 4. Seed Data

Seed the database with an admin user, exercises, and sample workouts:

```bash
npm run db:seed
```

This creates:
- 1 admin user (credentials from your `.env`)
- 12 common exercises
- ~18 sample workouts over the last 8 weeks
- ~140 sample sets

The seed is safe to re-run without duplicating data.

### 5. Start Development

```bash
npm run dev
```

This starts both the API (http://localhost:4004) and web app (http://localhost:5173).

Open http://localhost:5173 and log in with your admin credentials.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Run both API and web in development mode |
| `npm run db:migrate` | Create database tables (idempotent) |
| `npm run db:seed` | Seed admin user and sample data |
| `npm run build` | Build both apps for production |

## Project Structure

```
workout-log/
├── apps/
│   ├── api/                 # Express API
│   │   ├── src/
│   │   │   ├── db/          # Database, migrations, seed
│   │   │   ├── middleware/  # Auth, error handling
│   │   │   ├── routes/      # API routes
│   │   │   └── index.js     # Entry point
│   │   └── package.json
│   │
│   └── web/                 # React frontend
│       ├── src/
│       │   ├── components/  # Shared components
│       │   ├── context/     # Auth context
│       │   ├── pages/       # Route pages
│       │   ├── utils/       # API client
│       │   └── App.jsx      # Router setup
│       └── package.json
│
├── package.json             # Monorepo root
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/login` - Login (rate-limited)
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Current user

### Exercises (protected)
- `GET /api/exercises` - List all
- `POST /api/exercises` - Create
- `PUT /api/exercises/:id` - Rename
- `DELETE /api/exercises/:id` - Delete (blocked if in use)
- `GET /api/exercises/:id/history` - Set history

### Workouts (protected)
- `GET /api/workouts?page=1` - List (paginated)
- `POST /api/workouts` - Create
- `GET /api/workouts/:id` - Detail with sets
- `PUT /api/workouts/:id` - Update
- `DELETE /api/workouts/:id` - Delete (cascades sets)
- `POST /api/workouts/:id/sets` - Add set

### Sets (protected)
- `PUT /api/sets/:id` - Update set
- `DELETE /api/sets/:id` - Delete set

### Metrics (protected)
- `GET /api/metrics/dashboard?month=YYYY-MM` - Dashboard stats

## Notes

- All mutation requests require `X-Requested-With: XMLHttpRequest` header
- JWT stored in httpOnly cookie (7-day expiry)
- Exercise names stored lowercase, displayed in Title Case
- Deleting an exercise is blocked if it has associated sets
- Set numbers auto-increment per workout

