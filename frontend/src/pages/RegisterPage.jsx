import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { warmUp } from '../api';
import Icon from '../components/Icon';
import './Auth.css';

const MAX_USERNAME = 50;
const MAX_EMAIL = 255;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;
const MAX_PHONE = 30;

export default function RegisterPage() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    phoneNumber: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');
  const loginHref = redirect
    ? `/login?redirect=${encodeURIComponent(redirect)}`
    : '/login';

  useEffect(() => {
    warmUp();
  }, []);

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
    const data = err.response.data;
    if (data?.errors) {
      // Field-level validation errors: { errors: { username: "msg", ... } }
      return Object.entries(data.errors)
        .map(([field, msg]) => `${field}: ${msg}`)
        .join('. ');
    }
    if (err.response.status === 409) {
      return data?.message || 'That username or email is already in use.';
    }
    return data?.message || 'Registration failed. Please try again.';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const username = form.username.trim();
    const email = form.email.trim();

    if (!username || !email || !form.password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (form.password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }

    setLoading(true);
    try {
      await register({
        username,
        email,
        password: form.password,
        phoneNumber: form.phoneNumber.trim() || undefined,
      });
      navigate(loginHref, {
        state: { message: 'Account created successfully! Please sign in.' },
      });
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
          <h1>Create an account</h1>
          <p className="text-secondary">
            Join TraceBack to report and reclaim items
          </p>
        </div>

        {loading && slow && (
          <div className="alert alert-info">
            The server is waking up. This can take up to a minute on the free
            plan, and your account will be created on its own.
          </div>
        )}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form" id="register-form" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-username">
              Username <span className="required">*</span>
            </label>
            <input
              className="form-input"
              type="text"
              id="reg-username"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="Choose a username"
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
            <label className="form-label" htmlFor="reg-email">
              Email <span className="required">*</span>
            </label>
            <input
              className="form-input"
              type="email"
              id="reg-email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="your@email.com"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={MAX_EMAIL}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password <span className="required">*</span>
            </label>
            <input
              className="form-input"
              type="password"
              id="reg-password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder={`Minimum ${MIN_PASSWORD} characters`}
              autoComplete="new-password"
              minLength={MIN_PASSWORD}
              maxLength={MAX_PASSWORD}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">
              Phone Number
            </label>
            <input
              className="form-input"
              type="tel"
              id="reg-phone"
              name="phoneNumber"
              value={form.phoneNumber}
              onChange={handleChange}
              placeholder="Optional"
              autoComplete="tel"
              maxLength={MAX_PHONE}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit"
            id="btn-submit-register"
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account?{' '}
          <Link to={loginHref} className="auth-link">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
