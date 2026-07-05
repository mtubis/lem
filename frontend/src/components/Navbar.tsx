import { useAppSelector } from '../store/hooks';
import { NavLink, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { clearUser } from '../store/authSlice';
import { useAppDispatch } from '../store/hooks';

export default function Navbar() {
  const { user } = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  if (!user) return null;

  const logout = async () => {
    try {
      await api.post('/api/logout');
    } catch {
    }
    dispatch(clearUser());
    navigate('/login');
  };

  const isAdmin = user.roles.includes('ROLE_ADMIN');
  const isEditor = user.roles.includes('ROLE_EDITOR');

  return (
    <nav className="navbar">
      <div className="nav-brand">Legal Entities Management</div>
      <div className="nav-links">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/legal-entities">Legal Entities</NavLink>
        <NavLink to="/business-units">Business Units</NavLink>
        <NavLink to="/services">Services</NavLink>
        {(isAdmin || isEditor) && <NavLink to="/legal-entities/new">+ New LE</NavLink>}
      </div>
      <div className="nav-user">
        <span>{user.email} ({user.roles.filter(r => r !== 'ROLE_USER').join(', ')})</span>
        <button onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}