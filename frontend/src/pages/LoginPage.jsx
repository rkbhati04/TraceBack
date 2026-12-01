import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { warmUp } from '../api';
import Icon from '../components/Icon';
import { safeRedirectPath } from '../utils/pendingIntent';
import './Auth.css';

const MAX_USERNAME = 50;
const MAX_PASSWORD = 128;

export default function LoginPage() {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const successMessage = location.state?.message;

  const redirectTo = safeRedirectPath(
    searchParams.get('redirect') || location.state?.redirect,
    '/'
  );
  const cameFromProtectedPage = redirectTo !== '/' && !successMessage;
  const registerHref = searchParams.get('redirect')
    ? `/register?redirect=${encodeURIComponent(searchParams.get('redirect'))}`
    : '/register';

  // Start waking the backend as soon as the form appears, so the sign in
  // request usually meets a warm instance.
  useEffect(() => {
    warmUp();
  }, []);

  // If the request is still pending after a few seconds, say why.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return undefined;
    }
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const describeError = (err) => {
    if (err.code === 'ECONNABORTED') {
      return 'The server is still waking up. Wait a few seconds and try again.';
    }
    if (!err.response) {
      return 'Unable to reach the server. Check your connection and try again.';
    }
    if (err.response.status === 429) {
      return (
        err.response.data?.message ||
        'Too many sign-in attempts. Please wait a few minutes and try again.'
      );
    }
    if (err.response.status === 401) {
      return 'Invalid username or password.';
    }
    return err.response.data?.message || 'Sign in failed. Please try again.';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const username = form.username.trim();
    if (!username || !form.password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      await login({ username, password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container animate-fade-in-up">
        <div className="auth-header">
          <Link to="/" className="auth-brand">
            <span className="brand-mark">
              <Icon name="brand" size={18} strokeWidth={1.6} />
            </span>
            <span className="auth-brand-name">TraceBack</span>
          </Link>
          <h1>Welcome back</h1>
          <p className="text-secondary">Sign in to your account to continue</p>
        </div>

        {successMessage && <div className="alert alert-success">{successMessage}</div>}
        {cameFromProtectedPage && (
          <div className="alert alert-info">
            Sign in to continue. We’ll take you right back.
          </div>
        )}
        {loading && slow && (
          <div className="alert alert-info">
            The server is waking up. This can take up to a minute on the free
            plan, and your sign in will finish on its own.
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" id="login-form" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="username">Username</label>
            <input
              className="form-input"
              type="text"
              id="username"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Enter your username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={MAX_USERNAME}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              className="form-input"
              type="password"
              id="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              maxLength={MAX_PASSWORD}
              required
            />
            <div className="auth-forgot-row">
              <Link to="/forgot-password" className="auth-link">
                Forgot password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit"
            id="btn-submit-login"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Don’t have an account?{' '}
          <Link to={registerHref} className="auth-link">Create one</Link>
        </p>
      </div>
    </div>
  );
}
