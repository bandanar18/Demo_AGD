const BASE = 'http://localhost:3000/api/v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  // login
  const lr = await fetch(`${BASE}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login: 'cliente@demo.com', password: 'demo123' }),
  });
  const token = JSON.parse(await lr.text()).access_token;

  for (let i = 0; i < 25; i++) {
    const r = await fetch(`${BASE}/chat/quotations/5/room`, { headers: { Authorization: `Bearer ${token}` } });
    const body = await r.text();
    if (body.includes('__diag') || !body.includes('Internal server error')) {
      console.log(`\n[attempt ${i}] status ${r.status}:\n${body}`);
      return;
    }
    process.stdout.write(`.`);
    await sleep(1500);
  }
  console.log('\nTimed out waiting for recompile (still plain 500).');
}
main();
