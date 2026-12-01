// External scheduler for day. No dependencies; Node.js 22+.
// GitHub token: fine-grained PAT, only 1112leo/day, Actions read/write.
// Public health endpoint is read-only and never triggers a workflow.
import http from 'node:http';

const token = process.env.GITHUB_TOKEN;
const base = 'https://api.github.com/repos/1112leo/day/actions/workflows/pages.yml';
const headers = {
  Authorization: 'Bearer ' + token,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'school-day-scheduler'
};
let busy = false, handled = '', lastAttempt = 0;
let state = { configured: Boolean(token), lastSuccess: null, lastError: null };

function currentSlot(now = new Date()) {
  // Use UTC arithmetic on a KST-shifted clock; convert the slot back to UTC.
  const kst = new Date(now.getTime() + 9 * 3600000);
  const minute = kst.getUTCHours() * 60 + kst.getUTCMinutes();
  const weekday = kst.getUTCDay();
  const slots = [313]; // 05:13 every day
  if (weekday >= 1 && weekday <= 5)
    for (let m = 437; m <= 1127; m += 30) slots.push(m);
  const m = slots.filter(v => v <= minute).at(-1);
  if (m === undefined || minute - m >= (m === 313 ? 124 : 30)) return null;
  return new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), 0, m) - 9 * 3600000);
}

async function tick() {
  if (!token || busy || Date.now() - lastAttempt < 120000) return;
  const slot = currentSlot();
  if (!slot || handled === slot.toISOString()) return;
  busy = true;
  lastAttempt = Date.now();
  try {
    // Existing GitHub schedule is the fallback. Skip if the slot already has
    // a successful or pending run; retry later if an older run is still active.
    const res = await fetch(base + '/runs?branch=main&per_page=20', { headers, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error('GitHub list HTTP ' + res.status);
    const { workflow_runs: runs } = await res.json();
    if (!Array.isArray(runs)) throw new Error('Unexpected GitHub response');
    const active = runs.some(r => r.status !== 'completed');
    const covered = runs.some(r => Date.parse(r.created_at) >= slot.getTime() && (r.status !== 'completed' || r.conclusion === 'success'));
    if (!covered) {
      if (active) return;
      const dispatch = await fetch(base + '/dispatches', {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: 'main' }), signal: AbortSignal.timeout(15000)
      });
      if (!dispatch.ok) throw new Error('GitHub dispatch HTTP ' + dispatch.status);
    }
    handled = slot.toISOString();
    state.lastSuccess = new Date().toISOString();
    state.lastError = null;
    console.log(handled, covered ? 'already covered' : 'dispatch accepted');
  } catch (error) {
    state.lastError = new Date().toISOString();
    console.error('Scheduler request failed:', error.name, error.message);
  } finally { busy = false; }
}

http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method) || !['/', '/health'].includes(req.url)) {
    res.writeHead(404).end(); return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ service: 'day-scheduler', ...state }));
}).listen(Number(process.env.PORT || 10000), '0.0.0.0', () => {
  console.log('Scheduler ready; configured:', Boolean(token));
  void tick();
});
setInterval(() => void tick(), 30000);
