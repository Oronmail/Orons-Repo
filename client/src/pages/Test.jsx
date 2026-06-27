import { useState } from 'react';
import { api } from '../api.js';
import { PARAMS } from '../lib/ranges.js';
import Markdown from '../components/Markdown.jsx';

const emptyReadings = () => ({
  free_chlorine: '',
  ph: '',
  total_alkalinity: '',
  total_hardness: '',
  cyanuric_acid: '',
  bromine: '',
  confidence: '',
  notes: '',
});

export default function Test() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [photoName, setPhotoName] = useState(null);
  const [readings, setReadings] = useState(emptyReadings());
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);
  const [advice, setAdvice] = useState('');
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [error, setError] = useState('');

  function onPick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setPhotoName(null);
    setSaved(null);
    setAdvice('');
    setError('');
  }

  async function analyze() {
    if (!file) return;
    setAnalyzing(true);
    setError('');
    try {
      const { photo, readings: r } = await api.analyzeStrip(file);
      setPhotoName(photo);
      setReadings({
        free_chlorine: r.free_chlorine ?? '',
        ph: r.ph ?? '',
        total_alkalinity: r.total_alkalinity ?? '',
        total_hardness: r.total_hardness ?? '',
        cyanuric_acid: r.cyanuric_acid ?? '',
        bromine: r.bromine ?? '',
        confidence: r.confidence ?? '',
        notes: r.notes ?? '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  }

  function setField(key, value) {
    setReadings((r) => ({ ...r, [key]: value }));
  }

  async function save() {
    setSaving(true);
    setError('');
    try {
      const sample = await api.addSample({
        taken_at: new Date().toISOString(),
        photo: photoName,
        ...readings,
        analysis_notes: readings.notes,
      });
      setSaved(sample);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function fetchAdvice() {
    if (!saved) return;
    setAdviceLoading(true);
    setError('');
    try {
      const { advice: a } = await api.getAdvice(saved.id);
      setAdvice(a);
    } catch (err) {
      setError(err.message);
    } finally {
      setAdviceLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setPreview(null);
    setPhotoName(null);
    setReadings(emptyReadings());
    setSaved(null);
    setAdvice('');
    setError('');
  }

  return (
    <div className="page">
      <h1>New water test</h1>

      {error && <div className="banner error">{error}</div>}

      <div className="card">
        <h3>1. Strip photo</h3>
        <p className="muted small">
          Snap your dipped test strip in good light, then let Claude read the colors. You can also
          skip this and type values in manually.
        </p>
        <label className="filebtn">
          {preview ? 'Choose a different photo' : 'Take / choose photo'}
          <input type="file" accept="image/*" capture="environment" onChange={onPick} hidden />
        </label>
        {preview && (
          <div className="preview">
            <img src={preview} alt="test strip" />
          </div>
        )}
        {file && !photoName && (
          <button className="btn primary" onClick={analyze} disabled={analyzing}>
            {analyzing ? 'Analyzing…' : 'Analyze strip with Claude'}
          </button>
        )}
        {photoName && <p className="ok small">✓ Analyzed — review the values below.</p>}
      </div>

      <div className="card">
        <h3>2. Readings</h3>
        <div className="formgrid">
          {PARAMS.map((p) => (
            <label key={p.key} className="field">
              <span>
                {p.label} {p.unit && <em className="unit">({p.unit})</em>}
              </span>
              <input
                type="number"
                step={p.step}
                inputMode="decimal"
                value={readings[p.key]}
                onChange={(e) => setField(p.key, e.target.value)}
                placeholder={`${p.min}–${p.max}`}
              />
            </label>
          ))}
        </div>
        <label className="field">
          <span>Notes</span>
          <textarea
            rows={2}
            value={readings.notes}
            onChange={(e) => setField('notes', e.target.value)}
            placeholder="Anything worth remembering about this test"
          />
        </label>
        {readings.confidence && (
          <p className="muted small">Reading confidence: {readings.confidence}</p>
        )}

        {!saved ? (
          <button className="btn primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save test'}
          </button>
        ) : (
          <p className="ok small">✓ Saved.</p>
        )}
      </div>

      {saved && (
        <div className="card">
          <h3>3. Treatment advice</h3>
          {!advice ? (
            <button className="btn primary" onClick={fetchAdvice} disabled={adviceLoading}>
              {adviceLoading ? 'Thinking…' : 'Ask Claude what to do'}
            </button>
          ) : (
            <Markdown text={advice} />
          )}
          <div className="row gap" style={{ marginTop: 16 }}>
            <button className="btn" onClick={reset}>
              Start another test
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
