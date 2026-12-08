const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function formatNaira(amount) {
  const num = Number(amount || 0);
  return `₦${Math.round(num).toLocaleString('en-NG')}`;
}

export function formatCompactNaira(amount) {
  const num = Number(amount || 0);
  if (Math.abs(num) >= 1_000_000) {
    return `₦${(num / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(num) >= 1_000) {
    return `₦${(num / 1_000).toFixed(0)}k`;
  }
  return `₦${Math.round(num).toLocaleString('en-NG')}`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-NG', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function apiRequest(url, { method = 'GET', body, actor } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (actor?.name) headers['x-actor-name'] = actor.name;
  if (actor?.roleLabel) headers['x-actor-role'] = actor.roleLabel;

  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;

  const res = await fetch(fullUrl, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
