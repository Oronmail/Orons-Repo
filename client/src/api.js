async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  health: () => request('/health'),

  getPool: () => request('/pool'),
  savePool: (pool) => request('/pool', { method: 'PUT', body: JSON.stringify(pool) }),

  getComponents: () => request('/components'),
  addComponent: (c) => request('/components', { method: 'POST', body: JSON.stringify(c) }),
  updateComponent: (id, c) => request(`/components/${id}`, { method: 'PUT', body: JSON.stringify(c) }),
  deleteComponent: (id) => request(`/components/${id}`, { method: 'DELETE' }),

  getSamples: () => request('/samples'),
  addSample: (s) => request('/samples', { method: 'POST', body: JSON.stringify(s) }),
  deleteSample: (id) => request(`/samples/${id}`, { method: 'DELETE' }),
  getAdvice: (id) => request(`/samples/${id}/advice`, { method: 'POST' }),

  // multipart upload — don't set Content-Type, the browser adds the boundary.
  analyzeStrip: async (file) => {
    const form = new FormData();
    form.append('photo', file);
    const res = await fetch('/api/samples/analyze', { method: 'POST', body: form });
    if (!res.ok) {
      let message = `Analysis failed (${res.status})`;
      try {
        const body = await res.json();
        if (body.error) message = body.error;
      } catch {
        /* ignore */
      }
      throw new Error(message);
    }
    return res.json();
  },
};
