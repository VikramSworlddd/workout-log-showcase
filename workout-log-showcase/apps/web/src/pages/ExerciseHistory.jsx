import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../utils/api';

export default function ExerciseHistory() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadHistory();
  }, [id]);

  async function loadHistory() {
    try {
      const result = await api.get(`/exercises/${id}/history`);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="animate-pulse text-slate-400">Loading history...</div>;
  }

  if (error) {
    return <div className="text-red-400">{error}</div>;
  }

  // Group sets by date for recent sessions display
  const sessionsByDate = {};
  data.sets.forEach(set => {
    if (!sessionsByDate[set.workout_date]) {
      sessionsByDate[set.workout_date] = [];
    }
    sessionsByDate[set.workout_date].push(set);
  });

  const recentDates = Object.keys(sessionsByDate).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link to="/exercises" className="text-slate-400 hover:text-slate-200 text-sm">
        ← Back to exercises
      </Link>

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-100">{data.exercise.displayName}</h1>
        <p className="text-slate-400 mt-1">Exercise History</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <div className="text-sm text-slate-400 mb-1">Best Weight</div>
          <div className="text-2xl font-bold text-slate-100">
            {data.stats.bestWeight ? `${data.stats.bestWeight} lbs` : '—'}
          </div>
        </div>
        <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
          <div className="text-sm text-slate-400 mb-1">Best Reps @ Max Weight</div>
          <div className="text-2xl font-bold text-slate-100">
            {data.stats.bestRepsAtMaxWeight || '—'}
          </div>
        </div>
      </div>

      {/* Recent Sessions (last 6) */}
      <div>
        <h2 className="text-lg font-semibold text-slate-200 mb-4">Recent Sessions</h2>
        
        {recentDates.length === 0 ? (
          <div className="bg-slate-800 rounded-xl p-6 text-center text-slate-400 border border-slate-700">
            No sets recorded for this exercise yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentDates.map(date => (
              <div key={date} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
                <div className="text-sm text-slate-400 mb-2">{formatDate(date)}</div>
                <div className="space-y-1">
                  {sessionsByDate[date].map(set => (
                    <div key={set.id} className="text-slate-100 text-sm font-mono">
                      {set.reps} reps {set.weight ? `@ ${set.weight} lbs` : '(BW)'}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full History Table */}
      {data.sets.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-slate-200 mb-4">All Sets</h2>
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Date</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Reps</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Weight</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {data.sets.map(set => (
                  <tr key={set.id} className="hover:bg-slate-700/50">
                    <td className="px-4 py-3 text-slate-100">{formatDate(set.workout_date)}</td>
                    <td className="px-4 py-3 text-slate-100">{set.reps}</td>
                    <td className="px-4 py-3 text-slate-100">
                      {set.weight ? `${set.weight} lbs` : <span className="text-slate-500">BW</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-sm truncate max-w-[200px]">
                      {set.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

