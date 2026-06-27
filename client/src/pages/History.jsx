import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { PARAMS, statusFor, STATUS_LABEL } from '../lib/ranges.js';
import Markdown from '../components/Markdown.jsx';

export default function History() {
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState(null);
  const [adviceLoading, setAdviceLoading] = useState(null);

  function load() {
    return api.getSamples().then(setSamples);
  }

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  async function remove(id) {
    if (!confirm('Delete this test?')) return;
    await api.deleteSample(id);
    setSamples((s) => s.filter((x) => x.id !== id));
  }

  async function getAdvice(id) {
    setAdviceLoading(id);
    try {
      await api.getAdvice(id);
      await load();
    } finally {
      setAdviceLoading(null);
    }
  }

  if (loading) return <p className="muted">Loading…</p>;

  return (
    <div className="page">
      <h1>Test history</h1>
      {samples.length === 0 ? (
        <div className="card empty">
          <p>No tests recorded yet.</p>
          <Link className="btn primary" to="/test">
            Run a test
          </Link>
        </div>
      ) : (
        samples.map((s) => {
          const open = openId === s.id;
          return (
            <div key={s.id} className="card">
              <button className="historyhead" onClick={() => setOpenId(open ? null : s.id)}>
                <div>
                  <div className="historydate">{new Date(s.taken_at).toLocaleString()}</div>
                  <div className="chips">
                    {PARAMS.map((p) => {
                      const v = s[p.key];
                      if (v === null || v === undefined) return null;
                      const st = statusFor(p.key, v);
                      return (
                        <span key={p.key} className={`chip ${st}`} title={STATUS_LABEL[st]}>
                          {p.label.split(' ')[0]} {v}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <span className="chevron">{open ? '▲' : '▼'}</span>
              </button>

              {open && (
                <div className="historybody">
                  {s.photo && (
                    <div className="preview">
                      <img src={`/uploads/${s.photo}`} alt="test strip" />
                    </div>
                  )}
                  <table className="readings">
                    <tbody>
                      {PARAMS.map((p) => {
                        const v = s[p.key];
                        const st = statusFor(p.key, v);
                        return (
                          <tr key={p.key}>
                            <td>{p.label}</td>
                            <td>{v ?? '—'}{v != null && p.unit ? ` ${p.unit}` : ''}</td>
                            <td>
                              <span className={`pill ${st}`}>{STATUS_LABEL[st]}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {s.analysis_notes && <p className="muted small">Notes: {s.analysis_notes}</p>}

                  {s.advice ? (
                    <div className="advice">
                      <h4>Treatment advice</h4>
                      <Markdown text={s.advice} />
                    </div>
                  ) : (
                    <button
                      className="btn primary"
                      onClick={() => getAdvice(s.id)}
                      disabled={adviceLoading === s.id}
                    >
                      {adviceLoading === s.id ? 'Thinking…' : 'Ask Claude for advice'}
                    </button>
                  )}

                  <div className="row gap" style={{ marginTop: 16 }}>
                    <button className="btn danger" onClick={() => remove(s.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
