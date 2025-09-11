import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const result = await api.get('/metrics/dashboard');
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="animate-pulse text-slate-400">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="text-red-400">{error}</div>;
  }

  const monthName = new Date(data.month + '-01').toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-100">Dashboard</h1>
        <Link to="/workouts/new" className="btn btn-primary">
          New Workout
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label={`Workouts in ${monthName}`}
          value={data.workoutsThisMonth}
        />
        <StatCard
          label={`Sets in ${monthName}`}
          value={data.setsThisMonth}
        />
        <StatCard
          label="Most Trained"
          value={data.topExercise?.displayName || '—'}
          sublabel={data.topExercise ? `${data.topExercise.setCount} sets` : null}
        />
      </div>

      {/* Recent Workouts */}
      <div>
        <h2 className="text-lg font-semibold text-slate-200 mb-4">Recent Workouts</h2>
        {data.recentWorkouts.length === 0 ? (
          <div className="bg-slate-800 rounded-xl p-6 text-center text-slate-400 border border-slate-700">
            No workouts yet.{' '}
            <Link to="/workouts/new" className="text-emerald-400 hover:underline">
              Log your first workout
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {data.recentWorkouts.map(workout => (
              <Link
                key={workout.id}
                to={`/workouts/${workout.id}`}
                className="block bg-slate-800 rounded-xl p-4 border border-slate-700 hover:border-slate-600 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-100">
                      {formatDate(workout.date)}
                    </div>
                    <div className="text-sm text-slate-400 mt-1">
                      {workout.setCount} sets • {workout.exercises.slice(0, 3).join(', ')}
                      {workout.exercises.length > 3 && ` +${workout.exercises.length - 3} more`}
                    </div>
                  </div>
                  <svg
                    className="w-5 h-5 text-slate-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, sublabel }) {
  return (
    <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
      <div className="text-sm text-slate-400 mb-1">{label}</div>
      <div className="text-2xl font-bold text-slate-100">{value}</div>
      {sublabel && <div className="text-sm text-slate-500 mt-1">{sublabel}</div>}
    </div>
  );
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

