/**
 * Fetch wrapper that throws on non-2xx responses so .catch() handlers fire.
 * Use instead of raw `fetch(...).then(r => r.json())` everywhere.
 */
export async function fetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.text();
    let msg = body;
    try { msg = JSON.parse(body).error || msg; } catch { /* not JSON */ }
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}