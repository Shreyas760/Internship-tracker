import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <div className="card">
      <h1>Welcome, {user.name}</h1>
      <p className="muted">Your applications will appear here.</p>
    </div>
  );
}