import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api.ts';
import { KINDS, label, type ExerciseRow } from '../exercises.ts';

/** The Exercise Library: search, filter, and open an exercise to edit it. */
export function ExercisesPage() {
  const [rows, setRows] = useState<ExerciseRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [show, setShow] = useState<'active' | 'inactive' | 'all'>('active');

  useEffect(() => {
    api<ExerciseRow[]>('/v1/admin/exercises')
      .then(setRows)
      .catch((e: Error) => setError(e.message));
  }, []);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (rows ?? [])
      .filter((r) => show === 'all' || (show === 'active' ? r.active : !r.active))
      .filter((r) => !needle || r.name.toLowerCase().includes(needle) || r.id.includes(needle));
  }, [rows, search, show]);

  return (
    <>
      <div className="page-head">
        <h1>Exercise Library</h1>
        <Link to="/exercises/new" className="button">
          New exercise
        </Link>
      </div>
      <section className="card">
        <div className="toolbar">
          <input placeholder="Search by name or id" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search exercises" />
          <select value={show} onChange={(e) => setShow(e.target.value as typeof show)} aria-label="Show">
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
            <option value="all">All</option>
          </select>
          <span className="muted small">{rows ? `${visible.length} of ${rows.length}` : ''}</span>
        </div>
        {error ? <p className="error">{error}</p> : null}
        {!rows && !error ? <p className="muted">Loading…</p> : null}
        {rows ? (
          <table>
            <thead>
              <tr>
                <th>Exercise</th>
                <th>Logged as</th>
                <th>Movement pattern</th>
                <th>Video</th>
                <th>Used in</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className={r.active ? '' : 'inactive'}>
                  <td>
                    <Link to={`/exercises/${r.id}`}>{r.name}</Link>
                    {r.threeRm ? <span className="star" title="3RM tested"> ★</span> : null}
                    <div className="muted small">{r.id}</div>
                  </td>
                  <td>{KINDS.find((k) => k.value === r.kind)?.label}</td>
                  <td className="muted">{r.pattern ? label(r.pattern) : '—'}</td>
                  <td>{r.hasVideo ? <span className="badge ok">Video</span> : <span className="badge">Cues only</span>}</td>
                  <td className="muted small">{r.usedIn.map(label).join(', ') || '—'}</td>
                  <td className="muted small">{r.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </>
  );
}
