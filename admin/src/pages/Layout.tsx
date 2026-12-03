import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth.tsx';
import { SECTIONS } from '../sections.ts';

/** Every page behind sign-in; the sign-in page is the only one outside. */
export function Layout() {
  const { admin, loading, signOut } = useAuth();
  const location = useLocation();

  if (loading) return <div className="center muted">Loading…</div>;
  if (!admin) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          Athlete<span>OpCenter</span>
        </div>
        <nav>
          {SECTIONS.map((section) => (
            <NavLink key={section.path} to={section.path} end={section.end} className="nav-link">
              {section.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="muted small">{admin.email}</div>
          <button type="button" className="link" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
