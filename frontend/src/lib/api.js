const API_BASE = import.meta.env.VITE_API_BASE || '/api';
// Toggle mock mode via (priority): env, URL ?mock=1, or localStorage('TRYON_MOCK')
const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
const MOCK_FLAG =
  (import.meta.env.VITE_TRYON_MOCK === '1') ||
  (urlParams.get('mock') === '1') ||
  (typeof window !== 'undefined' && window.localStorage?.getItem('TRYON_MOCK') === '1');
const DEBUG_FLAG =
  (import.meta.env.VITE_TRYON_DEBUG === '1') ||
  (urlParams.get('debug') === '1') ||
  (typeof window !== 'undefined' && window.localStorage?.getItem('TRYON_DEBUG') === '1');
console.log('🚀 ~ API_BASE:', API_BASE);

// Best effort wrapper: supports either v1 style endpoints or existing /tryon endpoint
export async function generateStyle(form) {
  // Prefer v1 endpoint if available; fallback to /tryon
  const qs = new URLSearchParams();
  if (MOCK_FLAG) qs.set('mock', '1');
  if (DEBUG_FLAG) qs.set('debug', '1');
  const suffix = qs.toString() ? `?${qs}` : '';
  const headers = { Accept: 'application/json' };
  if (MOCK_FLAG) headers['x-mock'] = '1';
  if (DEBUG_FLAG) headers['x-debug'] = '1';

  const tryV1 = await fetch(`${API_BASE}/styles/generate${suffix}`, {
    method: 'POST',
    body: form,
    headers,
  }).catch(() => null);
  if (tryV1 && (tryV1.ok || tryV1.status === 202)) return tryV1.json();

  // Fallback to existing jewelry endpoint which returns { imageDataUrl }
  const resp = await fetch(`${API_BASE}/tryon${suffix}`, {
    method: 'POST',
    body: form,
    headers,
  });
  if (!resp.ok) throw new Error(await resp.text());
  const j = await resp.json();
  // Prefer a real HTTP URL when available for better mobile downloads
  if (j?.fileUrl) return { result_url: j.fileUrl };
  if (j?.imageDataUrl) return { result_url: j.imageDataUrl };
  return j;
}

export async function pollJob(jobId) {
  const res = await fetch(`${API_BASE}/styles/jobs/${jobId}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
