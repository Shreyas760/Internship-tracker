import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="navbar">
        <Link to="/" className="brand">Internship Tracker</Link>
        <div className="nav-right">
          <span className="muted">{user.name}</span>
          <button className="btn btn-secondary" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}