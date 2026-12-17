export function apiBase(value: string | undefined, hosted = false, production = true) {
  const raw = value?.trim().replace(/\/$/, '') ?? '';
  if (!raw && !hosted && !value?.trim()) return '';
  let url: URL | undefined;
  try { url = new URL(raw); } catch { /* Report only the variable name. */ }
  if (!url || url.origin !== raw || raw.includes('*') || !/^https?:$/.test(url.protocol) ||
      (production && url.protocol !== 'https:')) {
    throw new Error('Set VITE_API_URL to an explicit API origin (HTTPS in production, e.g. https://api.ritesh.dev).');
  }
  return raw;
}
