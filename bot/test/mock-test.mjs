// Botni Telegram va Open-Meteo taqlidi bilan sinash: node bot/test/mock-test.mjs
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const pexec = promisify(execFile);
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const sent = [], answered = []; let updates = [], cmds = null, omHits = 0;
const days = n => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 6, 10 + i)).toISOString().slice(0, 10));
const srv = http.createServer(async (req, res) => {
  let body = ''; for await (const ch of req) body += ch;
  const json = o => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url.startsWith('/v1/forecast')) {   // Open-Meteo: issiq yoz, quruq
    omHits++; const t = days(16);
    return json({ current: { temperature_2m: 31.4, weather_code: 0 }, daily: { time: t, weather_code: t.map(() => 0), temperature_2m_max: t.map((_, i) => i === 2 ? 37 : 34), temperature_2m_min: t.map(() => 21), precipitation_sum: t.map(() => 0), snowfall_sum: t.map(() => 0), wind_speed_10m_max: t.map(() => 4) } });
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
// Toshkent: 2026-07-10 06:30 va 07:10
const T0630 = Date.UTC(2026, 6, 10, 1, 30), T0710 = Date.UTC(2026, 6, 10, 2, 10);
const run = async (now, token = 'TEST:TOKEN') => (await pexec('node', [new URL('../bot.mjs', import.meta.url).pathname], { env: { ...process.env, BOT_TOKEN: token, TG_API: base, OM_API: base, STATE_FILE: STATE, NOW_MS: String(now), SITE_URL: 'https://abduvahobb.github.io/Bog-bon/' }, encoding: 'utf8' })).stdout;
const msg = (id, chat, text) => ({ update_id: id, message: { message_id: id, chat: { id: chat, type: 'private' }, text } });

// 1) /start reja kodi bilan (Toshkent, 6 qator, oxirgi sug'orish 4 kun oldin), 06:30 da: kunlik hali yo'q
updates = [msg(100, 555, '/start tas-a4-121256'), msg(101, 777, '/start'), msg(102, 888, '/bugun')];
let out = await run(T0630); console.log(out.trim());
assert.ok(cmds && cmds.length === 6, 'buyruqlar oʻrnatildi');
assert.equal(sent.filter(s => s.chat_id === 555).length, 2, '555 ga tasdiq + maslahat');
const adv = sent.find(s => s.chat_id === 555 && s.text.includes('Bogʻbon</b>'));
console.log('\n--- 555 ga maslahat ---\n' + adv.text + '\n tugmalar: ' + JSON.stringify(adv.reply_markup.inline_keyboard));
assert.ok(adv.text.includes('Hozir +31°'), 'hozirgi harorat');
assert.ok(/sugʻoring/.test(adv.text), 'issiqda sugʻorish kerak');
assert.equal(adv.reply_markup.inline_keyboard[0][0].callback_data, 'w');
assert.ok(adv.reply_markup.inline_keyboard[1][0].url.startsWith('https://abduvahobb.github.io/Bog-bon/?p=tas-a'), 'sayt havolasi rejali');
assert.ok(sent.find(s => s.chat_id === 777).text.includes('Telegram botga ulash'), 'rejasiz /start: saytga yoʻllaydi');
assert.ok(sent.find(s => s.chat_id === 888).text.includes('Avval saytda'), 'rejasiz /bugun');
assert.ok(existsSync(STATE) && !readFileSync(STATE, 'utf8').includes('555'), 'holat shifrlangan');

// 2) qayta ishga tushirish: eski xabarlar qayta ishlanmaydi
let n = sent.length; out = await run(T0630 + 300e3); assert.equal(sent.length, n, 'takror yoʻq');

// 3) "Sug'ordim" tugmasi, /reja, /toxtat (888 ro'yxatda emas)
updates.push({ update_id: 103, callback_query: { id: 'cb1', data: 'w', message: { chat: { id: 555 } } } }, msg(104, 555, '/reja'), msg(105, 555, '/ertaga'));
await run(T0630 + 600e3);
assert.equal(answered.at(-1).text, 'Belgilandi: bugun sugʻorildi');
const reja = sent.at(-2).text, ert = sent.at(-1).text; console.log('\n--- /reja ---\n' + reja + '\n\n--- /ertaga ---\n' + ert);
assert.ok(reja.includes('1-qator: Pomidor') && reja.includes('2-qator: Kartoshka'));
assert.ok(ert.includes('Ertaga'));

// 4) 07:10 kunlik xabar: faqat bir marta; sug'orilgani uchun bugun kerak emas bo'lishi mumkin
n = sent.length; await run(T0710); const daily = sent.slice(n); assert.equal(daily.length, 1, 'kunlik bitta (faqat 555)');
console.log('\n--- 07:10 kunlik ---\n' + daily[0].text);
n = sent.length; await run(T0710 + 300e3); assert.equal(sent.length, n, 'kunlik ikkinchi marta yoʻq');

// 5) /toxtat -> ertangi kunlik kelmaydi; /davom -> keladi
updates.push(msg(106, 555, '/toxtat')); await run(T0710 + 600e3);
n = sent.length; await run(T0710 + 864e5); assert.equal(sent.length, n, 'toʻxtatilganga yuborilmaydi');
updates.push(msg(107, 555, '/davom')); await run(T0710 + 864e5 + 300e3);
n = sent.length; await run(T0710 + 2 * 864e5); assert.equal(sent.length - n, 1, 'davomdan keyin keladi');

// 6) noto'g'ri token bilan shifrlangan holat ochilmaydi
await assert.rejects(run(T0710, 'BOSHQA:TOKEN'));
console.log('\nOpen-Meteo soʻrovlari:', omHits, '\nHAMMASI OʻTDI ✅');
srv.close();
