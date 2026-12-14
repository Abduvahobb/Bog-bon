// Bog'bon Telegram boti (@TomorqaUzBot). GitHub Actions uni har 5 daqiqada ishga tushiradi:
// yangi xabarlarga javob beradi va Toshkent vaqti bilan 06:00 dan keyin kunlik ish rejasini bir marta yuboradi.
// 05:40 dagi alohida jadval ishga tushsa, 06:00 gacha kutib, xabarni aynan vaqtida yuboradi.
// Kerak: BOT_TOKEN (GitHub Secrets). Holat (obunachilar) STATE_FILE da AES-256-GCM bilan shifrlangan.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { city, decodePlan, encodePlan, forecast, advice, planText, placeName, esc, tzNow, ymd, daysBetween, pdOf, fertText, protectText, sprayText, harvestText } from './core.mjs';

const TOKEN = process.env.BOT_TOKEN || '';
const TG = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + TOKEN;
const SITE = (process.env.SITE_URL || 'https://abduvahobb.github.io/Bog-bon/').replace(/\/?$/, '/');
const STATE_FILE = process.env.STATE_FILE || 'state.enc';
const SEND_HOUR = 6;
let NOW = process.env.NOW_MS ? +process.env.NOW_MS : Date.now();   // sinov uchun

if (!TOKEN) { console.log('BOT_TOKEN yoʻq: repo Settings → Secrets → Actions ga BOT_TOKEN qoʻshing.'); process.exit(0); }

/* ---------- shifrlangan holat ---------- */
const KEY = createHash('sha256').update('bogbon-state:' + TOKEN).digest();
function load() {
  if (!existsSync(STATE_FILE)) return { offset: 0, users: {}, lastDaily: '' };
  const raw = Buffer.from(readFileSync(STATE_FILE, 'utf8'), 'base64');
  const d = createDecipheriv('aes-256-gcm', KEY, raw.subarray(0, 12)); d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8'));
}
function save(st) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', KEY, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(st), 'utf8'), c.final()]);
  writeFileSync(STATE_FILE, Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64'));
}

/* ---------- Telegram ---------- */
async function tg(method, body) {
  for (let k = 0; k < 3; k++) {
    const r = await fetch(TG + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(20000) });
    const j = await r.json().catch(() => ({ ok: false }));
    if (j.ok) return j.result;
    if (j.error_code === 429) { await new Promise(r => setTimeout(r, ((j.parameters && j.parameters.retry_after) || 2) * 1000)); continue; }
    const e = new Error('telegram ' + method + ': ' + (j.description || r.status)); e.code = j.error_code; throw e;
  }
  throw new Error('telegram ' + method + ': juda koʻp soʻrov');
}
const send = (chat, text, buttons) => tg('sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}) });

/* ---------- foydalanuvchi rejasi ---------- */
const today = () => ymd(tzNow(NOW));
const todayDn = () => Math.floor(Date.parse(today()) / 864e5);
const nowHr = () => tzNow(NOW).getUTCHours();
const curPlan = u => { const p = { city: u.city, len: u.len, rows: u.rows, pd: u.pd || null, last: Math.max(0, Math.min(14, daysBetween(u.lastWater, today()))) }; p.pdFull = pdOf(p, todayDn()); return p; };
const siteBtn = (u, label = '🗺 Saytda tahrirlash') => [{ text: label, url: SITE + (u ? '?p=' + encodePlan(curPlan(u), todayDn()) : '') }];
const fcCache = new Map();
const fcFor = id => { if (!fcCache.has(id)) fcCache.set(id, forecast(city(id), today())); return fcCache.get(id); };
/* Telegram xabari 4096 belgidan oshmasin: qator chegarasida bo'lamiz */
const chunks = t => { const out = []; let cur = ''; for (const l of t.split('\n')) { if ((cur + '\n' + l).length > 3900) { out.push(cur); cur = l; } else cur = cur ? cur + '\n' + l : l; } if (cur) out.push(cur); return out; };
async function sendLong(chat, text, kb) { const c = chunks(text); for (let i = 0; i < c.length; i++) await send(chat, c[i], i === c.length - 1 ? kb : undefined); }

async function sendAdvice(chat, u, day = 0) {
  const fc = await fcFor(u.city), a = advice(curPlan(u), fc, day, day === 0 ? nowHr() : 0);
  const kb = [];
  if (a.water && day === 0) kb.push([{ text: '✅ Sugʻordim', callback_data: 'w' }]);
  kb.push([{ text: '🌿 Oʻgʻit', callback_data: 'f' }, { text: '🛡 Himoya', callback_data: 'h' }, { text: '🧺 Hosil', callback_data: 'y' }]);
  kb.push(siteBtn(u));
  const hint = !u.pd ? '\n\n<i>Ekilgan sanalar mavsum boʻyicha taxmin qilindi. Aniqroq hisob uchun saytda har bir qatorning ekilgan sanasini kiriting va qayta ulang.</i>' : '';
  await sendLong(chat, a.text + (a.water && day === 0 ? '\n\n<i>Sugʻorgach «Sugʻordim» ni bosing: hisob shu kundan qayta boshlanadi.</i>' : '') + hint, kb);
}
async function sendTopic(chat, u, kind) {
  const fc = await fcFor(u.city), p = curPlan(u);
  const t = kind === 'f' ? fertText(p, fc) : kind === 'h' ? protectText(p, fc, nowHr()) : kind === 'y' ? harvestText(p, fc) : sprayText(p, fc, nowHr());
  await sendLong(chat, t, [siteBtn(u)]);
}

const HELP = ['<b>Bogʻbon</b> tomorqangiz uchun haqiqiy ob-havoga qarab ish rejasi tuzadi.', '',
  '/bugun: bugungi ishlar', '/ertaga: ertangi ishlar', '/ogit: oʻgʻit jadvali', '/himoya: kasallik va zararkunandalar',
  '/dorilash: dorilash uchun qulay vaqt', '/hosil: hosil qachon va qancha', '/reja: tomorqangiz rejasi', '/sugordim: bugun sugʻordim deb belgilash',
  '/toxtat: ertalabki xabarni toʻxtatish', '/davom: ertalabki xabarni qayta yoqish', '',
  'Har kuni soat 6 da ish rejasini yuboraman. Rejani saytda tuzasiz yoki oʻzgartirasiz.'].join('\n');

async function onMessage(st, m) {
  const chat = m.chat.id, key = String(chat), text = (m.text || '').trim(), u = st.users[key];
  const [cmd0, arg] = text.split(/\s+/, 2), cmd = (cmd0 || '').replace(/@\w+$/, '').toLowerCase();
  if (cmd === '/start') {
    const p = decodePlan(arg, todayDn());
    if (p) {
      st.users[key] = { city: p.city, len: p.len, rows: p.rows, pd: p.pd, lastWater: ymd(new Date(Date.parse(today()) - p.last * 864e5)), sub: true, since: (u && u.since) || today() };
      await send(chat, '✅ Tomorqangiz saqlandi: <b>' + esc(placeName(city(p.city))) + '</b>, ' + p.rows.filter(Boolean).length + ' ta ekilgan qator.\nHar kuni soat 6 da ish rejasini yuboraman: sugʻorish, oʻgʻit, kasallik, dorilash va hosil. Bugungisi:');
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
  if (cmd === '/sugordim') { u.lastWater = today(); return send(chat, '✅ Belgilandi: bugun sugʻorildi. Keyingi sugʻorishni ob-havoga qarab aytaman.'); }
  if (cmd === '/toxtat') { u.sub = false; return send(chat, 'Ertalabki xabar toʻxtatildi. Qayta yoqish: /davom'); }
  if (cmd === '/davom') { u.sub = true; return send(chat, 'Ertalabki xabar yoqildi: har kuni soat 6 da.'); }
  return send(chat, HELP);
}

async function onCallback(st, q) {
  const chat = q.message && q.message.chat.id, u = chat != null && st.users[String(chat)];
  if (q.data === 'w' && u) { u.lastWater = today(); await tg('answerCallbackQuery', { callback_query_id: q.id, text: 'Belgilandi: bugun sugʻorildi' }); return; }
  if (u && ['f', 'h', 'y', 's'].includes(q.data)) { await tg('answerCallbackQuery', { callback_query_id: q.id }); return sendTopic(chat, u, q.data); }
  await tg('answerCallbackQuery', { callback_query_id: q.id });
}

async function main() {
  const st = load(); let changed = false;
  if (st.cmds !== 2) {
    await tg('setMyCommands', { commands: [['bugun', 'Bugungi ishlar'], ['ertaga', 'Ertangi ishlar'], ['ogit', 'Oʻgʻit jadvali'], ['himoya', 'Kasallik va zararkunandalar'], ['dorilash', 'Dorilash uchun qulay vaqt'], ['hosil', 'Hosil prognozi'], ['reja', 'Tomorqa rejasi'], ['sugordim', 'Bugun sugʻordim'], ['toxtat', 'Ertalabki xabarni toʻxtatish'], ['davom', 'Ertalabki xabarni yoqish']].map(([command, description]) => ({ command, description })) });
    st.cmds = 2; changed = true;
  }
  // 1) yangi xabarlar
  const ups = await tg('getUpdates', { offset: st.offset || 0, timeout: 0, allowed_updates: ['message', 'callback_query'] });
  let handled = 0, failed = 0;
  for (const up of ups) {
    st.offset = up.update_id + 1; changed = true;
    try {
      if (up.message && up.message.chat && up.message.chat.type === 'private') await onMessage(st, up.message);
      else if (up.callback_query) await onCallback(st, up.callback_query);
      handled++;
    } catch (e) { failed++; console.log('xabarni qayta ishlashda xato:', e.message); }
  }
  // 2) kunlik ish rejasi: Toshkent vaqti 06:00 dan keyin, kuniga bir marta.
  // 05:40–05:59 da ishga tushgan boʻlsak (alohida jadval), 06:00 gacha kutamiz.
  let t = tzNow(NOW); let sent = 0, gone = 0;
  const minsTo = SEND_HOUR * 60 - (t.getUTCHours() * 60 + t.getUTCMinutes());
  if (!process.env.NOW_MS && minsTo > 0 && minsTo <= 20 && st.lastDaily !== today()) {
    if (changed) save(st);
    await new Promise(r => setTimeout(r, (minsTo * 60 - t.getUTCSeconds() + 5) * 1000));
    NOW = Date.now(); t = tzNow(NOW);
  }
  if (t.getUTCHours() >= SEND_HOUR && st.lastDaily !== today()) {
    st.lastDaily = today(); changed = true;
    for (const [key, u] of Object.entries(st.users)) {
      if (!u.sub) continue;
      try { await sendAdvice(Number(key), u); sent++; }
      catch (e) { if (e.code === 403) { delete st.users[key]; gone++; } else console.log('kunlik xabar xatosi:', e.message); }
      await new Promise(r => setTimeout(r, 60));
    }
  }
  if (changed) save(st);
  // jurnalda shaxsiy ma'lumot yo'q: faqat sonlar
  console.log(`yangilanish: ${ups.length} (xato ${failed}), foydalanuvchi: ${Object.keys(st.users).length}, kunlik yuborildi: ${sent}, botni oʻchirganlar: ${gone}`);
}
main().catch(e => { console.log('Xato:', e.message); process.exit(1); });
