import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authAPI, warmUp } from '../api';
import Icon from '../components/Icon';
import './Auth.css';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);

  // The backend may be asleep on the free plan.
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
        'Too many requests. Please wait a few minutes and try again.'
      );
    }
    return (
      err.response.data?.message || 'Could not send the reset email. Please try again.'
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const value = email.trim();
    if (!value) {
      setError('Enter the email address for your account.');
      return;
    }

    setLoading(true);
    try {
      await authAPI.forgotPassword(value);
      setSent(true);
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
          <h1>Reset your password</h1>
          <p className="text-secondary">
            Enter the email on your account and we’ll send a reset link.
          </p>
        </div>

        {sent ? (
          <>
            <div className="alert alert-success">
              If an account exists for <strong>{email.trim()}</strong>, a reset
              link is on its way. The link expires in 30 minutes.
            </div>
            <p className="auth-hint">
              Check your spam folder if it does not arrive within a few minutes.
            </p>
            <Link to="/login" className="btn btn-primary btn-lg auth-submit">
              Back to sign in
            </Link>
          </>
        ) : (
          <>
            {loading && slow && (
              <div className="alert alert-info">
                The server is waking up. This can take up to a minute on the free
                plan, and the email will send on its own.
              </div>
            )}
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="auth-form" id="forgot-form" noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="forgot-email">
                  Email
                </label>
                <input
                  className="form-input"
                  type="email"
                  id="forgot-email"
                  name="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="your@email.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={255}
                  required
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg auth-submit"
                id="btn-submit-forgot"
                disabled={loading}
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>

            <p className="auth-footer">
              Remembered it?{' '}
              <Link to="/login" className="auth-link">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
