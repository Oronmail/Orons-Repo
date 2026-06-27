import { useEffect, useState } from 'react';
import { api } from '../api.js';

const FIELDS = [
  { key: 'name', label: 'Pool name', type: 'text' },
  { key: 'sanitizer_type', label: 'Sanitizer', type: 'text', placeholder: 'Chlorine, Salt, Bromine…' },
  { key: 'surface_type', label: 'Surface', type: 'text', placeholder: 'Plaster, Vinyl, Fibreglass…' },
  { key: 'location', label: 'Location', type: 'text', placeholder: 'Backyard, Indoor…' },
  { key: 'volume_liters', label: 'Volume (liters)', type: 'number', step: 1 },
  { key: 'length_m', label: 'Length (m)', type: 'number', step: 0.1 },
  { key: 'width_m', label: 'Width (m)', type: 'number', step: 0.1 },
  { key: 'avg_depth_m', label: 'Avg depth (m)', type: 'number', step: 0.1 },
];

export default function Pool() {
  const [pool, setPool] = useState(null);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.getPool().then(setPool);
  }, []);

  if (!pool) return <p className="muted">Loading…</p>;

  function setField(key, value) {
    setPool((p) => ({ ...p, [key]: value }));
    setStatus('');
  }

  async function save(e) {
    e.preventDefault();
    setStatus('saving');
    try {
      const saved = await api.savePool(pool);
      setPool(saved);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  function estimateVolume() {
    const l = Number(pool.length_m);
    const w = Number(pool.width_m);
    const d = Number(pool.avg_depth_m);
    if (l && w && d) setField('volume_liters', Math.round(l * w * d * 1000));
  }

  return (
    <div className="page">
      <h1>Pool details</h1>
      <form className="card" onSubmit={save}>
        <div className="formgrid">
          {FIELDS.map((f) => (
            <label key={f.key} className="field">
              <span>{f.label}</span>
              <input
                type={f.type}
                step={f.step}
                placeholder={f.placeholder}
                value={pool[f.key] ?? ''}
                onChange={(e) => setField(f.key, e.target.value)}
              />
            </label>
          ))}
        </div>
        <button type="button" className="btn" onClick={estimateVolume}>
          Estimate volume from dimensions
        </button>

        <label className="field">
          <span>Notes</span>
          <textarea
            rows={3}
            value={pool.notes ?? ''}
            onChange={(e) => setField('notes', e.target.value)}
          />
        </label>

        <div className="row gap">
          <button className="btn primary" type="submit" disabled={status === 'saving'}>
            {status === 'saving' ? 'Saving…' : 'Save'}
          </button>
          {status === 'saved' && <span className="ok small">✓ Saved</span>}
          {status === 'error' && <span className="error small">Save failed</span>}
        </div>
      </form>
    </div>
  );
}
