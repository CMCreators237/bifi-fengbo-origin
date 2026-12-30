import fs from 'node:fs';
const WEB = 'https://bitfifinance.com';
const WEB_ORIGIN = 'https://bitfi-web.onrender.com';
const AUTH = 'https://auth.bitfifinance.com';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV1bHRxZWZ3YWxoeHZtY3l6aWhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2MzA5ODAsImV4cCI6MjEwNTIwNjk4MH0.4eaBFBavT2k89Aveykx9i9NwRM-pF-KpDDXtBnWHJx4';
const RUN_ID = process.env.RUN_ID || 'bifi-manual';
const args = process.argv.slice(2);
let SHARD = 0;
for (let i = 0; i < args.length; i++) if (args[i] === '--shard') SHARD = parseInt(args[++i] || '0', 10) || 0;
const DURATION_MS = Number(process.env.DURATION_MS || 3600000);
const CONC = Number(process.env.CONCURRENCY || 200);
const TIMEOUT_MS = Number(process.env.TIMEOUT_MS || 8000);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const rnd = () => Math.floor(Math.random() * 1e9).toString(36);
const randIp = () => `${1 + Math.floor(Math.random() * 223)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${1 + Math.floor(Math.random() * 254)}`;
const WEB_ROUTES = ['/', '/signup', '/login', '/forgot-password', '/reset-password', '/welcome', '/legal'];
function webHdr() {
  const ip = randIp();
  return {
    'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'accept-language': 'en-US,en;q=0.9', 'cache-control': 'no-cache', pragma: 'no-cache',
    'x-forwarded-for': ip, 'cf-connecting-ip': ip, 'true-client-ip': ip, 'x-real-ip': ip,
    'sec-ch-ua': '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
    'sec-ch-ua-mobile': '?0', 'sec-ch-ua-platform': '"Windows"',
  };
}
function authHdr(extra = {}) {
  return { apikey: ANON, authorization: 'Bearer ' + ANON, 'user-agent': UA, accept: 'application/json, text/plain, */*', 'accept-language': 'en-US,en;q=0.9', origin: WEB, referer: WEB + '/signup', 'content-type': 'application/json', ...extra };
}
function email() { return `n${SHARD}${rnd()}.${rnd()}@fullcont.org`; }
function build() {
  const r = Math.random();
  if (r < 0.22) {
    const base = Math.random() < 0.5 ? WEB : WEB_ORIGIN;
    const route = WEB_ROUTES[Math.floor(Math.random() * WEB_ROUTES.length)];
    return { kind: 'web:' + route, url: base + route + '?cb=' + rnd(), opt: { method: 'GET', headers: webHdr() } };
  }
  if (r < 0.34) {
    const base = Math.random() < 0.5 ? WEB : WEB_ORIGIN;
    return { kind: 'bundle', url: base + '/assets/index-CFTrkHjh.js?cb=' + rnd(), opt: { method: 'GET', headers: { ...webHdr(), accept: '*/*' } } };
  }
  if (r < 0.52) {
    return { kind: 'signup', url: AUTH + '/auth/v1/signup', opt: { method: 'POST', headers: authHdr(), body: JSON.stringify({ email: email(), password: 'ProbePass!2026x', gotrue_meta_security: { captcha_token: 'x' } }) } };
  }
  if (r < 0.70) {
    return { kind: 'login', url: AUTH + '/auth/v1/token?grant_type=password', opt: { method: 'POST', headers: authHdr(), body: JSON.stringify({ email: email(), password: 'ProbePass!2026x', gotrue_meta_security: { captcha_token: 'x' } }) } };
  }
  if (r < 0.80) {
    return { kind: 'otp', url: AUTH + '/auth/v1/otp', opt: { method: 'POST', headers: authHdr(), body: JSON.stringify({ email: email(), create_user: true, gotrue_meta_security: { captcha_token: 'x' } }) } };
  }
  if (r < 0.88) {
    return { kind: 'recover', url: AUTH + '/auth/v1/recover', opt: { method: 'POST', headers: authHdr(), body: JSON.stringify({ email: email(), gotrue_meta_security: { captcha_token: 'x' } }) } };
  }
  if (r < 0.94) {
    return { kind: 'settings', url: AUTH + '/auth/v1/settings', opt: { method: 'GET', headers: authHdr() } };
  }
  if (r < 0.97) {
    return { kind: 'domain_allowed', url: AUTH + '/rest/v1/rpc/email_domain_allowed', opt: { method: 'POST', headers: authHdr(), body: '{"p_email":"newuser@gmail.com"}' } };
  }
  return { kind: 'landing', url: 'https://api.bitfifinance.com/public/landing-stats?cb=' + rnd(), opt: { method: 'GET', headers: { ...webHdr(), accept: 'application/json' } } };
}
const st = { sent: 0, ok: 0, s400: 0, s403: 0, s429: 0, s5xx: 0, s4xx: 0, to: 0, err: 0, byKind: {}, lat: [] };
let stop = false;
const t0 = Date.now();
async function one() {
  const req = build();
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), TIMEOUT_MS);
  const s0 = performance.now();
  try {
    const res = await fetch(req.url, { ...req.opt, signal: ac.signal, redirect: 'manual' });
    try { await res.arrayBuffer(); } catch {}
    const dt = Math.round(performance.now() - s0); const s = res.status;
    st.sent++; st.lat.push(dt); if (st.lat.length > 4000) st.lat.splice(0, 1000);
    const bk = st.byKind[req.kind] || (st.byKind[req.kind] = { n: 0, ok: 0, s400: 0, s403: 0, s429: 0, s5xx: 0, to: 0 });
    bk.n++;
    if (s >= 200 && s < 300) { st.ok++; bk.ok++; }
    else if (s === 400) { st.s400++; bk.s400++; }
    else if (s === 403) { st.s403++; bk.s403++; }
    else if (s === 429) { st.s429++; bk.s429++; }
    else if (s >= 500) { st.s5xx++; bk.s5xx++; }
    else if (s >= 400) st.s4xx++;
  } catch (e) {
    st.sent++; const bk = st.byKind[req.kind] || (st.byKind[req.kind] = { n: 0, ok: 0, s400: 0, s403: 0, s429: 0, s5xx: 0, to: 0 });
    bk.n++; if (e && (e.name === 'AbortError' || e.name === 'TimeoutError')) { st.to++; bk.to++; } else st.err++;
  } finally { clearTimeout(tm); }
}
async function worker() { while (!stop) { if (Date.now() - t0 >= DURATION_MS) { stop = true; break; } await one(); } }
function pct(arr, q) { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; }
console.log(JSON.stringify({ t: new Date().toISOString(), phase: 'start', run_id: RUN_ID, agent: 'onboard', shard: SHARD, conc: CONC, duration_ms: DURATION_MS }));
const iv = setInterval(() => {
  const secs = Math.max(1, (Date.now() - t0) / 1000);
  console.log(JSON.stringify({ t: new Date().toISOString(), phase: 'progress', shard: SHARD, sec: Math.round(secs), sent: st.sent, rps: +(st.sent / secs).toFixed(1), ok: st.ok, s400: st.s400, s403: st.s403, s429: st.s429, s5xx: st.s5xx, to: st.to, p95: pct(st.lat, 0.95), byKind: st.byKind }));
}, 15000);
await Promise.all(Array.from({ length: CONC }, () => worker()));
clearInterval(iv);
const secs = Math.max(1, (Date.now() - t0) / 1000);
const result = { run_id: RUN_ID, agent: 'onboard', shard: SHARD, started_at: new Date(t0).toISOString(), ended_at: new Date().toISOString(), duration_sec: Math.round(secs), sent: st.sent, rps: +(st.sent / secs).toFixed(1), ok: st.ok, s400: st.s400, s403: st.s403, s429: st.s429, s5xx: st.s5xx, s4xx: st.s4xx, err: st.err, to: st.to, p50: pct(st.lat, 0.5), p95: pct(st.lat, 0.95), byKind: st.byKind };
fs.writeFileSync('result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify({ t: new Date().toISOString(), phase: 'final', ...result }));
process.exit(0);
