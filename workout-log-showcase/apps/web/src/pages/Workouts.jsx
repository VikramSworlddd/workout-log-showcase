import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../utils/api';

export default function Workouts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page') || '1', 10);
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadWorkouts();
  }, [page]);

  async function loadWorkouts() {
    setLoading(true);
    try {
      const result = await api.get(`/workouts?page=${page}`);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function goToPage(newPage) {
    setSearchParams({ page: newPage.toString() });
  }

  if (loading && !data) {
    return <div className="animate-pulse text-slate-400">Loading workouts...</div>;
  }

  if (error) {
    return <div className="text-red-400">{error}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-100">Workouts</h1>
        <Link to="/workouts/new" className="btn btn-primary">
          New Workout
        </Link>
      </div>

      {/* Workouts List */}
      {data.workouts.length === 0 ? (
        <div className="bg-slate-800 rounded-xl p-8 text-center text-slate-400 border border-slate-700">
          No workouts yet.{' '}
          <Link to="/workouts/new" className="text-emerald-400 hover:underline">
            Log your first workout
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {data.workouts.map(workout => (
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
                      {workout.setCount} sets
                      {workout.exercises.length > 0 && (
                        <> • {workout.exercises.slice(0, 3).join(', ')}</>
                      )}
                      {workout.exercises.length > 3 && ` +${workout.exercises.length - 3}`}
                    </div>
                    {workout.notes && (
                      <div className="text-sm text-slate-500 mt-1 truncate max-w-md">
                        {workout.notes}
                      </div>
                    )}
                  </div>
                  <svg
                    className="w-5 h-5 text-slate-500 flex-shrink-0"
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

          {/* Pagination */}
          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => goToPage(page - 1)}
                disabled={page === 1}
                className="btn btn-secondary"
              >
                Previous
              </button>
              <span className="text-sm text-slate-400 px-4">
                Page {page} of {data.pagination.totalPages}
              </span>
              <button
                onClick={() => goToPage(page + 1)}
                disabled={page >= data.pagination.totalPages}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

