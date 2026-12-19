import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../api/applications';
import { getErrorMessage } from '../api/client';
import { STATUSES } from '../constants/statuses';
import DeadlineList from '../components/DeadlineList';

// The API returns byStatus as [{ status, count }, ...].
// Convert it to { applied: 5, oa: 3, ... } so lookups by status are easy.
const toCounts = (byStatus) =>
  Array.isArray(byStatus)
    ? Object.fromEntries(byStatus.map(({ status, count }) => [status, count]))
    : byStatus ?? {};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getStats().then(setStats).catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="muted">Loading…</p>;

  const counts = toCounts(stats.byStatus);

  return (
    <>
      <div className="page-header">
        <h1>Dashboard</h1>
        <Link to="/applications/new" className="btn">+ Add application</Link>
      </div>

      {stats.total === 0 ? (
        <div className="card">
          <p>You haven't added any applications yet.</p>
          <Link to="/applications/new">Add your first one</Link>
        </div>
      ) : (
        <>
          <div className="stat-grid">
            <Link to="/applications" className="stat-card">
              <strong>{stats.total}</strong>
              <span>Total</span>
            </Link>
            {STATUSES.map((s) => (
              <Link key={s.value} to={`/applications?status=${s.value}`} className="stat-card">
                <strong>{counts[s.value] ?? 0}</strong>
                <span>{s.label}</span>
              </Link>
            ))}
          </div>
          <div className="two-col">
            <DeadlineList
              title="Due in the next 7 days"
              items={stats.upcoming}
              emptyText="Nothing due this week."
            />
            <DeadlineList
              title="Overdue"
              items={stats.overdue}
              emptyText="No overdue deadlines."
              danger
            />
          </div>
        </>
      )}
    </>
  );
}