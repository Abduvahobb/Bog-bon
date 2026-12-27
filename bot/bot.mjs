// Bog'bon Telegram boti (@TomorqaUzBot).
// LOOP_MINUTES berilsa (GitHub Actions), shuncha daqiqa uzluksiz ishlaydi: Telegram'ni long polling bilan tinglaydi
// (javob bir necha soniyada) va Toshkent vaqti bilan 06:00 da kunlik ish rejasini yuboradi. Keyin workflow
// o'zini qayta ishga tushiradi. LOOP_MINUTES bo'lmasa (sinov), bir marta tekshirib chiqadi.
// Kerak: BOT_TOKEN (GitHub Secrets). Holat (obunachilar) STATE_FILE da AES-256-GCM bilan shifrlangan.
// STATE_KEY siri boʻlsa holat shu kalit bilan shifrlanadi (tokenni almashtirish xavfsiz boʻladi); eski holat bir marta BOT_TOKEN bilan ochiladi.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { city, decodePlan, encodePlan, forecast, advice, planText, placeName, esc, tzNow, ymd, daysBetween, pdOf, fertText, protectText, sprayText, harvestText, unitOf } from './core.mjs';

const TOKEN = process.env.BOT_TOKEN || '';
const TG = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + TOKEN;
const SITE = (process.env.SITE_URL || 'https://abduvahobb.github.io/Bog-bon/').replace(/\/?$/, '/');
const STATE_FILE = process.env.STATE_FILE || 'state.enc';
const SEND_HOUR = 6;
const FIXED = process.env.NOW_MS ? +process.env.NOW_MS : 0;           // sinov uchun
const NOWF = () => FIXED || Date.now();
const LOOP_MS = (+process.env.LOOP_MINUTES || 0) * 60e3;
const STATE_GIT = process.env.STATE_GIT || '';                         // holatni push qilinadigan git papka (bot-state)
const sleep = ms => new Promise(r => setTimeout(r, ms));

if (!TOKEN) { console.log('BOT_TOKEN yoʻq: repo Settings → Secrets → Actions ga BOT_TOKEN qoʻshing.'); process.exit(0); }

/* ---------- shifrlangan holat ---------- */
const mkKey = s => createHash('sha256').update('bogbon-state:' + s).digest();
const KEYS_ = [process.env.STATE_KEY, TOKEN].filter(Boolean).map(mkKey), KEY = KEYS_[0];
let qaytaShifr = false;                                               // eski kalit bilan ochildi: yangisi bilan qayta yoziladi
function load() {
  if (!existsSync(STATE_FILE)) return { offset: 0, users: {}, lastDaily: '' };
  const raw = Buffer.from(readFileSync(STATE_FILE, 'utf8'), 'base64');
  for (const k of KEYS_) {
    try {
      const d = createDecipheriv('aes-256-gcm', k, raw.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(raw.subarray(12, 28));
      const st = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'));
      qaytaShifr = k !== KEY; return st;
    } catch { /* keyingi kalit */ }
  }
  // boʻsh holat bilan davom etilmaydi: aks holda obunachilar roʻyxati ustidan yozilib ketadi
  throw new Error('holat ochilmadi: STATE_KEY yoki BOT_TOKEN holat shifrlangan paytdagidan boshqa');
}
function save(st) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', KEY, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(st), 'utf8'), c.final()]);
  writeFileSync(STATE_FILE, Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64'));
}

/* ---------- Telegram ---------- */
async function tg(method, body, waitS = 20) {
  for (let k = 0; k < 4; k++) {
    let r;
    try { r = await fetch(TG + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(waitS * 1000) }); }
    catch (e) { if (k === 3) throw new Error('telegram ' + method + ': tarmoq xatosi (' + e.message + ')'); await sleep(2000 * (k + 1)); continue; }   // tarmoq uzilishi: qayta urinamiz
    const j = await r.json().catch(() => ({ ok: false }));
    if (!j.ok && r.status >= 500) { await sleep(2000 * (k + 1)); continue; }
    if (j.ok) return j.result;
    if (j.error_code === 429) { await new Promise(r => setTimeout(r, ((j.parameters && j.parameters.retry_after) || 2) * 1000)); continue; }
    const e = new Error('telegram ' + method + ': ' + (j.description || r.status)); e.code = j.error_code; throw e;
  }
  throw new Error('telegram ' + method + ': juda koʻp soʻrov');
}
const send = (chat, text, buttons) => tg('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}) });

/* ---------- foydalanuvchi rejasi ---------- */
const today = () => ymd(tzNow(NOWF()));
const todayDn = () => Math.floor(Date.parse(today()) / 864e5);
const nowHr = () => tzNow(NOWF()).getUTCHours();
const curPlan = u => { const p = { city: u.city, len: u.len, ew: u.ew || .7, cnt: u.cnt || u.rows.map(() => 1), rows: u.rows, pd: u.pd || null, last: Math.max(0, Math.min(14, daysBetween(u.lastWater, today()))) }; if (u.lw && u.lw.length === u.rows.length) p.lw = u.lw.map(d => Math.max(0, Math.min(35, daysBetween(d, today())))); p.pdFull = pdOf(p, todayDn()); return p; };
const ago = n => ymd(new Date(Date.parse(today()) - n * 864e5));
/* bugun sug'orildi: idx berilsa faqat shu qatorlar, bo'lmasa hammasi. Qaytaradi: belgilangan qatorlar */
function watered(u, idx) {
  if (!u.lw || u.lw.length !== u.rows.length) u.lw = u.rows.map(() => u.lastWater);
  const L = (idx || u.rows.map((_, i) => i)).filter(i => u.rows[i]);
  for (const i of L) u.lw[i] = today();
  if (L.length) u.lastWater = today();
  return L;
}
const siteBtn = (u, label = '🗺 Saytda tahrirlash') => [{ text: label, url: SITE + (u ? '?p=' + encodePlan(curPlan(u), todayDn()) : '') }];
/* prognoz keshi: 30 daqiqa (bir joydagi foydalanuvchilar bitta soʻrov) */
const fcCache = new Map();
const fcFor = id => {
  const c = fcCache.get(id), key = today();
  if (c && c.day === key && NOWF() - c.t < 30 * 60e3) return c.p;
  const p = forecast(city(id), key); p.catch(() => fcCache.delete(id));
  fcCache.set(id, { p, t: NOWF(), day: key }); return p;
};
/* Telegram xabari 4096 belgidan oshmasin: qator chegarasida bo'lamiz */
const chunks = t => { const out = []; let cur = ''; for (const l of t.split('\n')) { if ((cur + '\n' + l).length > 3900) { out.push(cur); cur = l; } else cur = cur ? cur + '\n' + l : l; } if (cur) out.push(cur); return out; };
async function sendLong(chat, text, kb) { const c = chunks(text); for (let i = 0; i < c.length; i++) await send(chat, c[i], i === c.length - 1 ? kb : undefined); }

async function sendAdvice(chat, u, day = 0) {
  const fc = await fcFor(u.city), a = advice(curPlan(u), fc, day, day === 0 ? nowHr() : 0);
  const kb = [];
  if (a.water && day === 0) kb.push([{ text: '✅ Sugʻordim', callback_data: 'w:' + a.waterRows.map(i => i.toString(36)).join('') }]);
  kb.push([{ text: '🌿 Oʻgʻit', callback_data: 'f' }, { text: '🛡 Himoya', callback_data: 'h' }, { text: '🧺 Hosil', callback_data: 'y' }]);
  kb.push(siteBtn(u));
  const hint = !u.pd ? '\n\n<i>Ekilgan sanalar mavsum boʻyicha taxmin qilindi. Aniqroq hisob uchun saytda har bir qatorning ekilgan sanasini kiriting va qayta ulang.</i>' : '';
  await sendLong(chat, a.text + (a.water && day === 0 ? '\n\n<i>Sugʻorgach «Sugʻordim» ni bosing: shu qatorlar hisobi bugundan qayta boshlanadi.</i>' : '') + hint, kb);
}
async function sendTopic(chat, u, kind) {
  const fc = await fcFor(u.city), p = curPlan(u);
  const t = kind === 'f' ? fertText(p, fc) : kind === 'h' ? protectText(p, fc, nowHr()) : kind === 'y' ? harvestText(p, fc) : sprayText(p, fc, nowHr());
  await sendLong(chat, t, [siteBtn(u)]);
}

const HELP = ['<b>Bogʻbon</b> tomorqangiz uchun haqiqiy ob-havoga qarab ish rejasi tuzadi.', '',
  '/bugun: bugungi ishlar', '/ertaga: ertangi ishlar', '/ogit: oʻgʻit jadvali', '/himoya: kasallik va zararkunandalar',
  '/dorilash: dorilash uchun qulay vaqt', '/hosil: hosil qachon va qancha', '/reja: tomorqangiz rejasi', '/sugordim: bugun sugʻordim deb belgilash',
  '/toxtat: ertalabki xabarni toʻxtatish', '/davom: ertalabki xabarni qayta yoqish', '/ochir: rejam va maʼlumotlarimni botdan oʻchirish', '',
  'Har kuni soat 6 da ish rejasini yuboraman. Rejani saytda tuzasiz yoki oʻzgartirasiz.'].join('\n');

async function onMessage(st, m) {
  const chat = m.chat.id, key = String(chat), text = (m.text || '').trim(), u = st.users[key];
  const [cmd0, arg] = text.split(/\s+/, 2), cmd = (cmd0 || '').replace(/@\w+$/, '').toLowerCase();
  const plain = !cmd.startsWith('/') && decodePlan(text, todayDn());
  if (cmd === '/start' || plain) {
    const p = plain || decodePlan(arg, todayDn());
    if (p) {
      st.users[key] = { city: p.city, len: p.len, ew: p.ew, cnt: p.cnt, rows: p.rows, pd: p.pd, lastWater: ago(p.last), lw: p.lw ? p.lw.map(ago) : null, sub: true, since: (u && u.since) || today() };
      await send(chat, '✅ Tomorqangiz saqlandi: <b>' + esc(placeName(city(p.city))) + '</b>, ' + p.rows.filter(Boolean).length + ' ta ekilgan ' + (p.cnt.some(c => c > 1) ? 'boʻlak' : 'qator') + '.\nHar kuni soat 6 da ish rejasini yuboraman: sugʻorish, oʻgʻit, kasallik, dorilash va hosil. Bugungisi:');
      return sendAdvice(chat, st.users[key]);
    }
    if (u) { await send(chat, 'Siz allaqachon roʻyxatdasiz. Bugungi maslahat:'); return sendAdvice(chat, u); }
    return send(chat, 'Assalomu alaykum! Men <b>Bogʻbon</b>man.\n\nAvval saytda tomorqangizni tuzing: qatorlarga ekin qoʻying va pastdagi <b>«Telegram botga ulash»</b> tugmasini bosing. Shunda rejangiz menga oʻtadi va har kuni soat 6 da haqiqiy ob-havoga qarab ish rejasini yuboraman.', [siteBtn(null, '🌱 Saytni ochish')]);
  }
  if (!u) return send(chat, 'Avval saytda tomorqangizni tuzib, «Telegram botga ulash» tugmasini bosing.', [siteBtn(null, '🌱 Saytni ochish')]);
  if (cmd === '/bugun') return sendAdvice(chat, u, 0);
  if (cmd === '/ertaga') return sendAdvice(chat, u, 1);
  if (cmd === '/ogit') return sendTopic(chat, u, 'f');
  if (cmd === '/himoya' || cmd === '/kasallik') return sendTopic(chat, u, 'h');
  if (cmd === '/hosil') return sendTopic(chat, u, 'y');
  if (cmd === '/dorilash') return sendTopic(chat, u, 's');
  if (cmd === '/reja') return send(chat, planText(curPlan(u)) + '\n\nObuna: ' + (u.sub ? 'har kuni soat 6 da' : 'toʻxtatilgan (/davom)'), [siteBtn(u)]);
  if (cmd === '/sugordim') { watered(u); return send(chat, '✅ Belgilandi: hamma qator bugun sugʻorildi. Keyingi sugʻorishni ob-havoga qarab aytaman.'); }
  if (cmd === '/toxtat') { u.sub = false; return send(chat, 'Ertalabki xabar toʻxtatildi. Qayta yoqish: /davom'); }
  if (cmd === '/ochir') { delete st.users[key]; return send(chat, '✅ Rejangiz va maʼlumotlaringiz botdan oʻchirildi, ertalabki xabar ham kelmaydi. Qayta boshlash uchun saytda «Telegram botga ulash» tugmasini bosing.', [siteBtn(null, '🌱 Saytni ochish')]); }
  if (cmd === '/davom') { u.sub = true; return send(chat, 'Ertalabki xabar yoqildi: har kuni soat 6 da.'); }
  return send(chat, HELP);
}

async function onCallback(st, q) {
  const chat = q.message && q.message.chat.id, u = chat != null && st.users[String(chat)];
  const w = /^w(?::([0-9a-z]{1,12}))?$/.exec(q.data || '');
  if (w && u) {   // eski xabarlardagi tugma faqat 'w' yuboradi: hamma qator
    const L = watered(u, w[1] ? [...w[1]].map(ch => parseInt(ch, 36)) : null);
    await tg('answerCallbackQuery', { callback_query_id: q.id, text: !L.length ? 'Bu qatorlarda endi ekin yoʻq' : 'Belgilandi: ' + L.map(i => i + 1).join(', ') + '-' + unitOf(curPlan(u)) + ' bugun sugʻorildi' }); return;
  }
  if (u && ['f', 'h', 'y', 's'].includes(q.data)) { await tg('answerCallbackQuery', { callback_query_id: q.id }); return sendTopic(chat, u, q.data); }
  await tg('answerCallbackQuery', { callback_query_id: q.id });
}

const CMDS = [['bugun', 'Bugungi ishlar'], ['ertaga', 'Ertangi ishlar'], ['ogit', 'Oʻgʻit jadvali'], ['himoya', 'Kasallik va zararkunandalar'], ['dorilash', 'Dorilash uchun qulay vaqt'], ['hosil', 'Hosil prognozi'], ['reja', 'Tomorqa rejasi'], ['sugordim', 'Bugun sugʻordim'], ['toxtat', 'Ertalabki xabarni toʻxtatish'], ['davom', 'Ertalabki xabarni yoqish'], ['ochir', 'Maʼlumotlarimni oʻchirish']];
const stats = { ups: 0, failed: 0, sent: 0, gone: 0 };

/* bitta qadam: yangi xabarlar (poll soniya kutib) va vaqti kelsa kunlik ish rejasi. Holat o'zgarsa true */
async function step(st, poll) {
  let changed = false;
  const ups = await tg('getUpdates', { offset: st.offset || 0, timeout: poll, allowed_updates: ['message', 'callback_query'] }, poll + 25);
  for (const up of ups) {
    st.offset = up.update_id + 1; changed = true; stats.ups++;
    try {
      if (up.message && up.message.chat && up.message.chat.type === 'private') await onMessage(st, up.message);
      else if (up.callback_query) await onCallback(st, up.callback_query);
    } catch (e) { stats.failed++; console.log('xabarni qayta ishlashda xato:', e.message); }
  }
  // kunlik ish rejasi: Toshkent vaqti 06:00 dan keyin, kuniga bir marta
  if (tzNow(NOWF()).getUTCHours() >= SEND_HOUR && st.lastDaily !== today()) {
    st.lastDaily = today(); changed = true;
    for (const [key, u] of Object.entries(st.users)) {
      if (!u.sub) continue;
      try { await sendAdvice(Number(key), u); stats.sent++; }
      catch (e) { if (e.code === 403) { delete st.users[key]; stats.gone++; } else console.log('kunlik xabar xatosi:', e.message); }
      await sleep(60);
    }
  }
  return changed;
}
/* holatni bot-state shoxchasiga yozib qo'yish (uzoq ishlaganda yo'qolmasin).
   Tarixsiz bitta commit: /ochir qilganlarning maʼlumoti eski commitlarda qolmasin (tools/holat.sh) */
const saqla = dir => execFileSync('sh', [new URL('../tools/holat.sh', import.meta.url).pathname, dir], { stdio: 'pipe' });
function persist() {
  if (!STATE_GIT) return;
  try {
    const g = a => execFileSync('git', ['-C', STATE_GIT, ...a], { stdio: 'pipe' });
    g(['add', '-A']);
    try { g(['diff', '--cached', '--quiet']); return; } catch { /* o'zgarish bor */ }
    saqla(STATE_GIT);
  } catch (e) { console.log('holatni saqlashda xato:', String(e.message).split('\n')[0]); }
}

async function main() {
  const st = load(); let changed = qaytaShifr;
  if (st.cmds !== 3) {
    await tg('setMyCommands', { commands: CMDS.map(([command, description]) => ({ command, description })) });
    st.cmds = 3; changed = true;
  }
  if (!LOOP_MS) {
    if (await step(st, 0)) changed = true;
    if (changed) save(st);
  } else {
    const t0 = Date.now(); let dirty = changed, last = 0;
    if (changed) save(st);
    while (Date.now() - t0 < LOOP_MS) {
      try { if (await step(st, 50)) { save(st); dirty = true; } }
      catch (e) { console.log('xato:', e.message); await sleep(10000); }
      if (dirty && Date.now() - last > 90e3) { persist(); dirty = false; last = Date.now(); }
    }
    if (dirty) persist();
  }
  // jurnalda shaxsiy ma'lumot yo'q: faqat sonlar
  console.log(`yangilanish: ${stats.ups} (xato ${stats.failed}), foydalanuvchi: ${Object.keys(st.users).length}, kunlik yuborildi: ${stats.sent}, botni oʻchirganlar: ${stats.gone}`);
}
main().catch(e => { console.log('Xato:', e.message); process.exit(1); });
