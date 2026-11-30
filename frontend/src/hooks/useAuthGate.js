import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { savePendingIntent } from '../utils/pendingIntent';

/**
 * Gate an action behind authentication.
 *
 * Usage:
 *   const { requireAuth, goToLogin } = useAuthGate();
 *   if (!requireAuth({ type: 'post-item', redirectTo: '/post-item', draft })) return;
 */
export function useAuthGate() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const goToLogin = (redirectTo = '/') => {
    navigate(`/login?redirect=${encodeURIComponent(redirectTo)}`);
  };

  const requireAuth = (intent) => {
    if (isAuthenticated) return true;

    if (intent) {
      savePendingIntent(intent);
    }
    goToLogin(intent?.redirectTo || '/');
    return false;
  };

  return { requireAuth, goToLogin, isAuthenticated };
}
