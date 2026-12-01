import axios from 'axios';

// The backend runs on a free tier that sleeps after a period of inactivity.
// A cold start can take 30 to 60 seconds, so a short timeout guarantees a
// failure exactly when the visitor first needs the server. Use a generous
// default and an even longer budget for sign in and registration, which are
// the first requests a returning visitor makes.
const DEFAULT_TIMEOUT = 20000;
const AUTH_TIMEOUT = 75000;

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: DEFAULT_TIMEOUT,
});

// Request interceptor: attach JWT token from localStorage
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('traceback_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 (expired token, etc.)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    // Auth endpoints manage their own errors: a failed login/register must
    // not trigger a redirect, and /auth/me is handled by AuthContext.
    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/me');

    if (error.response && error.response.status === 401 && !isAuthEndpoint) {
      // Token may be expired. Clean up and redirect to login
      localStorage.removeItem('traceback_token');
      localStorage.removeItem('traceback_user');
      // Only redirect if not already on an auth page, and remember where
      // the visitor was so they can resume after signing in.
      const current = window.location.pathname + window.location.search;
      if (!current.startsWith('/login') && !current.startsWith('/register')) {
        window.location.href = `/login?redirect=${encodeURIComponent(current)}`;
      }
    }
    return Promise.reject(error);
  }
);

export default API;

// Wake the free-tier server before the visitor submits a form. Fire and
// forget: the request either warms the instance or fails harmlessly.
let warmUpRequest = null;
export const warmUp = () => {
  if (warmUpRequest) return warmUpRequest;
  warmUpRequest = API.get('/items', { timeout: AUTH_TIMEOUT }).catch(() => {});
  return warmUpRequest;
};

// ========== Auth API ==========
export const authAPI = {
  login: (credentials) => API.post('/auth/login', credentials, { timeout: AUTH_TIMEOUT }),
  register: (userData) => API.post('/auth/register', userData, { timeout: AUTH_TIMEOUT }),
  me: () => API.get('/auth/me', { timeout: AUTH_TIMEOUT }),
  forgotPassword: (email) =>
    API.post('/auth/forgot-password', { email }, { timeout: AUTH_TIMEOUT }),
  resetPassword: (token, password) =>
    API.post('/auth/reset-password', { token, password }, { timeout: AUTH_TIMEOUT }),
};

// ========== Items API ==========
export const itemsAPI = {
  getAll: () => API.get('/items'),
  getById: (id) => API.get(`/items/${id}`),
  create: (itemData) => API.post('/items', itemData),
  update: (id, itemData) => API.put(`/items/${id}`, itemData),
  delete: (id) => API.delete(`/items/${id}`),
};

// ========== Claims API ==========
export const claimsAPI = {
  submit: (itemId, claimData) => API.post(`/items/${itemId}/claims`, claimData),
  getMyClaims: () => API.get('/claims/my-claims'),
  getAllClaims: () => API.get('/admin/claims'),
  updateStatus: (claimId, status) =>
    API.put(`/admin/claims/${claimId}/status?status=${status}`),
};

// ========== Upload API ==========
export const uploadAPI = {
  uploadImage: async (file) => {
    // Generate a unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
    const filePath = `public/${fileName}`;

    // Load the Supabase SDK only when an upload actually happens, so it
    // stays out of the initial bundle.
    const { supabase } = await import('./supabaseClient');

    // Upload to Supabase 'items' bucket
    const { data, error } = await supabase.storage
      .from('items')
      .upload(filePath, file);

    if (error) {
      throw error;
    }

    // Get the public URL
    const { data: { publicUrl } } = supabase.storage
      .from('items')
      .getPublicUrl(filePath);

    // Return in the same format the UI expects: { data: { url: ... } }
    return { data: { url: publicUrl } };
  },
};
