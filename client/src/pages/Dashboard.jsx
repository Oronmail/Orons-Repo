import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { PARAMS, statusFor, STATUS_LABEL } from '../lib/ranges.js';

export default function Dashboard() {
  const [pool, setPool] = useState(null);
  const [latest, setLatest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getPool(), api.getSamples()])
      .then(([p, samples]) => {
        setPool(p);
        setLatest(samples[0] || null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Loading…</p>;

  return (
    <div className="page">
      <h1>{pool?.name || 'My Pool'}</h1>

      {!latest ? (
        <div className="card empty">
          <p>No water tests yet.</p>
          <Link className="btn primary" to="/test">
            Run your first test
          </Link>
        </div>
      ) : (
        <>
          <p className="muted">
            Latest test: {new Date(latest.taken_at).toLocaleString()}
          </p>
          <div className="grid">
            {PARAMS.map((p) => {
              const value = latest[p.key];
              if (value === null || value === undefined) return null;
              const s = statusFor(p.key, value);
              return (
                <div key={p.key} className={`card stat ${s}`}>
                  <div className="stat-label">{p.label}</div>
                  <div className="stat-value">
                    {value}
                    {p.unit && <span className="unit"> {p.unit}</span>}
                  </div>
                  <div className={`pill ${s}`}>{STATUS_LABEL[s]}</div>
                  <div className="stat-ideal">
                    ideal {p.min}–{p.max}
                    {p.unit ? ` ${p.unit}` : ''}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="row gap">
            <Link className="btn primary" to="/test">
              New test
            </Link>
            <Link className="btn" to="/history">
              View history
            </Link>
          </div>

          {latest.advice && (
            <div className="card">
              <h3>Last advice</h3>
              <p className="muted small">From your latest test — open History for the full note.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
