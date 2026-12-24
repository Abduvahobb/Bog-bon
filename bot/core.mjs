// Bog'bon boti: ob-havo, sug'orish hisobi va kunlik ish rejasi (saytdagi bilan bir xil hisob: src/js/agro.js).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const AGRO = createRequire(import.meta.url)('../src/js/agro.js');
const D = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));
export const CROPS = D.CROPS, KEYS = Object.keys(CROPS), RA = D.RA;
export const CITIES = D.REGIONS.flatMap(([rn, cs]) => cs.map(([id, n, lat, lon, dt]) => ({ id, n, lat, lon, dt: dt || 0, rn })));
const GEO = /^g([0-9a-z]{3})_([0-9a-z]{3})$/;
export function city(id) {
  const c = CITIES.find(c => c.id === id); if (c) return c;
  const m = GEO.exec(id || ''); if (!m) return null;
  const lat = parseInt(m[1], 36) / 100, lon = parseInt(m[2], 36) / 100;
  if (!(lat > 36 && lat < 46.5 && lon > 55 && lon < 74)) return null;
  let best = CITIES[0], bd = 1e9;
  for (const c of CITIES) { const d = (c.lat - lat) ** 2 + ((c.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2; if (d < bd) { bd = d; best = c; } }
  return { id, n: 'Mening joyim', lat, lon, dt: best.dt, rn: best.rn, near: best.n, geo: 1 };
}
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const WD = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
export const deg = v => { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°'; };
export const fd = d => d.getUTCDate() + '-' + MON[d.getUTCMonth()];
const tlabel = { sun: 'quyoshli', cloud: 'bulutli', rain: 'yomgʻir', snow: 'qor' };
export const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export const shortName = c => c.n.replace(/\s*\(.*\)/, '');
export const placeName = c => c.geo ? 'Mening joyim (' + c.near + ' yaqinida)' : c.id === 'tas' ? 'Toshkent shahri' : c.n + ', ' + c.rn;

/* ---------- Toshkent vaqti (UTC+5) ---------- */
export const tzNow = (now = Date.now()) => new Date(now + 5 * 3600e3);       // UTC maydonlari = Toshkent vaqti
export const ymd = d => d.toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const dnOf = d => Math.floor(+d / 864e5);

/* ---------- reja kodi: sayt <-> bot (t.me/...?start=KOD, sayt ?p=KOD) ----------
 KOD = <joy>-<uzunlik b36><oxirgi sug'orish b36>-<har qator ekin raqami b36, 0 = bo'sh>[-<har qator ekilgan sana, 2 belgi>] */
const b36 = (v, w) => Math.round(v).toString(36).padStart(w, '0');
/* har qator necha kun oldin sug'orilgan: kod oxirida -w<har qatorga 1 belgi, 0..35 kun>. Eski kodlarda bu qism yo'q: hamma qatorga bitta 'last' */
const lwOf = (s, n) => s && s.length === n ? [...s].map(ch => parseInt(ch, 36)) : null;
const lwTail = p => p.lw && p.lw.length === p.rows.length ? '-w' + p.lw.map(d => clamp(Math.round(d) || 0, 0, 35).toString(36)).join('') : '';
const isV1 = p => p.len >= 3 && p.len <= 20 && Math.abs((p.ew || .7) - .7) < .001 && (!p.cnt || p.cnt.every(c => c === 1));
export function encodePlan(p, today) {
  if (!isV1(p)) return p.city + '-z' + b36(Math.min(p.len, 1295), 2) + p.last.toString(36) + b36((p.ew || .7) * 20, 1) + '-' + p.rows.map(k => k ? (KEYS.indexOf(k) + 1).toString(36) : '0').join('') +
    '-' + p.rows.map((k, i) => AGRO.encD(k && p.pd && p.pd[i] != null ? p.pd[i] : today)).join('') + '-' + p.rows.map((_, i) => b36(Math.min((p.cnt && p.cnt[i]) || 1, 1295), 2)).join('') + lwTail(p);
  return p.city + '-' + p.len.toString(36) + p.last.toString(36) + '-' + p.rows.map(k => k ? (KEYS.indexOf(k) + 1).toString(36) : '0').join('') +
    '-' + p.rows.map((k, i) => AGRO.encD(k && p.pd && p.pd[i] != null ? p.pd[i] : today)).join('') + lwTail(p);
}
export function decodePlan(code, today) {
  const z = /^([a-z0-9_]+)-z([0-9a-z]{2})([0-9a-z])([0-9a-z])-([0-9a-z]{1,12})-([0-9a-z]{2,24})-([0-9a-z]{2,24})(?:-w([0-9a-z]{1,12}))?$/.exec(String(code || ''));
  if (z) {
    if (!city(z[1])) return null;
    const rows = [...z[5]].map(ch => { const i = parseInt(ch, 36); return i > 0 && i <= KEYS.length ? KEYS[i - 1] : ''; });
    if (z[6].length !== rows.length * 2 || z[7].length !== rows.length * 2) return null;
    return { city: z[1], len: clamp(parseInt(z[2], 36), 2, 1295), last: clamp(parseInt(z[3], 36), 0, 14), ew: clamp(parseInt(z[4], 36) / 20, .4, 2), rows,
      pd: rows.map((k, i) => k ? AGRO.decD(z[6].substr(i * 2, 2), today) : null), cnt: rows.map((_, i) => clamp(parseInt(z[7].substr(i * 2, 2), 36) || 1, 1, 1295)), lw: lwOf(z[8], rows.length) };
  }
  const m = /^([a-z0-9_]+)-([0-9a-z])([0-9a-z])-([0-9a-z]{1,12})(?:-([0-9a-z]{2,24}))?(?:-w([0-9a-z]{1,12}))?$/.exec(String(code || ''));
  if (!m || !city(m[1])) return null;
  const len = clamp(parseInt(m[2], 36), 3, 20), last = clamp(parseInt(m[3], 36), 0, 14);
  const rows = [...m[4]].map(ch => { const i = parseInt(ch, 36); return i > 0 && i <= KEYS.length ? KEYS[i - 1] : ''; });
  const pd = m[5] && m[5].length === rows.length * 2 ? rows.map((k, i) => k ? AGRO.decD(m[5].substr(i * 2, 2), today) : null) : null;
  return { city: m[1], len, last, rows, pd, ew: .7, cnt: rows.map(() => 1), lw: lwOf(m[6], rows.length) };
}
/* boʻlak maydoni (m²) va birlik nomi */
export const areaOf = (p, i) => p.len * (p.ew || .7) * ((p.cnt && p.cnt[i]) || 1);
export const unitOf = p => p.cnt && p.cnt.some(c => c > 1) ? 'boʻlak' : 'qator';
/* ekilgan sana: saqlangan yoki mavsum bo'yicha standart */
export const pdOf = (p, today) => p.rows.map((k, i) => k ? (p.pd && p.pd[i] != null ? p.pd[i] : AGRO.defaultPd(k, CROPS[k], today)) : null);

/* ---------- ob-havo (Open-Meteo, kalit kerak emas): o'tgan 92 kun + 16 kun, soatlik ---------- */
export const OM = process.env.OM_API || 'https://api.open-meteo.com';
const wtype = (code, sn) => sn > 0 || [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95 ? 'rain' : code <= 1 ? 'sun' : 'cloud';
const num = v => v === null || v === undefined ? NaN : +v;
/* Oʻzgidromet rasmiy prognozi; sinovda oʻchiq boʻlishi mumkin */
export const UZ = process.env.UZ_API ?? (process.env.OM_API ? '' : 'https://www.meteo.uz');
async function uzgidromet(c) {
  const q = AGRO.uzhCity(c.lat, c.lon); if (!UZ || q.km > AGRO.UZH_KM) return null;
  const j = async u => { const r = await fetch(UZ + u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('meteo.uz ' + r.status); return r.json(); };
  const [f, n] = await Promise.allSettled([j('/index.php/forecast/city?city=' + q.id), j('/api/v2/weather/current.json?city=' + q.id + '&language=ru')]);
  const days = f.status === 'fulfilled' ? AGRO.uzhDays(f.value) : {}, k = n.status === 'fulfilled' ? n.value : null;
  const cur = k && k.air_t !== null && isFinite(+k.air_t) && Date.now() - k.datetime_ms < 4 * 36e5 ? { t: r1(+k.air_t), type: AGRO.uzhSky(k.weather_code, k.cloud_amount).type } : null;
  return Object.keys(days).length ? { days, cur, n: q.n } : null;
}
/* rasmiy prognoz asosiy, Open-Meteo uni toʻldiradi; Open-Meteo ishlamasa, qolgan kunlar rasmiy iqlim meʼyoridan */
export async function forecast(c, todayStr) {
  const st = AGRO.station(c.lat, c.lon), [a, b] = await Promise.allSettled([uzgidromet(c), forecastOM(c, todayStr)]), U = a.status === 'fulfilled' ? a.value : null;
  let fc = b.status === 'fulfilled' ? b.value : null;
  if (!fc) { if (!U) throw b.reason; const t0 = dnOf(Date.parse(todayStr + 'T00:00:00Z'));
    fc = { days: Array.from({ length: 16 }, (_, i) => { const m = AGRO.climDay(t0 + i, st); return { d: new Date((t0 + i) * 864e5), dn: t0 + i, tx: m.tx, tn: m.tn, pr: 0, type: 'sun', wind: 0, clim: true }; }), hist: {}, hours: [], cur: null }; }
  const k = U ? AGRO.uzhApply(fc.days, U.days, f => f.dn) : 0;
  return { ...fc, cur: U && U.cur || fc.cur, st, lat: c.lat, src: k ? 'Oʻzgidromet, ' + U.n : 'Open-Meteo' };
}
async function forecastOM(c, todayStr) {
  const u = OM + '/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_speed_10m_max,et0_fao_evapotranspiration,precipitation_probability_max' +
    '&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m' +
    '&current=temperature_2m,weather_code&timezone=Asia%2FTashkent&past_days=92&forecast_days=16&wind_speed_unit=ms';
  let err;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('open-meteo ' + r.status);
      const j = await r.json(), Dd = j.daily, H = j.hourly || {};
      const rhs = {}, hours = [];
      (H.time || []).forEach((s, i) => {
        const [dp, tp] = String(s).split('T'), dn = dnOf(Date.parse(dp + 'T00:00:00Z')), rh = num(H.relative_humidity_2m && H.relative_humidity_2m[i]);
        if (isFinite(rh)) (rhs[dn] = rhs[dn] || []).push(rh);
        const t = num(H.temperature_2m && H.temperature_2m[i]);
        if (isFinite(t)) hours.push({ dn, hr: parseInt(tp, 10), t, rh, pp: num(H.precipitation_probability && H.precipitation_probability[i]) || 0, pr: num(H.precipitation && H.precipitation[i]) || 0, w: num(H.wind_speed_10m && H.wind_speed_10m[i]) || 0 });
      });
      const all = Dd.time.map((s, i) => {
        const code = +Dd.weather_code[i], sn = +Dd.snowfall_sum[i] || 0, pr = +Dd.precipitation_sum[i] || 0, d = new Date(s + 'T00:00:00Z'), dn = dnOf(d);
        const et = num(Dd.et0_fao_evapotranspiration && Dd.et0_fao_evapotranspiration[i]), pp = num(Dd.precipitation_probability_max && Dd.precipitation_probability_max[i]);
        const a = rhs[dn];
        return { d, dn, tx: r1(num(Dd.temperature_2m_max[i])), tn: r1(num(Dd.temperature_2m_min[i])), pr: r1(pr), type: wtype(code, sn), wind: r1(+Dd.wind_speed_10m_max[i] || 0),
          et0: isFinite(et) ? et : undefined, pp: isFinite(pp) ? pp : undefined, rh: a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : undefined };
      }).filter(f => isFinite(f.tx) && isFinite(f.tn));
      const t0 = todayStr ? dnOf(Date.parse(todayStr + 'T00:00:00Z')) : 0, hist = {}, days = [];
      for (const f of all) { if (f.dn < t0) hist[f.dn] = f; else if (!days.length || f.dn === days[days.length - 1].dn + 1) days.push(f); }
      if (days.length < 2) throw new Error('open-meteo: kunlar yetarli emas');
      const cur = j.current && isFinite(+j.current.temperature_2m) ? { t: r1(+j.current.temperature_2m), type: wtype(+j.current.weather_code, 0) } : null;
      return { days, hist, hours, cur };
    } catch (e) { err = e; await new Promise(r => setTimeout(r, 1500 * (k + 1))); }
  }
  throw err;
}
const wxFns = fc => {
  const map = {}; for (const f of fc.days) map[f.dn] = f;
  const get = dn => map[dn] || fc.hist[dn] || null;
  return { wx: dn => { const f = get(dn); return f ? { tx: f.tx, tn: f.tn } : AGRO.climDay(dn, fc.st); }, wxd: get };
};

/* ---------- sug'orish (FAO ET0 x Kc bosqichga qarab; saytdagi plan() bilan bir xil) ---------- */
const et0h = (f, lat) => AGRO.et0T(f.tx, f.tn, f.dn !== undefined ? f.dn : dnOf(f.d), lat);
export function plan(p, fc) {
  const V = fc.days, PL = {}, { wx, wxd } = wxFns(fc), pd = p.pdFull, t0 = V[0].dn;
  p.rows.forEach((k, i) => {
    if (!k) return; const c = CROPS[k]; let def = null;
    PL[i] = V.map(f => {
      const T = AGRO.timeline(k, pd[i], f.dn, wx), kc = AGRO.kcf(T), frozen = f.tx <= 2;
      if (!kc) { def = null; return { w: 0, frozen, m: null, T }; }
      const e = (f.et0 !== undefined ? f.et0 : et0h(f, fc.lat)) * c.kc * kc * ((f.tx + f.tn) / 2 < c.tmin ? .35 : 1), rain = f.pr * (f.type === 'snow' ? .6 : .85);
      if (def === null) def = f.dn === t0 ? AGRO.deficit0(c, pd[i], t0 - (p.lw && p.lw[i] != null ? p.lw[i] : p.last), t0, wx, wxd, dn => AGRO.kcf(AGRO.timeline(k, pd[i], dn, wx)),
        (x, dn) => x.et0 !== undefined ? x.et0 : et0h({ ...x, dn }, fc.lat)) : 0;
      def = Math.max(0, def + e - rain); let w = 0;
      if (!frozen && f.type !== 'rain' && f.type !== 'snow' && def >= c.thr) { w = def; def = 0; }
      return { w, frozen, m: clamp(Math.round(100 * (1 - def / (2 * c.thr))), 5, 100), T };
    });
  });
  return PL;
}

/* ---------- kunlik ish rejasi (bot xabari) ---------- */
const dayName = (i, f) => i === 0 ? 'bugun' : i === 1 ? 'ertaga' : WD[f.d.getUTCDay()];
function ctxOf(p, fc, day, nowHr) {
  const V = fc.days, f = V[day], PL = plan(p, fc), { wx, wxd } = wxFns(fc), today = V[0].dn;
  const rows = p.rows.map((k, i) => k ? { i, k, pd: p.pdFull[i], len: areaOf(p, i) / AGRO.ROW_W } : null).filter(Boolean);
  const water = rows.filter(o => PL[o.i][day].w > 0).map(o => ({ i: o.i, k: o.k, l: PL[o.i][day].w * areaOf(p, o.i) }));
  const P = AGRO.dayPlan({ rows, unit: unitOf(p), len: p.len, crops: CROPS, today, day, wx, wxd, f, water, hours: fc.hours, nowHr: nowHr || 0 });
  return { V, f, PL, rows, water, P, today, wx, wxd };
}
export function advice(p, fc, day = 0, nowHr = 6) {
  const c = city(p.city), X = ctxOf(p, fc, day, nowHr), { V, f, PL, rows, P } = X, out = [];
  out.push((day === 0 ? '🌅 <b>Xayrli tong!</b> Bugun ' : '📅 <b>Ertaga</b>, ') + fd(f.d) + ', ' + esc(shortName(c)));
  let w = '🌡 ' + deg(f.tn) + '…' + deg(f.tx) + ', ' + (f.lb || tlabel[f.type]) + (f.pr ? ' ' + f.pr + ' mm' : '') + (f.pp !== undefined ? ', yogʻin ehtimoli ' + Math.round(f.pp) + '%' : '') + ', shamol ' + f.wind + ' m/s';
  if (day === 0 && fc.cur) w += '. Hozir ' + deg(fc.cur.t);
  out.push(w + '. <i>Manba: ' + esc(f.uz ? fc.src : f.clim ? 'iqlim meʼyori 1991–2020' : 'Open-Meteo') + '</i>');
  if (!rows.length) { out.push('', 'Tomorqangizda hali ekin yoʻq. Saytda qatorlarga ekin qoʻying.'); return { text: out.join('\n'), water: false }; }
  out.push('', '📋 <b>' + (day === 0 ? 'Bugungi' : 'Ertangi') + ' ishlar</b>');
  for (const t of P.tasks) {
    out.push((t.t ? '<b>' + t.t + '</b> ' : '') + t.ic + ' <b>' + esc(t.title) + '</b>');
    out.push('   ' + esc(t.text.length > 520 ? t.text.slice(0, 517) + '…' : t.text));
  }
  if (!X.water.length) {
    const any = rows.some(o => PL[o.i][day].m !== null);
    let next = -1; for (let j = day + 1; j < V.length && next < 0; j++) if (rows.some(o => PL[o.i][j].w > 0)) next = j;
    if (any) out.push('💧 Sugʻorish kerak emas' + (f.type === 'snow' ? ': qor namlik beradi' : f.tx <= 2 ? ': yer muzlagan' : f.type === 'rain' ? ': yomgʻir yetarli' : ': tuproqda namlik yetarli') + '. ' + (next >= 0 ? 'Keyingisi: <b>' + dayName(next, V[next]) + ', ' + fd(V[next].d) + '</b>.' : ''));
  }
  out.push('', '🌱 <b>Qatorlar</b>');
  for (const { r, I } of P.infos) out.push((r.i + 1) + '-qator, ' + CROPS[r.k].n.toLowerCase() + ': ' + esc(AGRO.statusText(I, CROPS[r.k])) + '.');
  if (day === 0 && V[1]) out.push('', 'Ertaga: ' + deg(V[1].tn) + '…' + deg(V[1].tx) + ', ' + (V[1].lb || tlabel[V[1].type]) + (V[1].pr ? ' ' + V[1].pr + ' mm' : '') + '.');
  return { text: out.join('\n'), water: X.water.length > 0, waterRows: X.water.map(o => o.i) };
}
/* /ogit: o'g'it jadvali */
export function fertText(p, fc) {
  const X = ctxOf(p, fc, 0), out = ['🌿 <b>Oʻgʻit jadvali</b> (qator maydoniga hisoblangan)', ''];
  for (const { r, I } of X.P.infos) {
    const ev = I.F.filter(e => e.dn >= X.today - 2 || (I.T.status === 'reja' && e.pre));
    out.push('<b>' + (r.i + 1) + '-qator, ' + CROPS[r.k].n.toLowerCase() + '</b>');
    if (!ev.length) out.push('   bu mavsumda oʻgʻit qolmadi');
    for (const e of ev.slice(0, 4)) out.push('   ' + (e.dn <= X.today + 1 && e.dn >= X.today - 2 ? '👉 hozir' : AGRO.fd(e.dn)) + ': ' + esc(e.name.toLowerCase() + ': ' + AGRO.fertText(e) + ' (' + e.note + ')'));
  }
  if (!X.P.infos.length) out.push('Tomorqada ekin yoʻq.');
  out.push('', '<i>Oʻgʻitni sugʻorishdan keyin nam tuproqqa, qator yoniga soling va tuproq bilan aralashtiring.</i>');
  return out.join('\n');
}
/* /himoya: kasallik va zararkunandalar */
export function protectText(p, fc, nowHr = 0) {
  const X = ctxOf(p, fc, 0), seen = {};
  for (const { r, I } of X.P.infos) for (const x of I.R) { const s = seen[x.id] || (seen[x.id] = { x, rows: [] }); s.rows.push(r.i + 1); if (x.lv > s.x.lv) s.x = x; }
  const L = Object.values(seen).sort((a, b) => b.x.lv - a.x.lv), out = ['🛡 <b>Kasallik va zararkunandalar</b> (yaqin 8 kunlik ob-havo boʻyicha)', ''];
  if (!L.length) out.push('Hozir ekinlaringiz uchun xavf yoʻq. Baribir har 3–4 kunda barg ostini koʻzdan kechiring.');
  for (const { x, rows } of L) {
    out.push((x.lv > 1 ? '🔴' : '🟡') + ' <b>' + esc(x.n) + '</b>, xavf ' + (x.lv > 1 ? 'yuqori' : 'oʻrta') + ' (' + rows.join(', ') + '-qator)');
    out.push('   Alomati: ' + esc(x.sign) + '.', '   Davolash: ' + esc(x.treat) + '.');
    if (x.prev) out.push('   Oldini olish: ' + esc(x.prev) + '.');
  }
  if (L.some(o => o.x.lv > 1 && o.x.spray)) out.push('', sprayText(p, fc, nowHr).split('\n').slice(-1)[0]);
  out.push('', '<i>Preparatni yorliqdagi meʼyorda, qoʻlqop va niqob bilan seping. Kutish muddati oʻtmaguncha hosil uzmang.</i>');
  return out.join('\n');
}
export function sprayText(p, fc, nowHr) {
  const X = ctxOf(p, fc, 0, nowHr), sw = AGRO.sprayWindow(fc.hours, X.today, nowHr);
  const out = ['🧪 <b>Dorilash uchun qulay vaqt</b>', 'Shart: yomgʻirsiz (keyingi 4 soat ham), shamol 4 m/s dan past, +8…+28°, ertalab yoki kechqurun.', ''];
  if (!sw) out.push('Soatlik prognoz olinmadi.');
  else if (sw.none) out.push('Yaqin 2 kunda qulay vaqt yoʻq: yomgʻir, shamol yoki sovuq. Dorilashni keyinga qoldiring.');
  else out.push('👉 <b>' + (sw.dn === X.today ? 'Bugun' : sw.dn === X.today + 1 ? 'Ertaga' : AGRO.fd(sw.dn)) + ' ' + AGRO.hh(sw.h1) + '–' + AGRO.hh(sw.h2) + '</b> (' + deg(sw.t) + ', shamol ' + r1(sw.w) + ' m/s).');
  return out.join('\n');
}
/* /hosil: hosil prognozi */
export function harvestText(p, fc) {
  const X = ctxOf(p, fc, 0), out = ['🧺 <b>Hosil prognozi</b> (Oʻzbekiston oʻrtacha hosildorligi, FAOSTAT 2020–2024)', ''];
  let lo = 0, hi = 0;
  for (const { r, I } of X.P.infos) {
    out.push('<b>' + (r.i + 1) + '-qator, ' + CROPS[r.k].n.toLowerCase() + '</b>: ' + esc(AGRO.statusText(I, CROPS[r.k])) + '.');
    out.push('   ' + esc(AGRO.harvestText(I, X.today)));
    if (I.T.status !== 'tugadi') { lo += I.Y.lo; hi += I.Y.hi; }
  }
  if (!X.P.infos.length) out.push('Tomorqada ekin yoʻq.');
  if (hi > 0) out.push('', 'Kutilayotgan jami hosil: <b>' + AGRO.kgr(lo, hi) + ' kg</b>.');
  return out.join('\n');
}

export function planText(p) {
  const c = city(p.city), U = unitOf(p), E = p.rows.reduce((s, _, i) => s + ((p.cnt && p.cnt[i]) || 1), 0), A = p.len * (p.ew || .7) * E;
  const out = ['🗺 <b>Tomorqangiz</b>', 'Joy: ' + esc(placeName(c)), 'Egat uzunligi: ' + p.len + ' m, egat eni ' + Math.round((p.ew || .7) * 100) + ' sm, ' + E + ' ta egat',
    'Maydon: ' + (A >= 10000 ? r1(A / 10000) + ' ga' : r1(A / 100) + ' sotix'), ''];
  p.rows.forEach((k, i) => out.push((i + 1) + '-' + U + (U === 'boʻlak' ? ' (' + p.cnt[i] + ' egat)' : '') + ': ' + (k ? CROPS[k].n + ', ekilgan ' + AGRO.fd(p.pdFull[i]) + (p.lw ? ', sugʻorilgan ' + (p.lw[i] > 0 ? p.lw[i] + ' kun oldin' : 'bugun') : '') : 'boʻsh')));
  return out.join('\n');
}
