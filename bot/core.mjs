// Bog'bon boti: ob-havo, sug'orish hisobi (saytdagi bilan bir xil) va xabar matnlari.
import { readFileSync } from 'node:fs';
const D = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
export const CROPS = D.CROPS, KEYS = Object.keys(CROPS), RA = D.RA;
export const CITIES = D.REGIONS.flatMap(([rn, cs]) => cs.map(([id, n, lat, lon]) => ({ id, n, lat, lon, rn })));
export const city = id => CITIES.find(c => c.id === id);
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WD = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
export const deg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)) + '°';
export const fd = d => d.getUTCDate() + '-' + MON[d.getUTCMonth()];
const tlabel = { sun: 'quyoshli', cloud: 'bulutli', rain: 'yomgʻir', snow: 'qor' };
export const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const shortName = c => c.n.replace(/\s*\(.*\)/, '');
export const placeName = c => c.id === 'tas' ? 'Toshkent shahri' : c.n + ', ' + c.rn;

/* ---------- Toshkent vaqti (UTC+5) ---------- */
export const tzNow = (now = Date.now()) => new Date(now + 5 * 3600e3);       // UTC maydonlari = Toshkent vaqti
export const ymd = d => d.toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/* ---------- reja kodi: sayt <-> bot (t.me/...?start=KOD, sayt ?p=KOD) ---------- */
// KOD = <tuman id>-<uzunlik b36><oxirgi sug'orish b36>-<har qator: ekin raqami b36, 0 = bo'sh>
export function encodePlan(p) {
  return p.city + '-' + p.len.toString(36) + p.last.toString(36) + '-' + p.rows.map(k => k ? (KEYS.indexOf(k) + 1).toString(36) : '0').join('');
}
export function decodePlan(code) {
  const m = /^([a-z0-9_]+)-([0-9a-z])([0-9a-z])-([0-9a-z]{1,12})$/.exec(String(code || ''));
  if (!m || !city(m[1])) return null;
  const len = clamp(parseInt(m[2], 36), 3, 20), last = clamp(parseInt(m[3], 36), 0, 14);
  const rows = [...m[4]].map(ch => { const i = parseInt(ch, 36); return i > 0 && i <= KEYS.length ? KEYS[i - 1] : ''; });
  return { city: m[1], len, last, rows };
}

/* ---------- ob-havo (Open-Meteo, kalit kerak emas) ---------- */
export const OM = process.env.OM_API || 'https://api.open-meteo.com';
const wtype = (code, sn) => sn > 0 || [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95 ? 'rain' : code <= 1 ? 'sun' : 'cloud';
export async function forecast(c) {
  const u = OM + '/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max&current=temperature_2m,weather_code&timezone=Asia%2FTashkent&forecast_days=16&wind_speed_unit=ms';
  let err;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('open-meteo ' + r.status);
      const j = await r.json(), Dd = j.daily;
      const days = Dd.time.map((s, i) => {
        const code = +Dd.weather_code[i], sn = +Dd.snowfall_sum[i] || 0, pr = +Dd.precipitation_sum[i] || 0;
        return { d: new Date(s + 'T00:00:00Z'), tx: r1(+Dd.temperature_2m_max[i]), tn: r1(+Dd.temperature_2m_min[i]), pr: r1(pr), type: wtype(code, sn), wind: r1(+Dd.wind_speed_10m_max[i] || 0) };
      }).filter(f => isFinite(f.tx) && isFinite(f.tn));
      if (days.length < 2) throw new Error('open-meteo: kunlar yetarli emas');
      const cur = j.current && isFinite(+j.current.temperature_2m) ? { t: r1(+j.current.temperature_2m), type: wtype(+j.current.weather_code, 0) } : null;
      return { days, cur };
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 1500 * (k + 1))); }
  }
  throw err;
}

/* ---------- sug'orish hisobi (Hargreaves ET0 x Kc, saytdagi plan() bilan bir xil) ---------- */
const et0 = f => { const t = (f.tx + f.tn) / 2; return Math.max(0, .0023 * (t + 17.8) * Math.sqrt(Math.max(1, f.tx - f.tn)) * RA[f.d.getUTCMonth()]); };
const cet = (c, f) => et0(f) * c.kc * ((f.tx + f.tn) / 2 < c.tmin ? .35 : 1);
export function plan(plan, V) {
  const PL = {};
  for (const k of new Set(plan.rows.filter(Boolean))) {
    const c = CROPS[k]; let def = Math.min(c.thr * 1.9, plan.last * cet(c, V[0]));
    PL[k] = V.map(f => {
      const frozen = f.tx <= 2, e = cet(c, f), rain = f.pr * (f.type === 'snow' ? .6 : .85);
      def = Math.max(0, def + e - rain); let w = 0;
      if (!frozen && f.type !== 'rain' && f.type !== 'snow' && def >= c.thr) { w = def; def = 0; }
      return { w, frozen, m: clamp(Math.round(100 * (1 - def / (2 * c.thr))), 5, 100) };
    });
  }
  return PL;
}

/* ---------- xabar matni ---------- */
const dayName = (i, f) => i === 0 ? 'bugun' : i === 1 ? 'ertaga' : WD[f.d.getUTCDay()];
export function advice(p, fc, day = 0) {
  const c = city(p.city), V = fc.days, f = V[day], PL = plan(p, V), L = p.len;
  const rows = p.rows.map((k, i) => ({ k, i })).filter(o => o.k);
  const wr = rows.filter(o => PL[o.k][day].w > 0);
  const out = [];
  const head = day === 0 ? 'Bugun' : 'Ertaga';
  out.push('🌱 <b>Bogʻbon</b>, ' + fd(f.d) + ', ' + esc(shortName(c)));
  let w = head + ': ' + deg(f.tn) + '…' + deg(f.tx) + ', ' + tlabel[f.type] + (f.pr ? ' ' + f.pr + ' mm' : '') + ', shamol ' + f.wind + ' m/s.';
  if (day === 0 && fc.cur) w = 'Hozir ' + deg(fc.cur.t) + ', ' + tlabel[fc.cur.type] + '. ' + w;
  out.push(w, '');
  if (!rows.length) out.push('Tomorqangizda hali ekin yoʻq. Saytda qatorlarga ekin qoʻying.');
  else if (wr.length) {
    const tot = wr.reduce((s, o) => s + PL[o.k][day].w * .7 * L, 0);
    out.push('💧 <b>' + head + ' ' + wr.length + ' ta qatorni sugʻoring</b> (jami ~' + Math.round(tot) + ' L, ertalab yoki kechqurun):');
    for (const o of wr) out.push('• ' + (o.i + 1) + '-qator, ' + CROPS[o.k].n.toLowerCase() + ': ~' + Math.round(PL[o.k][day].w * .7 * L) + ' L');
  } else {
    const why = f.type === 'snow' ? 'qor namlik beradi' : f.tx <= 2 ? 'yer muzlagan' : f.type === 'rain' ? 'yomgʻir yetarli' : 'tuproqda namlik yetarli';
    let next = -1; for (let j = day + 1; j < V.length && next < 0; j++) if (rows.some(o => PL[o.k][j].w > 0)) next = j;
    out.push('✅ <b>' + head + ' sugʻorish kerak emas</b>: ' + why + '.');
    out.push(next >= 0 ? 'Keyingi sugʻorish: <b>' + dayName(next, V[next]) + ', ' + fd(V[next].d) + '</b>.' : 'Yaqin ' + V.length + ' kunda sugʻorish kerak boʻlmaydi.');
  }
  const planted = [...new Set(p.rows.filter(Boolean))], tender = planted.filter(k => f.tn < CROPS[k].frost).map(k => CROPS[k].n.toLowerCase());
  const W = [];
  if (f.tn <= 0) W.push('🥶 Ayoz: ' + deg(f.tn) + ' gacha. ' + (tender.length ? tender.join(', ') + ' ochiq yerda shikastlanadi: agrotolaga oʻrang yoki issiqxonaga oling.' : 'Ekinlaringiz bu sovuqqa chidaydi; qatorlarni mulchalang.'));
  else if (tender.length) W.push('🥶 Sovuq xavfi: ' + tender.join(', ') + ' uchun ' + deg(f.tn) + ' past, kechasi yopib qoʻying.');
  if (f.type === 'snow') W.push('❄️ Qor: ildizni sovuqdan saqlaydi. Plyonka va issiqxona ustidagi ogʻir qorni tushirib turing.');
  if (f.type === 'rain') W.push('🌧 Yomgʻir ' + f.pr + ' mm: egatlardan suv chiqib ketishini tekshiring.');
  if (f.tx >= 35) W.push('🔥 Jazirama ' + deg(f.tx) + ': ertalab 6–8 yoki kechqurun 19 dan keyin sugʻoring.');
  if (f.wind >= 10) W.push('💨 Kuchli shamol ' + f.wind + ' m/s: tayoq va toʻrlarni mahkam bogʻlang.');
  if (W.length) out.push('', ...W);
  if (day === 0 && V[1]) out.push('', 'Ertaga: ' + deg(V[1].tn) + '…' + deg(V[1].tx) + ', ' + tlabel[V[1].type] + (V[1].pr ? ' ' + V[1].pr + ' mm' : '') + '.');
  return { text: out.join('\n'), water: wr.length > 0 };
}

export function planText(p) {
  const c = city(p.city), out = ['🗺 <b>Tomorqangiz</b>', 'Joy: ' + esc(placeName(c)), 'Qator uzunligi: ' + p.len + ' m', ''];
  p.rows.forEach((k, i) => out.push((i + 1) + '-qator: ' + (k ? CROPS[k].n : 'boʻsh')));
  return out.join('\n');
}
