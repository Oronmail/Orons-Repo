import { useEffect, useState } from 'react';
import { api } from '../api.js';

const TYPES = ['Pump', 'Filter', 'Heater', 'Chlorinator', 'Cleaner', 'Cover', 'Lighting', 'Other'];

const blank = () => ({ type: 'Pump', name: '', brand: '', model: '', installed_date: '', notes: '' });

export default function Components() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(blank());
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  function load() {
    return api.getComponents().then(setItems);
  }

  useEffect(() => {
    load();
  }, []);

  async function add(e) {
    e.preventDefault();
    setError('');
    try {
      await api.addComponent(form);
      setForm(blank());
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    if (!confirm('Remove this component?')) return;
    await api.deleteComponent(id);
    setItems((s) => s.filter((x) => x.id !== id));
  }

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="page">
      <h1>Equipment</h1>

      {error && <div className="banner error">{error}</div>}

      {items.length === 0 && !showForm && (
        <div className="card empty">
          <p>No equipment added yet.</p>
        </div>
      )}

      {items.map((c) => (
        <div key={c.id} className="card component">
          <div>
            <div className="comp-type">{c.type}</div>
            <div className="comp-name">{c.name}</div>
            <div className="muted small">
              {[c.brand, c.model].filter(Boolean).join(' · ')}
              {c.installed_date ? ` · installed ${c.installed_date}` : ''}
            </div>
            {c.notes && <div className="small">{c.notes}</div>}
          </div>
          <button className="iconbtn" onClick={() => remove(c.id)} aria-label="Delete">
            🗑
          </button>
        </div>
      ))}

      {showForm ? (
        <form className="card" onSubmit={add}>
          <h3>Add equipment</h3>
          <div className="formgrid">
            <label className="field">
              <span>Type</span>
              <select value={form.type} onChange={(e) => setField('type', e.target.value)}>
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={(e) => setField('name', e.target.value)} required />
            </label>
            <label className="field">
              <span>Brand</span>
              <input value={form.brand} onChange={(e) => setField('brand', e.target.value)} />
            </label>
            <label className="field">
              <span>Model</span>
              <input value={form.model} onChange={(e) => setField('model', e.target.value)} />
            </label>
            <label className="field">
              <span>Installed</span>
              <input
                type="date"
                value={form.installed_date}
                onChange={(e) => setField('installed_date', e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span>Notes</span>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setField('notes', e.target.value)}
            />
          </label>
          <div className="row gap">
            <button className="btn primary" type="submit">
              Add
            </button>
            <button className="btn" type="button" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button className="btn primary" onClick={() => setShowForm(true)}>
          + Add equipment
        </button>
      )}
    </div>
  );
}
