/* Anonim foydalanish statistikasi (Supabase): kuniga bir marta viloyat, tuman, ekinlar va maydon.
   Ism, telefon raqami va GPS koordinatasi yuborilmaydi. Qurilma ID tasodifiy. */
(function () {
  const K = 'bogbon.stat', url = () => window.BOGBON_SB_URL, key = () => window.BOGBON_SB_KEY;
  const st = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } };
  const put = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const today = () => new Date().toISOString().slice(0, 10);
  let busy = false;
  async function rpc(fn, body) {
    const r = await fetch(url() + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: key(), 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  async function ping(force) {
    if (busy || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || !url() || !key() || !navigator.onLine || !window.APP || !APP.S) return;
    const o = st(); if (!o.id) { o.id = uid(); put(o); }
    if (!force && o.day === today()) return;
    const S = APP.S(), real = !S.demo, crops = real ? [...new Set(S.rows.filter(Boolean))] : [], area = real ? S.rows.reduce((a, k, i) => a + (k ? APP.AR(i) : 0), 0) : 0, pl = APP.place ? APP.place() : {};
    busy = true;
    try {
      await rpc('ping', { p_id: o.id, p_region: pl.region || null, p_city: pl.city || null, p_platform: window.BogbonNative ? 'apk' : 'web', p_crops: crops, p_area: Math.round(area), p_ai: o.ai || 0, p_voice: o.voice || 0 });
      const n = st(); n.day = today(); n.ai = Math.max(0, (n.ai || 0) - (o.ai || 0)); n.voice = Math.max(0, (n.voice || 0) - (o.voice || 0)); put(n);
    } catch (e) { /* internet yoʻq: ertaga yana urinamiz */ } finally { busy = false; }
  }
  window.BogbonStats = {
    count(k) { const o = st(); o[k] = (o[k] || 0) + 1; put(o); },
    rpc, uid, ping, get: () => rpc('stats')
  };
  addEventListener('load', () => setTimeout(() => ping(), 4000));
  addEventListener('online', () => ping());
})();
