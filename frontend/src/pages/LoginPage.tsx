import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login } from '../store/authSlice';
import type { AppDispatch } from '../store/store';

export default function LoginPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await dispatch(login({ email, password }));
    if (login.fulfilled.match(res)) {
      navigate('/dashboard');
    } else {
      setError(res.payload as string ?? 'Login failed');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <form className="login-form" onSubmit={handleSubmit}>
        <h1>Sign in</h1>
        {error && <div className="form-error" data-cy="login-error">{error}</div>}
        <label>
          Email
          <input type="email" value={email} data-cy="email" onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" value={password} data-cy="password" onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" disabled={loading} data-cy="login-submit">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        <div className="login-hint">
          <p>Demo accounts:</p>
          <ul>
            <li>admin@example.com / password123 (full CRUD)</li>
            <li>editor@example.com / password123 (create/update)</li>
            <li>viewer@example.com / password123 (read-only)</li>
          </ul>
        </div>
      </form>
    </div>
  );
}