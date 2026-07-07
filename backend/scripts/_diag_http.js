// Empirical HTTP diagnostic against the running backend on :3000
const BASE = 'http://localhost:3000/api/v1';

async function main() {
  const out = (label, v) => console.log(`\n=== ${label} ===\n` + (typeof v === 'string' ? v : JSON.stringify(v, null, 2)));

  // 1. LOGIN
  let token = null;
  try {
    const r = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: 'cliente@demo.com', password: 'demo123' }),
    });
    const body = await r.text();
    out(`POST /auth/login -> ${r.status}`, body.slice(0, 600));
    try { token = JSON.parse(body).access_token; } catch {}
  } catch (e) { out('login fetch error', e.message); }

  if (!token) { out('NO TOKEN', 'aborting authed calls'); return; }
  out('token (first 20)', token.slice(0, 20) + '...');

  const authed = (p, opts = {}) => fetch(`${BASE}${p}`, {
    ...opts, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });

  // 2. CHAT ROOM for quotation 5
  try {
    const r = await authed('/chat/quotations/5/room');
    out(`GET /chat/quotations/5/room -> ${r.status}`, (await r.text()).slice(0, 800));
  } catch (e) { out('chat fetch error', e.message); }

  // 3. CATALOG list (the 400s)
  try {
    const r = await authed('/catalog/services?publishedOnly=false&page=1&limit=20');
    out(`GET /catalog/services?publishedOnly=false -> ${r.status}`, (await r.text()).slice(0, 300));
  } catch (e) { out('catalog list error', e.message); }

  // 4. GET service by-id/9
  try {
    const r = await authed('/catalog/services/by-id/9');
    out(`GET /catalog/services/by-id/9 -> ${r.status}`, (await r.text()).slice(0, 300));
  } catch (e) { out('by-id error', e.message); }

  // 5. Client quotations (order/product states source)
  try {
    const r = await authed('/quotations/client');
    out(`GET /quotations/client -> ${r.status}`, (await r.text()).slice(0, 400));
  } catch (e) { out('quotations/client error', e.message); }
}
main();
