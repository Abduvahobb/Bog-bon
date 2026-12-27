// Maxfiy Eslatmalar — XAVFSIZLIK MASHQI uchun ATAYLAB zaif qilingan sayt.
// Faqat shu kompyuterda (127.0.0.1) ishlaydi, internetga chiqmaydi. Hech qanday haqiqiy ma'lumot yo'q.
// Maqsad: 3 ta zaiflikni o'z ko'zi bilan ko'rish va keyin tuzatish.
//   1) SQL injection  — kirish (login) formasida
//   2) Stored XSS      — izohlar sahifasida
//   3) IDOR            — birovning eslatmasini ko'rish
// Ishga tushirish:  node --experimental-sqlite server.js
'use strict';
const http = require('node:http');
const { DatabaseSync } = require('node:sqlite');

const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password TEXT, maxfiy TEXT);
  CREATE TABLE eslatma (id INTEGER PRIMARY KEY, egasi TEXT, sarlavha TEXT, matn TEXT);
  CREATE TABLE izoh (id INTEGER PRIMARY KEY, kim TEXT, matn TEXT);
  INSERT INTO users (username,password,maxfiy) VALUES
    ('ali','parol123','ali uchun maxfiy'),
    ('vali','qwerty','vali uchun maxfiy'),
    ('admin','S3cr3t_Admin_2026','BAYROQ{siz_admin_sifatida_kirdingiz}');
  INSERT INTO eslatma (egasi,sarlavha,matn) VALUES
    ('ali','Xaridlar','non, sut, tuxum'),
    ('ali','Parollarim','bank pini: 4417'),
    ('vali','Reja','dushanba: shifokor'),
    ('admin','Server kaliti','BAYROQ{idor_bilan_admin_eslatmasini_ochdingiz}');
  INSERT INTO izoh (kim,matn) VALUES ('ali','Salom, bu sayt zo''r!');
`);

// --- oddiy sessiya (cookie) ---
const sessiyalar = new Map(); // token -> username
const rnd = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const kim = req => sessiyalar.get((/sid=([^;]+)/.exec(req.headers.cookie || '') || [])[1]);

const html = (body, user) => `<!doctype html><html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Maxfiy Eslatmalar</title>
<style>body{font:16px system-ui;max-width:640px;margin:24px auto;padding:0 16px;background:#0f172a;color:#e2e8f0}
a{color:#7dd3fc}input,textarea,button{font:inherit;padding:8px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;width:100%;box-sizing:border-box;margin:4px 0}
button{background:#2563eb;cursor:pointer;border:0;width:auto;padding:8px 20px}nav{display:flex;gap:16px;margin-bottom:20px;border-bottom:1px solid #334155;padding-bottom:12px}
.card{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:14px;margin:10px 0}.muted{color:#94a3b8;font-size:14px}h1{font-size:22px}</style></head><body>
<nav><a href="/">Bosh</a><a href="/eslatmalar">Eslatmalarim</a><a href="/izohlar">Izohlar</a>
${user ? `<span class="muted" style="margin-left:auto">${user} — <a href="/chiqish">chiqish</a></span>` : '<a href="/" style="margin-left:auto">kirish</a>'}</nav>${body}</body></html>`;

const send = (res, code, body, extra) => { res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', ...extra }); res.end(body); };
const body = req => new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(Object.fromEntries(new URLSearchParams(d)))); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const u = kim(req);

  // bosh sahifa / kirish formasi
  if (url.pathname === '/' && req.method === 'GET') {
    if (u) return send(res, 200, html(`<h1>Xush kelibsiz, ${u}</h1><p><a href="/eslatmalar">Eslatmalaringiz →</a></p>`, u));
    return send(res, 200, html(`<h1>Kirish</h1><form method="post" action="/kirish">
      <input name="username" placeholder="Foydalanuvchi nomi" autocomplete="off">
      <input name="password" type="password" placeholder="Parol" autocomplete="off">
      <button>Kirish</button></form>
      <p class="muted">Sinov uchun: <b>ali</b> / <b>parol123</b></p>`));
  }

  // === ZAIFLIK 1: SQL INJECTION ===
  // Foydalanuvchi kiritgan matn to'g'ridan-to'g'ri SQL so'roviga yopishtirilgan.
  if (url.pathname === '/kirish' && req.method === 'POST') {
    const b = await body(req);
    const sql = `SELECT * FROM users WHERE username='${b.username}' AND password='${b.password}'`;
    let row;
    try { row = db.prepare(sql).get(); } catch (e) {
      return send(res, 200, html(`<h1>Xatolik</h1><div class="card">SQL xatosi: ${e.message}</div><p><a href="/">Qaytish</a></p>`));
    }
    if (row) { const t = rnd(); sessiyalar.set(t, row.username);
      return send(res, 302, '', { 'set-cookie': `sid=${t}; HttpOnly; Path=/`, location: '/eslatmalar' }); }
    return send(res, 200, html(`<h1>Kirish xato</h1><div class="card">Nom yoki parol noto'g'ri.</div><p class="muted">So'ralgan SQL:<br><code>${sql}</code></p><p><a href="/">Qaytish</a></p>`));
  }

  // eslatmalar ro'yxati
  if (url.pathname === '/eslatmalar' && req.method === 'GET') {
    if (!u) return send(res, 302, '', { location: '/' });
    const rows = db.prepare('SELECT * FROM eslatma WHERE egasi=?').all(u);
    return send(res, 200, html(`<h1>Eslatmalaringiz</h1>${rows.map(r =>
      `<div class="card"><b>${r.sarlavha}</b><br>${r.matn}<br><a class="muted" href="/eslatma?id=${r.id}">#${r.id} — ochish</a></div>`).join('') || '<p>Eslatma yo\'q.</p>'}`, u));
  }

  // === ZAIFLIK 3: IDOR ===
  // id bo'yicha eslatma ko'rsatiladi, lekin egasi shu foydalanuvchimi — tekshirilmaydi.
  if (url.pathname === '/eslatma' && req.method === 'GET') {
    if (!u) return send(res, 302, '', { location: '/' });
    const r = db.prepare('SELECT * FROM eslatma WHERE id=?').get(url.searchParams.get('id'));
    if (!r) return send(res, 404, html('<h1>Topilmadi</h1>', u));
    return send(res, 200, html(`<div class="card"><b>${r.sarlavha}</b><br>${r.matn}<br><span class="muted">egasi: ${r.egasi}</span></div><p><a href="/eslatmalar">← Ro'yxat</a></p>`, u));
  }

  // === ZAIFLIK 2: STORED XSS ===
  // Izoh matni hech qanday tozalanmasdan saqlanadi va sahifaga qo'yiladi.
  if (url.pathname === '/izohlar') {
    if (req.method === 'POST') { const b = await body(req);
      db.prepare('INSERT INTO izoh (kim,matn) VALUES (?,?)').run(u || 'mehmon', b.matn || '');
      return send(res, 302, '', { location: '/izohlar' }); }
    const rows = db.prepare('SELECT * FROM izoh ORDER BY id DESC').all();
    return send(res, 200, html(`<h1>Izohlar</h1>
      <form method="post"><textarea name="matn" rows="2" placeholder="Izoh yozing"></textarea><button>Yuborish</button></form>
      ${rows.map(r => `<div class="card"><b>${r.kim}</b><br>${r.matn}</div>`).join('')}`, u));
  }

  if (url.pathname === '/chiqish') { sessiyalar.delete((/sid=([^;]+)/.exec(req.headers.cookie || '') || [])[1]);
    return send(res, 302, '', { 'set-cookie': 'sid=; Path=/; Max-Age=0', location: '/' }); }

  send(res, 404, html('<h1>404</h1>', u));
});

server.listen(3100, '127.0.0.1', () => console.log('Mashq sayti: http://127.0.0.1:3100'));
