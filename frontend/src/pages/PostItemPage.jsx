import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { itemsAPI, uploadAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import { useAuthGate } from '../hooks/useAuthGate';
import Icon from '../components/Icon';
import { readPendingIntent, clearPendingIntent } from '../utils/pendingIntent';
import './PostItem.css';

const CATEGORIES = ['ELECTRONICS', 'DOCUMENTS', 'WALLET', 'KEYS', 'CLOTHING', 'BOOKS', 'OTHER'];

export default function PostItemPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { isAuthenticated } = useAuth();
  const { requireAuth } = useAuthGate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'LOST',
    category: 'ELECTRONICS',
    location: '',
    dateOccurred: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [apiError, setApiError] = useState('');
  const [restored, setRestored] = useState(false);

  // If a guest filled this out and then signed in, restore their draft.
  useEffect(() => {
    if (!isAuthenticated) return;
    const intent = readPendingIntent('post-item');
    if (intent?.draft) {
      setForm((prev) => ({ ...prev, ...intent.draft }));
      setRestored(true);
      clearPendingIntent();
    }
  }, [isAuthenticated]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
    setApiError('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setErrors({ ...errors, image: 'Please select an image file (JPG, PNG, etc.)' });
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors({ ...errors, image: 'Image must be under 5MB' });
      return;
    }

    setImageFile(file);
    setErrors({ ...errors, image: '' });

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validate = () => {
    const newErrors = {};
    if (!form.title.trim()) newErrors.title = 'Title is required';
    if (!form.description.trim()) newErrors.description = 'Description is required';
    if (!form.location.trim()) newErrors.location = 'Location is required';
    if (!form.dateOccurred) newErrors.dateOccurred = 'Date is required';
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Guests can fill the form, but publishing requires an account. Save the
    // draft and send them to login; this page restores it on return.
    if (!requireAuth({ type: 'post-item', redirectTo: '/post-item', draft: form })) {
      return;
    }

    setLoading(true);
    setApiError('');

    try {
      let imageUrl = null;

      // Upload image first if one was selected
      if (imageFile) {
        setUploadProgress('Uploading image…');
        const uploadRes = await uploadAPI.uploadImage(imageFile);
        imageUrl = uploadRes.data.url;
      }

      // Submit the item
      setUploadProgress('Posting item…');
      const payload = {
        ...form,
        imageUrl: imageUrl,
      };
      await itemsAPI.create(payload);
      navigate('/');
    } catch (err) {
      console.error('Post item error:', err.response?.data || err);
      const data = err.response?.data;
      if (data?.errors) {
        const fieldMessages = Object.entries(data.errors)
          .map(([field, msg]) => `${field}: ${msg}`)
          .join('. ');
        setApiError(fieldMessages);
      } else {
        setApiError(
          data?.message || data?.error || `Failed to post item (${err.response?.status || 'network error'}). Please try again.`
        );
      }
    } finally {
      setLoading(false);
      setUploadProgress('');
    }
  };

  return (
    <div className="page-content">
      <div className="container">
        <Link to="/" className="back-link">
          <Icon name="arrowLeft" size={16} /> Back to Browse
        </Link>

        <div className="post-item-container animate-fade-in-up">
          <div className="post-item-header">
            <h1 className="heading-2">Report an item</h1>
            <p className="text-secondary">
              Tell us what you lost or found, and where it happened.
            </p>
          </div>

          {!isAuthenticated && (
            <div className="notice notice--info mb-lg">
              <Icon name="lock" size={18} className="notice-icon" />
              <span>
                <strong>Browsing as a guest.</strong> Fill out the form now. When
                you submit, we’ll save your draft and bring you back here after
                you sign in.
              </span>
            </div>
          )}

          {restored && (
            <div className="notice notice--success mb-lg">
              <Icon name="check" size={18} className="notice-icon" />
              <span>
                <strong>Draft restored.</strong> Please re-attach your photo if you
                added one, then submit.
              </span>
            </div>
          )}

          {apiError && <div className="alert alert-error mb-lg">{apiError}</div>}

          <form onSubmit={handleSubmit} id="post-item-form">
            {/* Type Selection */}
            <div className="case-type">
              <button
                type="button"
                className={`case-option ${form.type === 'LOST' ? 'is-active is-lost' : ''}`}
                onClick={() => setForm({ ...form, type: 'LOST' })}
                id="type-lost"
              >
                <span className="case-option-icon">
                  <Icon name="lost" size={20} />
                </span>
                <span className="case-option-body">
                  <span className="case-option-title">I lost something</span>
                  <span className="case-option-desc">Open a lost report</span>
                </span>
              </button>
              <button
                type="button"
                className={`case-option ${form.type === 'FOUND' ? 'is-active is-found' : ''}`}
                onClick={() => setForm({ ...form, type: 'FOUND' })}
                id="type-found"
              >
                <span className="case-option-icon">
                  <Icon name="found" size={20} />
                </span>
                <span className="case-option-body">
                  <span className="case-option-title">I found something</span>
                  <span className="case-option-desc">Log a found item</span>
                </span>
              </button>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="post-title">
                  Title <span className="required">*</span>
                </label>
                <input
                  className={`form-input ${errors.title ? 'error' : ''}`}
                  type="text"
                  id="post-title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g., Blue iPhone 15 Pro"
                />
                {errors.title && <span className="form-error">{errors.title}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="post-category">
                  Category <span className="required">*</span>
                </label>
                <select
                  className="form-input"
                  id="post-category"
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0) + cat.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-description">
                Description <span className="required">*</span>
              </label>
              <textarea
                className={`form-input ${errors.description ? 'error' : ''}`}
                id="post-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Provide a detailed description: colour, brand, distinguishing features."
                rows={4}
              />
              {errors.description && (
                <span className="form-error">{errors.description}</span>
              )}
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="post-location">
                  Location <span className="required">*</span>
                </label>
                <input
                  className={`form-input ${errors.location ? 'error' : ''}`}
                  type="text"
                  id="post-location"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g., Central Library, 2nd Floor"
                />
                {errors.location && (
                  <span className="form-error">{errors.location}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="post-date">
                  Date occurred <span className="required">*</span>
                </label>
                <input
                  className={`form-input ${errors.dateOccurred ? 'error' : ''}`}
                  type="date"
                  id="post-date"
                  name="dateOccurred"
                  value={form.dateOccurred}
                  onChange={handleChange}
                />
                {errors.dateOccurred && (
                  <span className="form-error">{errors.dateOccurred}</span>
                )}
              </div>
            </div>

            {/* Image Upload */}
            <div className="form-group">
              <label className="form-label">
                Photo <span className="text-muted">(optional)</span>
              </label>

              {!imagePreview ? (
                <div
                  className="image-upload-area"
                  onClick={() => fileInputRef.current?.click()}
                  id="image-upload-area"
                >
                  <div className="upload-seal">
                    <Icon name="upload" size={26} />
                  </div>
                  <p className="upload-text">Click to upload an image</p>
                  <p className="upload-hint">JPG, PNG or WebP, max 5MB</p>
                </div>
              ) : (
                <div className="image-preview-area">
                  <img src={imagePreview} alt="Preview" className="image-preview" />
                  <button
                    type="button"
                    className="btn btn-sm btn-danger image-remove-btn"
                    onClick={removeImage}
                    id="btn-remove-image"
                  >
                    <Icon name="x" size={14} /> Remove
                  </button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ display: 'none' }}
                id="post-image-input"
              />
              {errors.image && <span className="form-error">{errors.image}</span>}
            </div>

            <button
              type="submit"
              className={`btn btn-lg post-submit ${form.type === 'LOST' ? 'btn-lost' : 'btn-found'}`}
              disabled={loading}
              id="btn-submit-item"
            >
              {loading
                ? uploadProgress || 'Posting…'
                : !isAuthenticated
                  ? `Sign in and post ${form.type === 'LOST' ? 'lost' : 'found'} item`
                  : `Post ${form.type === 'LOST' ? 'lost' : 'found'} item`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
