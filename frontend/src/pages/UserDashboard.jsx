import { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import StatusBadge from '../components/StatusBadge';
import { tasksApi } from '../api';

const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed'];

export default function UserDashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await tasksApi.list();
        if (!cancelled) setTasks(data.results || data);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.detail || 'Failed to load tasks.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(() => {
    if (!statusFilter) return tasks;
    return tasks.filter((t) => t.status === statusFilter);
  }, [tasks, statusFilter]);

  const counts = useMemo(() => ({
    total: tasks.length,
    pending: tasks.filter((t) => t.status === 'Pending').length,
    inProgress: tasks.filter((t) => t.status === 'In Progress').length,
    completed: tasks.filter((t) => t.status === 'Completed').length,
  }), [tasks]);

  const updateStatus = async (taskId, status) => {
    try {
      const { data } = await tasksApi.updateStatus(taskId, status);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data : t)));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update status.');
    }
  };

  return (
    <div className="page">
      <Header title="My Tasks" />

      <main className="container">
        <section className="stats">
          <div className="stat-card">
            <span className="stat-label">Assigned</span>
            <span className="stat-value">{counts.total}</span>
          </div>
          <div className="stat-card pending">
            <span className="stat-label">Pending</span>
            <span className="stat-value">{counts.pending}</span>
          </div>
          <div className="stat-card in-progress">
            <span className="stat-label">In Progress</span>
            <span className="stat-value">{counts.inProgress}</span>
          </div>
          <div className="stat-card completed">
            <span className="stat-label">Completed</span>
            <span className="stat-value">{counts.completed}</span>
          </div>
        </section>

        {error && <div className="alert error">{error}</div>}

        <section className="card">
          <div className="card-header">
            <h2>Your Tasks</h2>
            <div className="toolbar">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {loading && <p className="muted center">Loading…</p>}

          {!loading && visible.length === 0 && (
            <p className="muted center">No tasks to show.</p>
          )}

          <div className="task-grid">
            {visible.map((task) => (
              <article key={task.id} className="task-card">
                <header className="task-card-head">
                  <h3>{task.title}</h3>
                  <StatusBadge status={task.status} />
                </header>
                {task.description && <p className="muted">{task.description}</p>}
                <dl className="meta">
                  <div>
                    <dt>Assigned by</dt>
                    <dd>{task.created_by_name}</dd>
                  </div>
                  <div>
                    <dt>Due</dt>
                    <dd>{task.due_date || '—'}</dd>
                  </div>
                  <div>
                    <dt>Updated</dt>
                    <dd>{new Date(task.updated_at).toLocaleString()}</dd>
                  </div>
                </dl>
                <footer className="task-card-foot">
                  <label className="inline-label">
                    Update status
                    <select
                      value={task.status}
                      onChange={(e) => updateStatus(task.id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                </footer>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
