const real = fetch, rows = []; let last;
globalThis.fetch = async (u, o = {}) => {
  u = String(u); if (u.startsWith('http://localhost')) return real(u, o);
  const json = d => new Response(JSON.stringify(d));
  if (u.includes('/auth/')) return json({ id: 'me' });
  if (u.includes('telegram')) console.log("METHOD", u.split("/").pop(), Object.keys(JSON.parse(o.body)).join());
  if (u.includes('telegram')) return json(JSON.parse(o.body).chat_id === '@bad' ? { ok: false, description: 'chat not found' } : { ok: true, result: { message_id: 1 } });
  const b = o.body && JSON.parse(o.body);
  if (u.includes('/posts') && o.method === 'POST') { last = b; return json([{ id: 'p', ...b }]); }
  if (o.method === 'POST') { rows.push(...b.map((r, i) => ({ id: 't' + i, status: 'pending', posts: last, ...r }))); return json(rows); }
  const id = u.match(/id=eq\.(\w+)/)?.[1];
  const hit = rows.filter(r => (!id || r.id === id) && (!u.includes('status=eq.pending') || r.status === 'pending'));
  if (o.method === 'PATCH') hit.forEach(r => Object.assign(r, b));
  if (b?.status === 'sent' || b?.status === 'failed') console.log('RESULT', hit[0].destination, b.status);
  return json(hit);
};
