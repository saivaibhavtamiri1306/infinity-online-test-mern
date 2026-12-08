import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import Navbar from '../components/Navbar';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const makeEmptyForm = () => ({ text: '', options: ['', '', '', ''], correctOption: 0 });

export default function AdminPage() {
  const [questions, setQuestions] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(makeEmptyForm);
  const [saving, setSaving] = useState(false);

  async function fetchQuestions() {
    try {
      const data = await apiRequest('/admin/questions');
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.message || 'Failed to load questions.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchQuestions();
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(makeEmptyForm());
    setModalOpen(true);
  }

  function openEdit(q) {
    setEditingId(q._id);
    setForm({
      text: q.text,
      options: [...q.options],
      correctOption: q.correctOption,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        const res = await apiRequest(`/admin/questions/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        setQuestions((prev) => prev.map((q) => (q._id === editingId ? res.question : q)));
      } else {
        const res = await apiRequest('/admin/questions', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        setQuestions((prev) => [res.question, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err.message || 'Could not save question.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this question permanently?')) return;
    try {
      await apiRequest(`/admin/questions/${id}`, { method: 'DELETE' });
      setQuestions((prev) => prev.filter((q) => q._id !== id));
    } catch (err) {
      setError(err.message || 'Delete failed.');
    }
  }

  const filtered = questions.filter((q) =>
    q.text.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Admin Question Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {questions.length} MCQs stored in MongoDB · Add, edit, or delete questions anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
          >
            <Plus className="w-4 h-4" />
            Add Question
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions..."
            className="w-full rounded-2xl border border-white/15 bg-white/[0.03] pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
          />
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">Loading questions...</div>
        ) : (
          <div className="space-y-4">
            {filtered.map((q, i) => (
              <div key={q._id} className="glass-panel rounded-3xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-xs text-cyan-300">#{i + 1}</span>
                    <h2 className="mt-1 text-sm sm:text-base font-bold text-white">{q.text}</h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(q)}
                      className="rounded-xl border border-white/15 bg-white/5 p-2 text-cyan-300 hover:bg-cyan-500/15 transition"
                      aria-label="Edit question"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(q._id)}
                      className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 transition"
                      aria-label="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border px-3 py-2 text-xs sm:text-sm ${
                        idx === q.correctOption
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100 font-semibold'
                          : 'border-white/10 bg-white/[0.02] text-slate-300'
                      }`}
                    >
                      <span className="font-mono mr-2">{OPTION_LABELS[idx]}.</span>
                      {opt}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Split-Screen Add / Edit Modal with Live Student Preview */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="glass-panel w-full max-w-4xl rounded-3xl p-6 my-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {editingId ? 'Edit Question' : 'Compose New Question'}
                </h3>
                <p className="text-xs text-slate-400">
                  Live student-view preview updates as you type.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleSave} className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Question Prompt
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.text}
                    onChange={(e) => setForm({ ...form, text: e.target.value })}
                    placeholder="Write a clear technical MCQ..."
                    className="w-full rounded-xl border border-white/15 bg-black/40 p-3 text-sm text-white outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Options (Pick the Correct Answer)
                  </label>
                  {form.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={form.correctOption === idx}
                        onChange={() => setForm({ ...form, correctOption: idx })}
                        className="h-4 w-4 accent-emerald-400 shrink-0"
                      />
                      <span className="font-mono text-xs text-slate-400 w-4">
                        {OPTION_LABELS[idx]}
                      </span>
                      <input
                        type="text"
                        required
                        value={opt}
                        onChange={(e) => {
                          const updated = [...form.options];
                          updated[idx] = e.target.value;
                          setForm({ ...form, options: updated });
                        }}
                        placeholder={`Option ${OPTION_LABELS[idx]}`}
                        className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Question'}
                  </button>
                </div>
              </form>

              <div className="lg:col-span-5 rounded-2xl border border-cyan-400/20 bg-black/40 p-4 flex flex-col justify-between">
                <div>
                  <span className="inline-block rounded-md bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-300 mb-3">
                    Student Arena Preview
                  </span>
                  <p className="text-sm font-bold text-white leading-relaxed">
                    {form.text.trim() || 'Your question prompt will appear here...'}
                  </p>
                  <div className="mt-4 space-y-2">
                    {form.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                          form.correctOption === idx
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                            : 'border-white/10 bg-white/[0.03] text-slate-300'
                        }`}
                      >
                        <span className="font-mono font-bold">{OPTION_LABELS[idx]}</span>
                        <span className="truncate">
                          {opt.trim() || `Option ${OPTION_LABELS[idx]}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="mt-4 text-[10px] font-mono text-slate-500">
                  Note: Green highlight is admin-only; stripped from student payloads.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
