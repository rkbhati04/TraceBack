import { Link } from 'react-router-dom';
import Icon from './Icon';
import './ItemCard.css';

const titleCase = (value) =>
  value ? value.charAt(0) + value.slice(1).toLowerCase() : '';

export default function ItemCard({ item }) {
  const isLost = item.type === 'LOST';
  const typeClass = isLost ? 'lost' : 'found';
  const statusClass = item.status ? item.status.toLowerCase() : 'active';

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('/uploads/')) return `http://localhost:8080${url}`;
    return url;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatCategory = (cat) => {
    if (!cat) return '';
    return cat.charAt(0) + cat.slice(1).toLowerCase();
  };

  return (
    <Link to={`/items/${item.id}`} className={`item-card ${typeClass}`} id={`item-card-${item.id}`}>
      {item.imageUrl && (
        <div className="item-card-image">
          <img src={getImageUrl(item.imageUrl)} alt={item.title} />
        </div>
      )}
      <div className="item-card-body">
        <div className="item-card-tags">
          <span className={`badge badge-${typeClass}`}>{titleCase(item.type)}</span>
          <span className={`badge badge-${statusClass}`}>{titleCase(item.status)}</span>
        </div>
        <h3 className="item-card-title">{item.title}</h3>
        <span className="item-card-category">{formatCategory(item.category)}</span>
        <div className="item-card-meta">
          <div className="meta-item">
            <Icon name="pin" size={14} />
            <span>{item.location}</span>
          </div>
          <div className="meta-item">
            <Icon name="calendar" size={14} />
            <span>{formatDate(item.dateOccurred)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
