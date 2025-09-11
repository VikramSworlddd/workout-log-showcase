import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../utils/api';
import ConfirmModal from '../components/ConfirmModal';

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [workout, setWorkout] = useState(null);
  const [sets, setSets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, type: null, id: null });
  const [formData, setFormData] = useState({ exercise_id: '', reps: '', weight: '', notes: '' });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const [workoutData, exercisesData] = await Promise.all([
        api.get(`/workouts/${id}`),
        api.get('/exercises')
      ]);
      setWorkout(workoutData.workout);
      setSets(workoutData.sets);
      setSummary(workoutData.summary);
      setExercises(exercisesData.exercises);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddSet(e) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      await api.post(`/workouts/${id}/sets`, {
        exercise_id: formData.exercise_id,
        reps: parseInt(formData.reps, 10),
        weight: formData.weight ? parseFloat(formData.weight) : null,
        notes: formData.notes.trim() || null
      });
      setFormData({ exercise_id: '', reps: '', weight: '', notes: '' });
      setShowAddForm(false);
      await loadData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleEditSet(e) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      await api.put(`/sets/${editingSet.id}`, {
        exercise_id: formData.exercise_id,
        reps: parseInt(formData.reps, 10),
        weight: formData.weight ? parseFloat(formData.weight) : null,
        notes: formData.notes.trim() || null
      });
      setEditingSet(null);
      setFormData({ exercise_id: '', reps: '', weight: '', notes: '' });
      await loadData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete() {
    try {
      if (deleteModal.type === 'workout') {
        await api.delete(`/workouts/${id}`);
        navigate('/workouts');
      } else if (deleteModal.type === 'set') {
        await api.delete(`/sets/${deleteModal.id}`);
        await loadData();
      }
    } catch (err) {
      setError(err.message);
    }
    setDeleteModal({ open: false, type: null, id: null });
  }

  function startEdit(set) {
    setEditingSet(set);
    setFormData({
      exercise_id: set.exercise_id,
      reps: set.reps.toString(),
      weight: set.weight?.toString() || '',
      notes: set.notes || ''
    });
    setShowAddForm(false);
  }

  function cancelForm() {
    setShowAddForm(false);
    setEditingSet(null);
    setFormData({ exercise_id: '', reps: '', weight: '', notes: '' });
    setFormError('');
  }

  if (loading) {
    return <div className="animate-pulse text-slate-400">Loading workout...</div>;
  }

  if (error) {
    return <div className="text-red-400">{error}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link to="/workouts" className="text-slate-400 hover:text-slate-200 text-sm">
        ← Back to workouts
      </Link>

      {/* Workout Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            {formatDate(workout.date)}
          </h1>
          {workout.notes && (
            <p className="text-slate-400 mt-1">{workout.notes}</p>
          )}
        </div>
        <button
          onClick={() => setDeleteModal({ open: true, type: 'workout', id: workout.id })}
          className="btn btn-ghost text-red-400 hover:text-red-300"
        >
          Delete
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div className="text-sm text-slate-400">Total Sets</div>
          <div className="text-xl font-bold text-slate-100">{summary.totalSets}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div className="text-sm text-slate-400">Exercises</div>
          <div className="text-xl font-bold text-slate-100">{summary.uniqueExercises}</div>
        </div>
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div className="text-sm text-slate-400">Volume</div>
          <div className="text-xl font-bold text-slate-100">
            {summary.estimatedVolume.toLocaleString()} lbs
          </div>
        </div>
      </div>

      {/* Sets */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-200">Sets</h2>
          {!showAddForm && !editingSet && (
            <button
              onClick={() => setShowAddForm(true)}
              className="btn btn-primary text-sm"
            >
              Add Set
            </button>
          )}
        </div>

        {/* Add/Edit Form */}
        {(showAddForm || editingSet) && (
          <form
            onSubmit={editingSet ? handleEditSet : handleAddSet}
            className="bg-slate-800 rounded-xl p-4 border border-slate-700 mb-4"
          >
            <h3 className="text-sm font-medium text-slate-300 mb-3">
              {editingSet ? 'Edit Set' : 'Add Set'}
            </h3>

            {formError && (
              <div className="mb-3 p-2 bg-red-900/50 border border-red-700 rounded text-red-200 text-sm">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2 sm:col-span-1">
                <select
                  value={formData.exercise_id}
                  onChange={(e) => setFormData({ ...formData, exercise_id: e.target.value })}
                  required
                  className="w-full"
                >
                  <option value="">Select exercise</option>
                  {exercises.map(ex => (
                    <option key={ex.id} value={ex.id}>{ex.displayName}</option>
                  ))}
                </select>
              </div>
              <div>
                <input
                  type="number"
                  placeholder="Reps"
                  value={formData.reps}
                  onChange={(e) => setFormData({ ...formData, reps: e.target.value })}
                  required
                  min="1"
                  className="w-full"
                />
              </div>
              <div>
                <input
                  type="number"
                  placeholder="Weight (lbs)"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  min="0"
                  step="0.5"
                  className="w-full"
                />
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex gap-2 mt-3">
              <button type="submit" disabled={formLoading} className="btn btn-primary text-sm">
                {formLoading ? 'Saving...' : editingSet ? 'Update' : 'Add'}
              </button>
              <button type="button" onClick={cancelForm} className="btn btn-secondary text-sm">
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Sets Table */}
        {sets.length === 0 ? (
          <div className="bg-slate-800 rounded-xl p-6 text-center text-slate-400 border border-slate-700">
            No sets yet. Add your first set above.
          </div>
        ) : (
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">#</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Exercise</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Reps</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Weight</th>
                  <th className="text-left text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Notes</th>
                  <th className="text-right text-xs font-medium text-slate-400 uppercase tracking-wide px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {sets.map(set => (
                  <tr key={set.id} className="hover:bg-slate-700/50">
                    <td className="px-4 py-3 text-slate-500 text-sm">{set.set_number}</td>
                    <td className="px-4 py-3 text-slate-100">{set.exerciseDisplayName}</td>
                    <td className="px-4 py-3 text-slate-100">{set.reps}</td>
                    <td className="px-4 py-3 text-slate-100">
                      {set.weight ? `${set.weight} lbs` : <span className="text-slate-500">BW</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-sm truncate max-w-[150px]">
                      {set.notes || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => startEdit(set)}
                        className="text-slate-400 hover:text-slate-200 text-sm mr-2"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteModal({ open: true, type: 'set', id: set.id })}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      <ConfirmModal
        open={deleteModal.open}
        title={deleteModal.type === 'workout' ? 'Delete Workout' : 'Delete Set'}
        message={
          deleteModal.type === 'workout'
            ? 'Are you sure you want to delete this workout? This will also delete all sets.'
            : 'Are you sure you want to delete this set?'
        }
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ open: false, type: null, id: null })}
      />
    </div>
  );
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

