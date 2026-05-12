import { useAuth } from '../auth';
import { useNavigate } from 'react-router-dom';

export default function Header({ title }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      <div className="brand">
        <span className="dot" />
        <strong>{title || 'Task Manager'}</strong>
      </div>
      <div className="user-block">
        <div className="user-info">
          <span className="user-name">{user?.name}</span>
          <span className={`badge ${user?.role}`}>{user?.role}</span>
        </div>
        <button className="btn ghost" onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
}
