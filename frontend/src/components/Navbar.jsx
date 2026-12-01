import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import './Navbar.css';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar" id="main-navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand" id="navbar-logo">
          <span className="brand-mark">
            <Icon name="brand" size={18} strokeWidth={1.6} />
          </span>
          <span className="brand-name">TraceBack</span>
        </Link>

        <div className={`navbar-menu${menuOpen ? ' open' : ''}`} id="navbar-menu">
          <div className="navbar-links">
            <Link to="/" className="nav-link" id="nav-browse">
              Browse items
            </Link>
            {/* Public preview pages: visible to everyone, actions gated. */}
            <Link to="/post-item" className="nav-link" id="nav-post">
              Post item
            </Link>
            <Link to="/my-claims" className="nav-link" id="nav-claims">
              My claims
            </Link>
            {isAdmin && (
              <Link to="/admin" className="nav-link nav-link-admin" id="nav-admin">
                Admin
              </Link>
            )}
          </div>

          <div className="navbar-actions">
            {isAuthenticated ? (
              <>
                <span className="navbar-user" id="navbar-username">
                  {user?.username}
                </span>
                <button
                  onClick={handleLogout}
                  className="btn btn-outline btn-sm"
                  id="btn-logout"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm" id="btn-login">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" id="btn-register">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile menu toggle */}
        <button
          className="mobile-toggle"
          id="mobile-menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="navbar-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </nav>
  );
}
