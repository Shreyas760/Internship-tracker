import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { formatDate } from '../utils/format';

export default function DeadlineList({ title, items, emptyText, danger }) {
  return (
    <div className="card">
      <h2 className={danger ? 'danger-title' : ''}>{title}</h2>
      {!items || items.length === 0 ? (
        <p className="muted">{emptyText}</p>
      ) : (
        <ul className="plain-list">
          {items.map((a) => (
            <li key={a._id}>
              <Link to={`/applications/${a._id}`}>{a.company} · {a.role}</Link>
              <span className="muted">
                <StatusBadge status={a.status} /> {formatDate(a.deadline)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}