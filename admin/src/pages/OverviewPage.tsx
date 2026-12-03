import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import { SECTIONS } from '../sections.ts';

interface Sport {
  id: string;
  name: string;
  status: 'live' | 'coming_soon';
  positions: string[];
}

export function OverviewPage() {
  const [sports, setSports] = useState<Sport[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Sport[]>('/v1/sports')
      .then(setSports)
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <>
      <h1>Overview</h1>
      <section className="card">
        <h2>Sports</h2>
        {error ? <p className="error">{error}</p> : null}
        {!sports && !error ? <p className="muted">Loading…</p> : null}
        {sports ? (
          <table>
            <thead>
              <tr>
                <th>Sport</th>
                <th>Status</th>
                <th>Positions</th>
              </tr>
            </thead>
            <tbody>
              {sports.map((sport) => (
                <tr key={sport.id}>
                  <td>{sport.name}</td>
                  <td>
                    <span className={`badge ${sport.status === 'live' ? 'ok' : ''}`}>{sport.status === 'live' ? 'Live' : 'Coming soon'}</span>
                  </td>
                  <td className="muted">{sport.positions.join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
      <section className="card">
        <h2>Tools</h2>
        <ul className="plain">
          {SECTIONS.filter((s) => s.milestone).map((s) => (
            <li key={s.path}>
              {s.label} <span className="muted small">· {s.milestone}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function UpcomingPage({ title, milestone }: { title: string; milestone: string }) {
  return (
    <>
      <h1>{title}</h1>
      <section className="card">
        <p className="muted">This tool is delivered in {milestone}.</p>
      </section>
    </>
  );
}
