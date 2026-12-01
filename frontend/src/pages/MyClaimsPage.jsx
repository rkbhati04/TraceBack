import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { claimsAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { useAuthGate } from '../hooks/useAuthGate';
import Icon from '../components/Icon';
import './MyClaims.css';

export default function MyClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { isAuthenticated } = useAuth();
  const { goToLogin } = useAuthGate();

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    fetchClaims();
  }, [isAuthenticated]);

  const fetchClaims = async () => {
    try {
      const res = await claimsAPI.getMyClaims();
      setClaims(res.data);
    } catch (err) {
      // A 401 is handled by the API interceptor (redirect to login).
      if (err.response?.status === 401) return;
      setError('Failed to load your claims.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PENDING': return 'clock';
      case 'APPROVED': return 'check';
      case 'REJECTED': return 'x';
      default: return 'clock';
    }
  };

  const titleCase = (value) =>
    value ? value.charAt(0) + value.slice(1).toLowerCase() : '';

  if (!isAuthenticated) {
    return (
      <div className="page-content">
        <div className="container">
          <div className="claims-header">
            <h1 className="heading-2">My claims</h1>
            <p className="text-secondary">Track the status of the items you have claimed</p>
          </div>

          <div className="guest-panel">
            <div className="seal">
              <Icon name="lock" size={26} />
            </div>
            <h3>Sign in to see your claims</h3>
            <p>
              Your claims are private. Sign in to track the status of the items
              you have claimed, and we’ll bring you right back here.
            </p>
            <button
              className="btn btn-primary mt-lg"
              onClick={() => goToLogin('/my-claims')}
              id="btn-claims-login"
            >
              <Icon name="user" size={16} /> Sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="loading-container page-content">
        <div className="loader"></div>
        <p>Loading your claims…</p>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="container">
        <div className="claims-header">
          <h1 className="heading-2">My claims</h1>
          <p className="text-secondary">Track the status of the items you have claimed</p>
        </div>

        {error && <div className="alert alert-error mb-lg">{error}</div>}

        {claims.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-seal">
              <Icon name="ticket" size={28} />
            </div>
            <h3>No claims yet</h3>
            <p>
              When you submit a claim on a found item, it will appear here.
            </p>
            <Link to="/" className="btn btn-primary mt-lg">
              Browse Items
            </Link>
          </div>
        ) : (
          <div className="claims-list">
            {claims.map((claim, index) => (
              <div
                key={claim.id}
                className="claim-card card animate-fade-in-up"
                style={{ animationDelay: `${index * 0.05}s` }}
                id={`claim-card-${claim.id}`}
              >
                <div className="claim-card-content">
                  <div className="claim-item-info">
                    <Link
                      to={`/items/${claim.item?.id}`}
                      className="claim-item-title"
                    >
                      {claim.item?.title || 'Unknown Item'}
                    </Link>
                    <div className="claim-item-meta">
                      <span className={`badge badge-${claim.item?.type?.toLowerCase()}`}>
                        {titleCase(claim.item?.type)}
                      </span>
                      <span className="text-muted" style={{ fontSize: 'var(--text-xs)' }}>
                        {claim.item?.location}
                      </span>
                    </div>
                  </div>

                  <div className="claim-details">
                    <div className="claim-proof">
                      <span className="meta-label">Your proof</span>
                      <p className="proof-text">{claim.proofOfOwnership}</p>
                    </div>
                    <div className="claim-submitted">
                      <span className="meta-label">Submitted</span>
                      <span className="meta-value">{formatDate(claim.createdAt)}</span>
                    </div>
                  </div>

                  <div className="claim-status-section">
                    <span className={`status-pill status-pill--${claim.status?.toLowerCase()}`}>
                      <Icon name={getStatusIcon(claim.status)} size={13} />
                      {titleCase(claim.status)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
