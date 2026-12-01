import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { claimsAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { useAuthGate } from '../hooks/useAuthGate';
import Icon from '../components/Icon';
import { readPendingIntent, clearPendingIntent } from '../utils/pendingIntent';
import { seedItems } from '../data/items';
import './ItemDetail.css';

export default function ItemDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { requireAuth } = useAuthGate();

  // Items are bundled with the app, so no fetch is needed.
  const item = seedItems.find((entry) => String(entry.id) === String(id));

  // Claim form state
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimProof, setClaimProof] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState('');
  const [claimError, setClaimError] = useState('');

  // After signing in, resume a claim the visitor started before login.
  useEffect(() => {
    if (!isAuthenticated) return;
    const intent = readPendingIntent('claim');
    if (intent && String(intent.itemId) === String(id)) {
      if (intent.proof) setClaimProof(intent.proof);
      setShowClaimForm(true);
      clearPendingIntent();
    }
  }, [isAuthenticated, id]);

  const handleClaimClick = () => {
    if (!isAuthenticated) {
      requireAuth({
        type: 'claim',
        redirectTo: `/items/${id}`,
        itemId: id,
        proof: claimProof,
      });
      return;
    }
    setShowClaimForm((v) => !v);
  };

  const handleSubmitClaim = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      requireAuth({
        type: 'claim',
        redirectTo: `/items/${id}`,
        itemId: id,
        proof: claimProof,
      });
      return;
    }

    if (!claimProof.trim()) {
      setClaimError('Please provide proof of ownership.');
      return;
    }

    setClaimLoading(true);
    setClaimError('');
    try {
      await claimsAPI.submit(id, { proofOfOwnership: claimProof });
      setClaimSuccess('Claim submitted successfully! You can track it in My Claims.');
      setShowClaimForm(false);
      setClaimProof('');
    } catch (err) {
      setClaimError(
        err.response?.data?.message || 'Failed to submit claim. Please try again.'
      );
    } finally {
      setClaimLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCategory = (cat) => {
    if (!cat) return '';
    return cat.charAt(0) + cat.slice(1).toLowerCase();
  };

  const titleCase = (value) =>
    value ? value.charAt(0) + value.slice(1).toLowerCase() : '';

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('/uploads/')) return `http://localhost:8080${url}`;
    return url;
  };

  if (!item) {
    return (
      <div className="page-content container">
        <div className="alert alert-error">Item not found.</div>
        <Link to="/" className="btn btn-outline mt-md">
          <Icon name="arrowLeft" size={16} /> Back to Browse
        </Link>
      </div>
    );
  }

  const isLost = item.type === 'LOST';
  const typeClass = isLost ? 'lost' : 'found';
  const isOwner = user?.username === item.reporter?.username;
  const canClaim =
    !isOwner &&
    item.type === 'FOUND' &&
    item.status === 'ACTIVE';

  return (
    <div className="page-content">
      <div className="container">
        <Link to="/" className="back-link" id="back-to-dashboard">
          <Icon name="arrowLeft" size={16} /> Back to Browse
        </Link>

        <div className="item-detail animate-fade-in-up">
          <div className="item-detail-main">
            {/* Image */}
            {item.imageUrl && (
              <div className="detail-image">
                <img src={getImageUrl(item.imageUrl)} alt={item.title} />
              </div>
            )}

            {/* Content */}
            <div className="detail-content">
              <div className="detail-badges">
                <span className={`badge badge-${typeClass}`}>{titleCase(item.type)}</span>
                <span className={`badge badge-${item.status?.toLowerCase()}`}>
                  {titleCase(item.status)}
                </span>
              </div>

              <h1 className="detail-title">{item.title}</h1>
              <p className="detail-category">{formatCategory(item.category)}</p>
              <p className="detail-description">{item.description}</p>

              <div className="detail-meta-grid">
                <div className="detail-meta-item">
                  <span className="meta-label">Location</span>
                  <span className="meta-value">{item.location}</span>
                </div>
                <div className="detail-meta-item">
                  <span className="meta-label">Date Occurred</span>
                  <span className="meta-value">{formatDate(item.dateOccurred)}</span>
                </div>
                <div className="detail-meta-item">
                  <span className="meta-label">Posted</span>
                  <span className="meta-value">{formatDate(item.createdAt)}</span>
                </div>
                <div className="detail-meta-item">
                  <span className="meta-label">Reported By</span>
                  <span className="meta-value">{item.reporter?.username || 'Unknown'}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="detail-actions">
                {canClaim && !claimSuccess && (
                  <button
                    className="btn btn-found btn-lg"
                    onClick={handleClaimClick}
                    id="btn-submit-claim"
                  >
                    <Icon name={showClaimForm ? 'x' : 'ticket'} size={18} />
                    {showClaimForm ? 'Cancel' : 'Claim This Item'}
                  </button>
                )}
                {canClaim && !claimSuccess && !isAuthenticated && (
                  <p
                    className="text-muted"
                    style={{ fontSize: 'var(--text-sm)', marginTop: 'var(--space-sm)' }}
                  >
                    You’ll be asked to sign in to claim this item.
                  </p>
                )}
              </div>

              {/* Success Message */}
              {claimSuccess && (
                <div className="alert alert-success mt-md">{claimSuccess}</div>
              )}

              {/* Claim Form */}
              {showClaimForm && (
                <form
                  onSubmit={handleSubmitClaim}
                  className="claim-form animate-fade-in-up"
                  id="claim-form"
                >
                  <h3>Submit your claim</h3>
                  <p className="text-secondary" style={{ fontSize: 'var(--text-sm)', marginBottom: 'var(--space-md)' }}>
                    Please describe why you believe this item belongs to you. Include any identifying details.
                  </p>
                  {claimError && (
                    <div className="alert alert-error mb-md">{claimError}</div>
                  )}
                  <div className="form-group">
                    <label className="form-label" htmlFor="proof-of-ownership">
                      Proof of Ownership
                    </label>
                    <textarea
                      className="form-input"
                      id="proof-of-ownership"
                      value={claimProof}
                      onChange={(e) => setClaimProof(e.target.value)}
                      placeholder="Describe the item in detail: colour, brand, unique marks, contents."
                      rows={4}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-found"
                    disabled={claimLoading}
                    id="btn-confirm-claim"
                  >
                    {claimLoading ? 'Submitting…' : 'Submit Claim'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
