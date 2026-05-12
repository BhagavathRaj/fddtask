import { useEffect, useMemo, useState } from 'react';
import Header from '../components/Header';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { tasksApi, usersApi } from '../api';

const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('tasks');
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [assignable, setAssignable] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [tasksRes, usersRes, assignableRes] = await Promise.all([
        tasksApi.list(),
        usersApi.list(),
        usersApi.assignable(),
      ]);
      setTasks(tasksRes.data.results || tasksRes.data);
      setUsers(usersRes.data.results || usersRes.data);
      setAssignable(assignableRes.data.results || assignableRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (assigneeFilter && String(t.assigned_to) !== String(assigneeFilter)) return false;
      return true;
    });
  }, [tasks, statusFilter, assigneeFilter]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const pending = tasks.filter((t) => t.status === 'Pending').length;
    return { total, completed, inProgress, pending };
  }, [tasks]);

  const handleAssign = async (taskId, userId) => {
    try {
      const value = userId === '' ? null : Number(userId);
      const { data } = await tasksApi.assign(taskId, value);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data : t)));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to assign task.');
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      const { data } = await tasksApi.updateStatus(taskId, status);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data : t)));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update status.');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await tasksApi.remove(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete task.');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Delete this user? Their assigned tasks will be unassigned.')) return;
    try {
      await usersApi.remove(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setAssignable((prev) => prev.filter((u) => u.id !== userId));
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to delete user.');
    }
  };

  return (
    <div className="page">
      <Header title="Admin Dashboard" />

      <main className="container">
        <section className="stats">
          <div className="stat-card">
            <span className="stat-label">Total tasks</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-card pending">
            <span className="stat-label">Pending</span>
            <span className="stat-value">{stats.pending}</span>
          </div>
          <div className="stat-card in-progress">
            <span className="stat-label">In Progress</span>
            <span className="stat-value">{stats.inProgress}</span>
          </div>
          <div className="stat-card completed">
            <span className="stat-label">Completed</span>
            <span className="stat-value">{stats.completed}</span>
          </div>
        </section>

        <div className="tabs">
          <button className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}>Tasks</button>
          <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users</button>
        </div>

        {error && <div className="alert error">{error}</div>}

        {tab === 'tasks' && (
          <section className="card">
            <div className="card-header">
              <h2>All Tasks</h2>
              <div className="toolbar">
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All statuses</option>
                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)}>
                  <option value="">All assignees</option>
                  {assignable.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
                <button className="btn primary" onClick={() => setShowTaskModal(true)}>+ New Task</button>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Description</th>
                    <th>Assignee</th>
                    <th>Status</th>
                    <th>Due</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr><td colSpan="6" className="muted center">Loading…</td></tr>
                  )}
                  {!loading && filteredTasks.length === 0 && (
                    <tr><td colSpan="6" className="muted center">No tasks found.</td></tr>
                  )}
                  {filteredTasks.map((task) => (
                    <tr key={task.id}>
                      <td><strong>{task.title}</strong></td>
                      <td className="muted truncate">{task.description || '—'}</td>
                      <td>
                        <select
                          value={task.assigned_to || ''}
                          onChange={(e) => handleAssign(task.id, e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {assignable.map((u) => (
                            <option key={u.id} value={u.id}>{u.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task.id, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>{task.due_date || '—'}</td>
                      <td>
                        <button className="btn danger sm" onClick={() => handleDeleteTask(task.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'users' && (
          <section className="card">
            <div className="card-header">
              <h2>Users</h2>
              <button className="btn primary" onClick={() => setShowUserModal(true)}>+ New User</button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 && (
                    <tr><td colSpan="5" className="muted center">No users yet.</td></tr>
                  )}
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.email}</td>
                      <td><span className={`badge ${u.role}`}>{u.role}</span></td>
                      <td>{new Date(u.created_at).toLocaleDateString()}</td>
                      <td>
                        {u.role !== 'admin' && (
                          <button className="btn danger sm" onClick={() => handleDeleteUser(u.id)}>Delete</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <Modal open={showTaskModal} title="Create Task" onClose={() => setShowTaskModal(false)}>
        <TaskForm
          users={assignable}
          onCreated={(task) => {
            setTasks((prev) => [task, ...prev]);
            setShowTaskModal(false);
          }}
        />
      </Modal>

      <Modal open={showUserModal} title="Create User" onClose={() => setShowUserModal(false)}>
        <UserForm
          onCreated={(user) => {
            setUsers((prev) => [user, ...prev]);
            if (user.role === 'user') setAssignable((prev) => [...prev, user]);
            setShowUserModal(false);
          }}
        />
      </Modal>
    </div>
  );
}

function TaskForm({ users, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        assigned_to: assignedTo ? Number(assignedTo) : null,
        due_date: dueDate || null,
      };
      const { data } = await tasksApi.create(payload);
      onCreated(data);
    } catch (err) {
      const data = err.response?.data;
      setError(typeof data === 'string' ? data : data?.detail || JSON.stringify(data) || 'Failed to create task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>
        Title
        <input value={title} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label>
        Description
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <label>
        Assign to
        <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
          <option value="">Unassigned</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
          ))}
        </select>
      </label>
      <label>
        Due date
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      {error && <div className="alert error">{error}</div>}
      <button type="submit" className="btn primary" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create Task'}
      </button>
    </form>
  );
}

function UserForm({ onCreated }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await usersApi.create({ name, email: email.trim().toLowerCase(), password, role });
      onCreated(data);
    } catch (err) {
      const data = err.response?.data;
      const msg = typeof data === 'string' ? data
        : data?.email?.[0] || data?.password?.[0] || data?.detail
        || JSON.stringify(data) || 'Failed to create user.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label>
        Password
        <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
      </label>
      <label>
        Role
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
      </label>
      {error && <div className="alert error">{error}</div>}
      <button type="submit" className="btn primary" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create User'}
      </button>
    </form>
  );
}
