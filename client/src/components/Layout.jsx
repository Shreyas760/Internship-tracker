import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="navbar">
        <div className="nav-left">
          <Link to="/" className="brand">Internship Tracker</Link>
          <NavLink to="/" end className="nav-link">Dashboard</NavLink>
          <NavLink to="/applications" end className="nav-link">Applications</NavLink>
          <NavLink to="/board" className="nav-link">Board</NavLink>
        </div>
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