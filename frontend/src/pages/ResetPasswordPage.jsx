import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authAPI, warmUp } from '../api';
import Icon from '../components/Icon';
import './Auth.css';

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (token) warmUp();
  }, [token]);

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
        'Too many attempts. Please wait a few minutes and try again.'
      );
    }
    return (
      err.response.data?.message ||
      'That reset link is invalid or has expired. Please request a new one.'
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword(token, form.password);
      navigate('/login', {
        replace: true,
        state: { message: 'Password updated. Sign in with your new password.' },
      });
    } catch (err) {
      setError(describeError(err));
    } finally {
      setLoading(false);
    }
  };

  const brand = (
    <Link to="/" className="auth-brand">
      <span className="brand-mark">
        <Icon name="brand" size={18} strokeWidth={1.6} />
      </span>
      <span className="auth-brand-name">TraceBack</span>
    </Link>
  );

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-container animate-fade-in-up">
          <div className="auth-header">
            {brand}
            <h1>Link not valid</h1>
            <p className="text-secondary">
              This password reset link is missing its token.
            </p>
          </div>
          <div className="alert alert-error">
            Request a new link and use the most recent email.
          </div>
          <Link to="/forgot-password" className="btn btn-primary btn-lg auth-submit">
            Request a new link
          </Link>
          <p className="auth-footer">
            <Link to="/login" className="auth-link">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-container animate-fade-in-up">
        <div className="auth-header">
          {brand}
          <h1>Choose a new password</h1>
          <p className="text-secondary">
            Use at least {MIN_PASSWORD} characters. You’ll sign in with it next.
          </p>
        </div>

        {loading && slow && (
          <div className="alert alert-info">
            The server is waking up. This can take up to a minute on the free
            plan, and your password will change on its own.
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" id="reset-form" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reset-password">
              New password
            </label>
            <input
              className="form-input"
              type="password"
              id="reset-password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              maxLength={MAX_PASSWORD}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reset-confirm">
              Confirm password
            </label>
            <input
              className="form-input"
              type="password"
              id="reset-confirm"
              name="confirm"
              value={form.confirm}
              onChange={handleChange}
              placeholder="Type it again"
              autoComplete="new-password"
              maxLength={MAX_PASSWORD}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit"
            id="btn-submit-reset"
            disabled={loading}
          >
            {loading ? 'Updating…' : 'Update password'}
          </button>
        </form>

        <p className="auth-footer">
          <Link to="/login" className="auth-link">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
