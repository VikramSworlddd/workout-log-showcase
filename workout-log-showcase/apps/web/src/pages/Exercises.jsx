import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import ConfirmModal from '../components/ConfirmModal';

export default function Exercises() {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formName, setFormName] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, id: null, name: '' });

  useEffect(() => {
    loadExercises();
  }, []);

  async function loadExercises() {
    try {
      const data = await api.get('/exercises');
      setExercises(data.exercises);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      await api.post('/exercises', { name: formName.trim() });
      setFormName('');
      setShowAddForm(false);
      await loadExercises();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleEdit(e) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      await api.put(`/exercises/${editingId}`, { name: formName.trim() });
      setFormName('');
      setEditingId(null);
      await loadExercises();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDelete() {
    try {
      await api.delete(`/exercises/${deleteModal.id}`);
      await loadExercises();
    } catch (err) {
      setError(err.message);
    }
    setDeleteModal({ open: false, id: null, name: '' });
  }

  function startEdit(exercise) {
    setEditingId(exercise.id);
    setFormName(exercise.displayName);
    setShowAddForm(false);
    setFormError('');
  }

  function cancelForm() {
    setShowAddForm(false);
    setEditingId(null);
    setFormName('');
    setFormError('');
  }

  if (loading) {
    return <div className="animate-pulse text-slate-400">Loading exercises...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-100">Exercises</h1>
        {!showAddForm && !editingId && (
          <button onClick={() => setShowAddForm(true)} className="btn btn-primary">
            Add Exercise
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-200 text-sm">
          {error}
        </div>
      )}

      {/* Add Form */}
      {showAddForm && (
        <form onSubmit={handleAdd} className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <h3 className="text-sm font-medium text-slate-300 mb-3">New Exercise</h3>
          
          {formError && (
            <div className="mb-3 p-2 bg-red-900/50 border border-red-700 rounded text-red-200 text-sm">
              {formError}
            </div>
          )}

          <div className="flex gap-3">
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Exercise name"
              required
              className="flex-1"
              autoFocus
            />
            <button type="submit" disabled={formLoading} className="btn btn-primary">
              {formLoading ? 'Adding...' : 'Add'}
            </button>
            <button type="button" onClick={cancelForm} className="btn btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Exercises List */}
      {exercises.length === 0 ? (
        <div className="bg-slate-800 rounded-xl p-8 text-center text-slate-400 border border-slate-700">
          No exercises yet. Add your first exercise above.
        </div>
      ) : (
        <div className="bg-slate-800 rounded-xl border border-slate-700 divide-y divide-slate-700">
          {exercises.map(exercise => (
            <div key={exercise.id} className="p-4">
              {editingId === exercise.id ? (
                <form onSubmit={handleEdit} className="space-y-3">
                  {formError && (
                    <div className="p-2 bg-red-900/50 border border-red-700 rounded text-red-200 text-sm">
                      {formError}
                    </div>
                  )}
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                      className="flex-1"
                      autoFocus
                    />
                    <button type="submit" disabled={formLoading} className="btn btn-primary text-sm">
                      {formLoading ? 'Saving...' : 'Save'}
                    </button>
                    <button type="button" onClick={cancelForm} className="btn btn-secondary text-sm">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center justify-between">
                  <Link
                    to={`/exercises/${exercise.id}`}
                    className="text-slate-100 hover:text-emerald-400 font-medium transition-colors"
                  >
                    {exercise.displayName}
                  </Link>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => startEdit(exercise)}
                      className="text-slate-400 hover:text-slate-200 text-sm"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => setDeleteModal({ open: true, id: exercise.id, name: exercise.displayName })}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Delete Modal */}
      <ConfirmModal
        open={deleteModal.open}
        title="Delete Exercise"
        message={`Are you sure you want to delete "${deleteModal.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ open: false, id: null, name: '' })}
      />
    </div>
  );
}

