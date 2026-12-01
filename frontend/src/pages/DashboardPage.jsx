import { useState } from 'react';
import { Link } from 'react-router-dom';
import { seedItems } from '../data/items';
import ItemCard from '../components/ItemCard';
import Icon from '../components/Icon';
import './Dashboard.css';

const CATEGORIES = ['ALL', 'ELECTRONICS', 'DOCUMENTS', 'WALLET', 'KEYS', 'CLOTHING', 'BOOKS', 'OTHER'];
const TYPES = ['ALL', 'LOST', 'FOUND'];

export default function DashboardPage() {
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');

  // Items are bundled with the app, so the page renders immediately with
  // no API request. Edit `src/data/items.js` to change the catalogue.
  const items = seedItems;

  // Filter items based on search, category, and type
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !search ||
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase()) ||
      item.location?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      filterCategory === 'ALL' || item.category === filterCategory;

    const matchesType = filterType === 'ALL' || item.type === filterType;

    return matchesSearch && matchesCategory && matchesType;
  });

  // Stats
  const totalLost = items.filter((i) => i.type === 'LOST').length;
  const totalFound = items.filter((i) => i.type === 'FOUND').length;
  const totalResolved = items.filter((i) => i.status === 'RESOLVED').length;

  return (
    <div className="page-content">
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-content animate-fade-in-up">
            <h1 className="hero-title">
              Find what’s lost.
              <br />
              Return what’s found.
            </h1>
            <p className="hero-subtitle">
              A community desk for lost and found items.
            </p>
            <div className="hero-actions">
              <Link to="/post-item" className="btn btn-primary btn-lg" id="hero-post-btn">
                <Icon name="plus" size={18} /> Report an item
              </Link>
              <a href="#catalogue" className="btn btn-outline btn-lg">
                Browse the list
              </a>
            </div>
          </div>
          <div className="hero-stats">
            <div className="stat-card">
              <span className="stat-number">{totalLost}</span>
              <span className="stat-label">Lost items</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{totalFound}</span>
              <span className="stat-label">Found items</span>
            </div>
            <div className="stat-card">
              <span className="stat-number">{totalResolved}</span>
              <span className="stat-label">Returned to owners</span>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Section */}
      <section className="container mt-2xl">
        <div className="filters-bar" id="filters-bar">
          <div className="search-box">
            <Icon name="search" size={18} />
            <input
              className="search-input"
              type="text"
              placeholder="Search items by title, description, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              id="search-input"
            />
          </div>
          <div className="filter-selects">
            <select
              className="form-input filter-select"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              id="filter-category"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Categories' : cat.charAt(0) + cat.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            <select
              className="form-input filter-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              id="filter-type"
            >
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'ALL' ? 'All Types' : type}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Items Grid */}
      <section className="container mt-lg" id="catalogue">
        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-seal">
              <Icon name="search" size={28} />
            </div>
            <h3>No items found</h3>
            <p>
              {search || filterCategory !== 'ALL' || filterType !== 'ALL'
                ? 'Try adjusting your filters or search query.'
                : 'Be the first to report a lost or found item!'}
            </p>
          </div>
        ) : (
          <>
            <p className="results-count" style={{ marginBottom: 'var(--space-md)' }}>
              Showing {filteredItems.length} of {items.length} items
            </p>
            <div className="items-grid">
              {filteredItems.map((item, index) => (
                <div
                  key={item.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <ItemCard item={item} />
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
