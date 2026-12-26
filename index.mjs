import http from 'node:http';
const E = process.env;
const chats = (E.TELEGRAM_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
const key = E.SUPABASE_SERVICE_ROLE_KEY;
async function db(path, method = 'GET', body) {
  const r = await fetch(`${E.SUPABASE_URL}/rest/v1/${path}`, { method, body: body && JSON.stringify(body),
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' } });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
async function send(t) {
  const { body, media_url } = t.posts;
  const video = media_url?.endsWith('.mp4');
  const r = await fetch(`https://api.telegram.org/bot${E.TELEGRAM_BOT_TOKEN}/${video ? 'sendVideo' : media_url ? 'sendPhoto' : 'sendMessage'}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify(media_url ? { chat_id: t.destination, [video ? 'video' : 'photo']: media_url, caption: body } : { chat_id: t.destination, text: body }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.description);
  return String(j.result.message_id);
}
let busy = false;
async function tick() {
  if (busy) return; busy = true;
  try {
    const due = await db(`post_targets?status=eq.pending&due_at=lte.${new Date().toISOString()}&select=*,posts(body,media_url)&limit=20`);
    for (const t of due) {
      const claimed = await db(`post_targets?id=eq.${t.id}&status=eq.pending`, 'PATCH', { status: 'sending' });
      if (!claimed.length) continue;
      let result;
      try { result = { status: 'sent', external_id: await send(t), sent_at: new Date().toISOString(), error: null }; }
      catch (e) { result = { status: 'failed', error: String(e.message) }; }
      await db(`post_targets?id=eq.${t.id}`, 'PATCH', result);
    }
  } catch (e) { console.error(e.message); } finally { busy = false; }
}
http.createServer(async (req, res) => {
  const reply = (code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
  try {
    const u = await fetch(`${E.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: key, Authorization: req.headers.authorization || '' } });
    const user = u.ok ? await u.json() : null;
    if (!user || user.id !== E.ALLOWED_USER_ID) return reply(401, { error: 'غير مصرح' });
    if (req.method === 'GET' && req.url === '/channels') return reply(200, chats);
    if (req.method === 'GET' && req.url === '/posts')
      return reply(200, await db(`posts?user_id=eq.${user.id}&select=*,post_targets(*)&order=created_at.desc&limit=30`));
    if (req.method === 'POST' && req.url === '/posts') {
      let raw = ''; for await (const c of req) { raw += c; if (raw.length > 20000) return reply(413, { error: 'الطلب كبير' }); }
      const p = JSON.parse(raw), at = new Date(p.scheduled_at || Date.now());
      const max = p.media_url ? 1024 : 4096;
      if (!p.body?.trim() || p.body.length > max || isNaN(at) || !p.destinations?.length || !p.destinations.every(d => chats.includes(d))
        || (p.media_url && !p.media_url.startsWith(`${E.SUPABASE_URL}/storage/v1/object/public/media/${user.id}/`)))
        return reply(400, { error: `تحقق من النص (حتى ${max} حرفاً) والقنوات والموعد` });
      const [post] = await db('posts', 'POST', { user_id: user.id, body: p.body, media_url: p.media_url || null, scheduled_at: at });
      await db('post_targets', 'POST', p.destinations.map(destination => ({ post_id: post.id, destination, due_at: at })));
      tick(); return reply(201, post);
    }
    const m = req.method === 'POST' && req.url.match(/^\/targets\/([0-9a-f-]{36})\/(retry|cancel)$/);
    if (m) {
      const [, id, action] = m;
      const own = await db(`post_targets?id=eq.${id}&select=id,posts!inner(user_id)&posts.user_id=eq.${user.id}`);
      if (!own.length) return reply(404, { error: 'غير موجود' });
      const retry = action === 'retry';
      const done = await db(`post_targets?id=eq.${id}&status=eq.${retry ? 'failed' : 'pending'}`, 'PATCH',
        retry ? { status: 'pending', error: null, due_at: new Date() } : { status: 'cancelled' });
      if (!done.length) return reply(409, { error: 'تغيرت حالة المنشور، حدّث القائمة' });
      if (retry) tick();
      return reply(200, done[0]);
    }
    reply(404, { error: 'غير موجود' });
  } catch (e) { console.error(e.message); reply(500, { error: 'خطأ في الخادم' }); }
}).listen(E.PORT || 3000);
setInterval(tick, 15000);
