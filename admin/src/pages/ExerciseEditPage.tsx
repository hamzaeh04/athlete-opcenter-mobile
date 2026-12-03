import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api.ts';
import { KINDS, label, PATTERNS, REGIONS, SPORTS, type Exercise, type ExerciseRow } from '../exercises.ts';

const EMPTY: Exercise = {
  id: '',
  name: '',
  primaryMuscles: null,
  kind: 'weighted',
  equipment: '',
  pattern: null,
  difficulty: null,
  sports: 'all',
  gender: 'all',
  threeRm: false,
  regions: [],
  environments: { full: { name: '', source: 'drafted' }, home: null, bodyweight: null },
  under16: null,
  notes: null,
  cues: [],
  musclewikiId: null,
  active: true,
  source: 'v3',
};

/** Exactly the fields the API accepts on a save; the GET also returns read-only metadata it would refuse. */
const EDITABLE = [
  'name',
  'primaryMuscles',
  'kind',
  'equipment',
  'pattern',
  'difficulty',
  'sports',
  'gender',
  'threeRm',
  'regions',
  'environments',
  'under16',
  'notes',
  'cues',
  'musclewikiId',
  'active',
] as const;

function payload(form: Exercise, isNew: boolean) {
  const fields = Object.fromEntries(EDITABLE.map((key) => [key, form[key]]));
  return isNew ? { id: form.id, ...fields } : fields;
}

/** Create or edit one exercise; edits apply to athletes' next workouts within a minute. */
export function ExerciseEditPage() {
  const { id = 'new' } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const [form, setForm] = useState<Exercise | null>(isNew ? EMPTY : null);
  const [all, setAll] = useState<ExerciseRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  // The cues box is edited as free text (blank lines while typing) and split into cues on save.
  const [cuesText, setCuesText] = useState<string | null>(null);

  useEffect(() => {
    api<ExerciseRow[]>('/v1/admin/exercises?active=true').then(setAll).catch(() => undefined);
    if (!isNew) {
      api<Exercise>(`/v1/admin/exercises/${id}`)
        .then(setForm)
        .catch((e: Error) => setError(e.message));
    }
  }, [id, isNew]);

  if (!form) return <p className="muted">{error ?? 'Loading…'}</p>;
  const set = <K extends keyof Exercise>(key: K, value: Exercise[K]) => {
    setSaved(false);
    setForm({ ...form, [key]: value });
  };
  const setVariant = (env: 'full' | 'home' | 'bodyweight', name: string | null) =>
    set('environments', { ...form.environments, [env]: name === null ? null : { name, source: 'drafted' } });

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const cues = (cuesText ?? form!.cues.join('\n'))
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 5);
      const body = payload({ ...form!, cues, environments: { ...form!.environments, full: { name: form!.environments.full.name || form!.name, source: form!.environments.full.source } } }, isNew);
      const result = await api<Exercise>(isNew ? '/v1/admin/exercises' : `/v1/admin/exercises/${id}`, { method: isNew ? 'POST' : 'PATCH', json: body });
      setForm(result);
      setCuesText(null);
      setSaved(true);
      if (isNew) navigate(`/exercises/${result.id}`, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const sportList = form.sports === 'all' ? [] : form.sports;

  return (
    <form onSubmit={save}>
      <div className="page-head">
        <h1>{isNew ? 'New exercise' : form.name}</h1>
        <Link to="/exercises" className="muted">
          ← All exercises
        </Link>
      </div>

      <section className="card grid">
        {isNew ? (
          <label>
            Id
            <input required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={form.id} onChange={(e) => set('id', e.target.value)} placeholder="cable-lateral-raise" />
            <span className="hint">Lowercase words joined by hyphens. Can't be changed later.</span>
          </label>
        ) : (
          <label>
            Id
            <input value={form.id} disabled />
          </label>
        )}
        <label>
          Name
          <input required value={form.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label>
          Primary muscles
          <input value={form.primaryMuscles ?? ''} onChange={(e) => set('primaryMuscles', e.target.value || null)} />
        </label>
        <label>
          Logged as
          <select value={form.kind} onChange={(e) => set('kind', e.target.value as Exercise['kind'])}>
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Full gym equipment
          <input required value={form.equipment} onChange={(e) => set('equipment', e.target.value)} />
        </label>
        <label>
          Movement pattern (swaps)
          <select value={form.pattern ?? ''} onChange={(e) => set('pattern', e.target.value || null)}>
            <option value="">None (no swaps)</option>
            {PATTERNS.map((p) => (
              <option key={p} value={p}>
                {label(p)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Difficulty (swap pool)
          <select value={form.difficulty ?? ''} onChange={(e) => set('difficulty', (e.target.value || null) as Exercise['difficulty'])}>
            <option value="">—</option>
            <option value="beginner">Beginner (14–15)</option>
            <option value="intermediate">Intermediate (all)</option>
            <option value="advanced">Advanced (16+)</option>
          </select>
        </label>
        <label>
          Gender
          <select value={form.gender} onChange={(e) => set('gender', e.target.value as Exercise['gender'])}>
            <option value="all">All</option>
            <option value="female">Female only</option>
            <option value="male">Male only</option>
          </select>
        </label>
        <label>
          Ages 14–15 do instead
          <select value={form.under16 ?? ''} onChange={(e) => set('under16', e.target.value || null)}>
            <option value="">— (same exercise)</option>
            {all
              .filter((e) => e.id !== form.id)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          MuscleWiki video id
          <input
            type="number"
            min={1}
            value={form.musclewikiId ?? ''}
            onChange={(e) => set('musclewikiId', e.target.value ? Number(e.target.value) : null)}
            placeholder="None: text cues only"
          />
        </label>
      </section>

      <section className="card">
        <h2>Sports and flags</h2>
        <div className="checks">
          <label className="check">
            <input type="checkbox" checked={form.sports === 'all'} onChange={(e) => set('sports', e.target.checked ? 'all' : [])} /> All sports
          </label>
          {SPORTS.map((sport) => (
            <label key={sport} className="check">
              <input
                type="checkbox"
                disabled={form.sports === 'all'}
                checked={sportList.includes(sport)}
                onChange={(e) => set('sports', e.target.checked ? [...sportList, sport] : sportList.filter((x) => x !== sport))}
              />{' '}
              {label(sport)}
            </label>
          ))}
          <label className="check">
            <input type="checkbox" checked={form.threeRm} onChange={(e) => set('threeRm', e.target.checked)} /> 3RM tested (★)
          </label>
          <label className="check">
            <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Active
          </label>
        </div>
        <h2 style={{ marginTop: 16 }}>Body regions it loads (injury swaps)</h2>
        <div className="checks">
          {REGIONS.map((region) => (
            <label key={region} className="check">
              <input
                type="checkbox"
                checked={form.regions.includes(region)}
                onChange={(e) => set('regions', e.target.checked ? [...form.regions, region] : form.regions.filter((r) => r !== region))}
              />{' '}
              {label(region)}
            </label>
          ))}
        </div>
      </section>

      <section className="card grid">
        <h2 className="span">Environments</h2>
        <label>
          Full gym
          <input value={form.environments.full.name} placeholder={form.name} onChange={(e) => setVariant('full', e.target.value)} />
        </label>
        {(['home', 'bodyweight'] as const).map((env) => (
          <label key={env}>
            {env === 'home' ? 'Home gym version' : 'Bodyweight version'}
            <input
              value={form.environments[env]?.name ?? ''}
              placeholder="Not available in this environment"
              onChange={(e) => setVariant(env, e.target.value === '' ? null : e.target.value)}
            />
            {form.environments[env] ? <span className="hint">Source: {form.environments[env]!.source}</span> : null}
          </label>
        ))}
      </section>

      <section className="card grid">
        <label className="span">
          Form cues (one per line, up to 5; shown with the video or when there is none)
          <textarea
            rows={4}
            value={cuesText ?? form.cues.join('\n')}
            onChange={(e) => {
              setSaved(false);
              setCuesText(e.target.value);
            }}
          />
        </label>
        <label className="span">
          Notes
          <textarea rows={2} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value || null)} />
        </label>
      </section>

      <div className="actions">
        {error ? <p className="error">{error}</p> : null}
        {saved ? <p className="ok-text">Saved. Athletes get it in their next workout.</p> : null}
        <button type="submit" className="primary inline" disabled={busy}>
          {busy ? 'Saving…' : isNew ? 'Create exercise' : 'Save changes'}
        </button>
      </div>

      {form.history?.length ? (
        <section className="card">
          <h2>Change history</h2>
          <ul className="history">
            {form.history.map((h, i) => (
              <li key={i}>
                <span className="muted small">
                  {new Date(h.at).toLocaleString()} · {h.adminEmail}
                </span>
                <div>
                  {h.action === 'create' ? 'Created' : `Changed ${Object.keys(h.changes).map(label).join(', ')}`}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </form>
  );
}
