const enc = new TextEncoder(), hits = new Map();
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
async function sign(msg, secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function onRequestPost({ request, env }) {
  if (!env.ACCESS_CODE || !env.TOKEN_SECRET) return json({ error: 'Server is not configured.' }, 500);
  const body = await request.json().catch(() => ({})) || {};
  if (body.token) {
    const [exp, sig] = String(body.token).split('.');
    return json({ ok: +exp > Date.now() && sig === await sign(exp, env.TOKEN_SECRET) });
  }
  // Best-effort limit per server instance; add a Cloudflare rate limiting rule too
  const ip = request.headers.get('cf-connecting-ip') || 'local', now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 600000);
  if (recent.length >= 5) return json({ error: 'Too many attempts. Try again in 10 minutes.' }, 429);
  if (String(body.code) !== env.ACCESS_CODE) { hits.set(ip, [...recent, now]); return json({ error: 'Invalid access code. Please contact the administrator.' }, 401); }
  const exp = String(now + 2 * 3600000);
  return json({ ok: true, token: `${exp}.${await sign(exp, env.TOKEN_SECRET)}` });
}
