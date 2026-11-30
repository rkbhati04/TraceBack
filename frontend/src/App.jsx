import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardPage from './pages/DashboardPage';

// The landing page stays eager so `/` paints immediately. Every other
// route is split into its own chunk and only downloaded when visited.
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ItemDetailPage = lazy(() => import('./pages/ItemDetailPage'));
const PostItemPage = lazy(() => import('./pages/PostItemPage'));
const MyClaimsPage = lazy(() => import('./pages/MyClaimsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

function PageLoader() {
  return (
    <div className="loading-container">
      <div className="loader"></div>
      <p>Loading...</p>
    </div>
  );
}

function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Auth pages — no navbar */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Pages with navbar */}
            <Route
              path="/"
              element={
                <AppLayout>
                  <DashboardPage />
                </AppLayout>
              }
            />
            <Route
              path="/items/:id"
              element={
                <AppLayout>
                  <ItemDetailPage />
                </AppLayout>
              }
            />
            <Route
              path="/post-item"
              element={
                <AppLayout>
                  <ProtectedRoute>
                    <PostItemPage />
                  </ProtectedRoute>
                </AppLayout>
              }
            />
            <Route
              path="/my-claims"
              element={
                <AppLayout>
                  <ProtectedRoute>
                    <MyClaimsPage />
                  </ProtectedRoute>
                </AppLayout>
              }
            />
            <Route
              path="/admin"
              element={
                <AppLayout>
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                </AppLayout>
              }
            />
          </Routes>
        </Suspense>
      </AuthProvider>
    </Router>
  );
}

export default App;
