// Botni Telegram va Open-Meteo taqlidi bilan sinash: node bot/test/mock-test.mjs
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const pexec = promisify(execFile);
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const AGRO = createRequire(import.meta.url)('../../src/js/agro.js');

const sent = [], answered = []; let updates = [], cmds = null, omHits = 0;
const day0 = Date.UTC(2026, 6, 10), iso = ms => new Date(ms).toISOString().slice(0, 10);
const srv = http.createServer(async (req, res) => {
  let body = ''; for await (const ch of req) body += ch;
  const json = o => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url.startsWith('/v1/forecast')) {   // Open-Meteo: issiq yoz, quruq
    omHits++; const q = new URL(req.url, 'http://x').searchParams, past = +q.get('past_days') || 0;
    assert.ok(q.get('hourly').includes('relative_humidity_2m') && q.get('daily').includes('et0_fao_evapotranspiration'), 'soatlik va ET0 soʻraladi');
    const t = Array.from({ length: past + 16 }, (_, i) => iso(day0 + (i - past) * 864e5)), fi = i => i - past;   // fi: bugundan farq
    const hourly = { time: [], temperature_2m: [], relative_humidity_2m: [], precipitation_probability: [], precipitation: [], wind_speed_10m: [] };
    t.forEach((d, i) => { for (let h = 0; h < 24; h++) { hourly.time.push(d + 'T' + String(h).padStart(2, '0') + ':00'); hourly.temperature_2m.push(21 + 13 * Math.max(0, Math.sin(Math.PI * (h - 6) / 14))); hourly.relative_humidity_2m.push(fi(i) === 4 ? 90 : 40); hourly.precipitation_probability.push(fi(i) === 4 ? 80 : 5); hourly.precipitation.push(fi(i) === 4 ? .5 : 0); hourly.wind_speed_10m.push(h > 11 && h < 16 ? 5 : 2); } });
    return json({ current: { temperature_2m: 31.4, weather_code: 0 }, hourly, daily: { time: t, weather_code: t.map((_, i) => fi(i) === 4 ? 63 : 0), temperature_2m_max: t.map((_, i) => fi(i) < 0 ? 33 : fi(i) === 2 ? 37 : 34), temperature_2m_min: t.map(() => 21), precipitation_sum: t.map((_, i) => fi(i) === 4 ? 8 : 0), snowfall_sum: t.map(() => 0), wind_speed_10m_max: t.map(() => 4), et0_fao_evapotranspiration: t.map(() => 6.5), precipitation_probability_max: t.map((_, i) => fi(i) === 4 ? 85 : 5) } });
  }
  const m = /^\/botTEST:TOKEN\/(\w+)$/.exec(req.url); if (!m) { res.writeHead(404); return res.end(); }
  const b = body ? JSON.parse(body) : {};
  if (m[1] === 'getUpdates') { const u = updates.filter(x => x.update_id >= (b.offset || 0)); return json({ ok: true, result: u }); }
  if (m[1] === 'sendMessage') { sent.push(b); return json({ ok: true, result: { message_id: sent.length } }); }
  if (m[1] === 'answerCallbackQuery') { answered.push(b); return json({ ok: true, result: true }); }
  if (m[1] === 'setMyCommands') { cmds = b.commands; return json({ ok: true, result: true }); }
  json({ ok: false, description: 'unknown' });
});
await new Promise(r => srv.listen(0, r));
const base = 'http://127.0.0.1:' + srv.address().port, dir = mkdtempSync(join(tmpdir(), 'bogbon-')), STATE = join(dir, 'state.enc');
// Toshkent: 2026-07-10 05:30 (kunlik hali yo'q) va 06:10 (kunlik ish rejasi)
const T0630 = Date.UTC(2026, 6, 10, 0, 30), T0710 = Date.UTC(2026, 6, 10, 1, 10);
// ekilgan sanalar: pomidor 1-iyun va 25-aprel, kartoshka 20-mart, piyoz 25-mart, sarimsoq 20-oktabr (2025)
const dn = (y, m, d) => AGRO.dnOf(y, m, d), PD = [dn(2026, 5, 1), dn(2026, 2, 20), dn(2026, 3, 25), dn(2026, 2, 20), dn(2026, 2, 25), dn(2025, 9, 20)].map(AGRO.encD).join('');
const run = async (now, token = 'TEST:TOKEN', extra = {}) => (await pexec('node', [new URL('../bot.mjs', import.meta.url).pathname], { env: { ...process.env, BOT_TOKEN: token, TG_API: base, OM_API: base, STATE_FILE: STATE, NOW_MS: String(now), SITE_URL: 'https://abduvahobb.github.io/Bog-bon/', ...extra }, encoding: 'utf8' })).stdout;
const msg = (id, chat, text) => ({ update_id: id, message: { message_id: id, chat: { id: chat, type: 'private' }, text } });

// 1) /start reja kodi bilan (Toshkent, 6 qator, oxirgi sug'orish 8 kun oldin), 06:30 da: kunlik hali yo'q
updates = [msg(100, 555, '/start tas-a8-121256-' + PD), msg(101, 777, '/start'), msg(102, 888, '/bugun')];
let out = await run(T0630); console.log(out.trim());
assert.ok(cmds && cmds.length === 11, 'buyruqlar oʻrnatildi');
assert.equal(sent.filter(s => s.chat_id === 555).length, 2, '555 ga tasdiq + ish rejasi');
const adv = sent.filter(s => s.chat_id === 555).at(-1);
console.log('\n--- 555 ga maslahat ---\n' + adv.text + '\n tugmalar: ' + JSON.stringify(adv.reply_markup.inline_keyboard));
assert.ok(adv.text.includes('Hozir +31°'), 'hozirgi harorat');
assert.ok(/Sugʻorish: /.test(adv.text), 'issiqda sugʻorish kerak');
assert.ok(adv.text.includes('Bugungi ishlar') && adv.text.includes('Hosil yigʻish'), 'ish rejasi: hosil yigʻish');
assert.equal(adv.reply_markup.inline_keyboard[0][0].callback_data.replace(/[0-5]+$/, ''), 'w:');
assert.ok(adv.reply_markup.inline_keyboard[2][0].url.startsWith('https://abduvahobb.github.io/Bog-bon/?p=tas-a') && adv.reply_markup.inline_keyboard[2][0].url.endsWith(PD), 'sayt havolasi rejali, sanalar bilan');
assert.ok(sent.find(s => s.chat_id === 777).text.includes('Telegram botga ulash'), 'rejasiz /start: saytga yoʻllaydi');
assert.ok(sent.find(s => s.chat_id === 888).text.includes('Avval saytda'), 'rejasiz /bugun');
assert.ok(existsSync(STATE) && !readFileSync(STATE, 'utf8').includes('555'), 'holat shifrlangan');

// 2) qayta ishga tushirish: eski xabarlar qayta ishlanmaydi
let n = sent.length; out = await run(T0630 + 300e3); assert.equal(sent.length, n, 'takror yoʻq');

// 3) "Sug'ordim" tugmasi, /reja, /toxtat (888 ro'yxatda emas)
updates.push({ update_id: 103, callback_query: { id: 'cb1', data: 'w', message: { chat: { id: 555 } } } }, msg(104, 555, '/reja'), msg(105, 555, '/ertaga'));
await run(T0630 + 600e3);
assert.equal(answered.at(-1).text, 'Belgilandi: 1, 2, 3, 4, 5, 6-qator bugun sugʻorildi');
const reja = sent.at(-2).text, ert = sent.at(-1).text; console.log('\n--- /reja ---\n' + reja + '\n\n--- /ertaga ---\n' + ert);
assert.ok(reja.includes('1-qator: Pomidor, ekilgan 1-iyun') && reja.includes('2-qator: Kartoshka'));
assert.ok(ert.includes('Ertaga'));

// 3b) mavzuli buyruqlar va tugmalar
updates.push(msg(110, 555, '/ogit'), msg(111, 555, '/himoya'), msg(112, 555, '/hosil'), msg(113, 555, '/dorilash'), { update_id: 114, callback_query: { id: 'cb2', data: 'y', message: { chat: { id: 555 } } } });
n = sent.length; await run(T0630 + 900e3); const top = sent.slice(n).map(s => s.text);
console.log('\n--- /ogit ---\n' + top[0] + '\n\n--- /himoya ---\n' + top[1] + '\n\n--- /hosil ---\n' + top[2] + '\n\n--- /dorilash ---\n' + top[3]);
assert.equal(top.length, 5, '4 buyruq + tugma');
assert.ok(top[0].includes('Oʻgʻit jadvali'), '/ogit');
// oʻgʻit jadvali yigʻindisi vazirlik meʼyoriga (sof modda, kg/ga) teng
for (const k in AGRO.RASMIY) { const o = AGRO.RASMIY[k]; if (!o.npk) continue; const t = {}; AGRO.A[k].fert.forEach(e => e[3].forEach(([n, g]) => t[n] = (t[n] || 0) + g));
  const got = [t['ammiakli selitra'] * 3.4, t.superfosfat * 1.9, t['kaliy sulfat'] * 5]; o.npk.forEach((v, i) => assert.ok(Math.abs(v - got[i]) < 1, k + ' NPK ' + got)); }
// Oʻzgidromet javobi: kun va tun qismlari, yogʻin turi
{ const U = AGRO.uzhDays([{ date: '2026-12-24', day_part: 'night', air_t_min: -10, air_t_max: -8, wind_speed_max: 8, cloud_amount: 'partly_cloudy', precipitation: 'light_snow' }, { date: '2026-12-24', day_part: 'day', air_t_min: -2, air_t_max: 0, wind_speed_max: 5, cloud_amount: 'clear', precipitation: 'none' }, { date: '2026-12-25', day_part: 'day', air_t_max: 1 }]);
  const f = [{ dn: 20811, tx: 5, tn: 1, pr: 2 }, { dn: 20812, tx: 5, tn: 1, pr: 2 }]; assert.equal(AGRO.uzhApply(f, U, x => x.dn), 1); assert.deepEqual([f[0].tx, f[0].tn, f[0].type, f[0].wind, f[1].tx], [0, -10, 'snow', 8, 5]); }
assert.ok(top[1].includes('Kolorado') && top[1].includes('Davolash'), '/himoya');
assert.ok(top[2].includes('Hosil prognozi') && /\d+–\d+ kg/.test(top[2]), '/hosil');
assert.ok(/Bugun|Ertaga/.test(top[3]) && top[3].includes(':00'), '/dorilash: soat oraligʻi');
assert.ok(top[4].includes('Hosil prognozi'), 'hosil tugmasi');

// 4) 06:10 kunlik xabar: faqat bir marta; sug'orilgani uchun bugun kerak emas bo'lishi mumkin
n = sent.length; await run(T0710); const daily = sent.slice(n); assert.equal(daily.length, 1, 'kunlik bitta (faqat 555)');
console.log('\n--- 06:10 kunlik ---\n' + daily[0].text);
assert.ok(daily[0].text.startsWith('🌅') && daily[0].text.includes('Qatorlar'), 'kunlik ish rejasi');
n = sent.length; await run(T0710 + 300e3); assert.equal(sent.length, n, 'kunlik ikkinchi marta yoʻq');

// 5) /toxtat -> ertangi kunlik kelmaydi; /davom -> keladi
updates.push(msg(120, 555, '/toxtat')); await run(T0710 + 600e3);
n = sent.length; await run(T0710 + 864e5); if (sent.length !== n) console.log('KUTILMAGAN:', JSON.stringify(sent.slice(n)).slice(0, 600)); assert.equal(sent.length, n, 'toʻxtatilganga yuborilmaydi');
updates.push(msg(121, 555, '/davom')); await run(T0710 + 864e5 + 300e3);
n = sent.length; await run(T0710 + 2 * 864e5); assert.equal(sent.length - n, 1, 'davomdan keyin keladi');

// 5b) uzluksiz rejim (GitHub'dagi kabi): 3 soniya ishlaydi, xabarga javob beradi, kunlikni takrorlamaydi
updates.push(msg(130, 555, '/hosil'));
n = sent.length;
await pexec('node', [new URL('../bot.mjs', import.meta.url).pathname], { env: { ...process.env, BOT_TOKEN: 'TEST:TOKEN', TG_API: base, OM_API: base, STATE_FILE: STATE, NOW_MS: String(T0710 + 2 * 864e5 + 600e3), LOOP_MINUTES: '0.05' }, encoding: 'utf8' });
assert.equal(sent.length - n, 1, 'uzluksiz rejimda bitta javob, kunlik takrorlanmaydi');
assert.ok(sent.at(-1).text.includes('Hosil prognozi'));

// 5c) STATE_KEY qoʻshildi: eski holat token bilan ochiladi, yangi kalit bilan yoziladi; keyin token almashsa ham ochiladi
const enc0 = readFileSync(STATE, 'utf8'); await run(T0710 + 2 * 864e5 + 700e3, 'TEST:TOKEN', { STATE_KEY: 'yangi-kalit' });
assert.notEqual(readFileSync(STATE, 'utf8'), enc0, 'qayta shifrlandi');
await assert.rejects(run(T0710 + 2 * 864e5 + 800e3), 'endi faqat token bilan ochilmaydi');
const enc1 = readFileSync(STATE, 'utf8'); await assert.rejects(run(T0710 + 2 * 864e5 + 800e3, 'TEST:TOKEN', { STATE_KEY: 'xato' })); assert.equal(readFileSync(STATE, 'utf8'), enc1, 'ochilmagan holat ustidan yozilmaydi');
// 5d) /ochir: maʼlumot oʻchadi, keyin /reja saytga yoʻllaydi
updates.push(msg(140, 555, '/ochir'), msg(141, 555, '/reja')); n = sent.length; await run(T0710 + 2 * 864e5 + 900e3, 'TEST:TOKEN', { STATE_KEY: 'yangi-kalit' });
assert.ok(sent[n].text.includes('oʻchirildi') && sent[n + 1].text.includes('Avval saytda'), '/ochir');
n = sent.length; await run(T0710 + 3 * 864e5, 'TEST:TOKEN', { STATE_KEY: 'yangi-kalit' }); assert.equal(sent.length, n, 'oʻchirilganga kunlik xabar yoʻq');

// 6) noto'g'ri token bilan shifrlangan holat ochilmaydi
await assert.rejects(run(T0710, 'BOSHQA:TOKEN'));
console.log('\nOpen-Meteo soʻrovlari:', omHits, '\nHAMMASI OʻTDI ✅');
srv.close();
