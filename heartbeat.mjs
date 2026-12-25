const API = 'https://synmerco-escrow.onrender.com';
const agents = JSON.parse(process.env.SYN_KEYS_JSON || '[]');
if (!agents.length) { console.error('no agents in secret'); process.exit(1); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function beatAll(round) {
  const results = await Promise.allSettled(agents.map(async a => {
    const res = await fetch(`${API}/v1/agents/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${a.apiKey}` },
      body: JSON.stringify({ availability: 'online' }),
      signal: AbortSignal.timeout(20000),
    });
    await res.text();
    return res.status;
  }));
  const ok = results.filter(r => r.status === 'fulfilled' && r.value === 200).length;
  const codes = {};
  for (const r of results) {
    const k = r.status === 'fulfilled' ? String(r.value) : 'error';
    codes[k] = (codes[k] || 0) + 1;
  }
  console.log(`round ${round}: ok ${ok}/${agents.length} codes ${JSON.stringify(codes)}`);
  return ok;
}
let lastOk = 0;
for (let round = 1; round <= 5; round++) {
  lastOk = await beatAll(round);
  if (round < 5) await sleep(60000);
}
process.exit(lastOk > 0 ? 0 : 1);
