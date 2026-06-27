// Typical ideal ranges for a residential chlorine pool.
export const PARAMS = [
  { key: 'free_chlorine', label: 'Free Chlorine', unit: 'ppm', min: 1, max: 3, step: 0.1 },
  { key: 'ph', label: 'pH', unit: '', min: 7.2, max: 7.8, step: 0.1 },
  { key: 'total_alkalinity', label: 'Total Alkalinity', unit: 'ppm', min: 80, max: 120, step: 1 },
  { key: 'total_hardness', label: 'Total Hardness', unit: 'ppm', min: 200, max: 400, step: 1 },
  { key: 'cyanuric_acid', label: 'Cyanuric Acid', unit: 'ppm', min: 30, max: 50, step: 1 },
  { key: 'bromine', label: 'Bromine', unit: 'ppm', min: 3, max: 5, step: 0.1 },
];

export function statusFor(key, value) {
  if (value === null || value === undefined || value === '') return 'unknown';
  const p = PARAMS.find((x) => x.key === key);
  if (!p) return 'unknown';
  const v = Number(value);
  if (Number.isNaN(v)) return 'unknown';
  if (v < p.min) return 'low';
  if (v > p.max) return 'high';
  return 'ok';
}

export const STATUS_LABEL = { low: 'Low', high: 'High', ok: 'In range', unknown: '—' };
