// Bogʻbon agronomiyasi: oʻsish bosqichi, hosil vaqti va miqdori, oʻgʻit jadvali,
// kasallik va zararkunanda xavfi, dorilash uchun qulay vaqt, kunlik ish rejasi.
// Sayt (window.AGRO) va Telegram bot (require) bir xil faylni ishlatadi.
// Manbalar: iqlim meʼyori - Oʻzgidromet kuzatuvlari, WMO Climatological Normals 1991-2020 (NOAA NCEI arxivi 0253808);
// prognoz - Oʻzgidromet (meteo.uz); suv - FAO Irrigation and Drainage Paper 56 (12, 17, 22-jadvallar, 52-tenglama);
// oʻgʻit, ekish sxemasi va sugʻorish - Qishloq xoʻjaligi vazirligi (agro.uz, gov.uz, yuz.uz); hosildorlik - FAOSTAT, Oʻzbekiston 2020-2024.
// Dori me'yori doim preparat yorligʻi boʻyicha.
(function (root) {
'use strict';
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/* Rasmiy iqlim meʼyorlari, 1991-2020: [stansiya, kenglik, uzunlik, oʻrtacha maks °C, oʻrtacha min °C, yogʻin mm, yogʻinli kunlar] */
const STN = [
  ['Toshkent', 41.33, 69.3, [7.3, 9.7, 16.2, 22.3, 28.1, 33.6, 36, 34.8, 29.6, 22.2, 14.2, 8.7], [-1.2, 0.2, 5.5, 10.1, 14.3, 18.5, 20.1, 18.4, 13.4, 8.3, 3.7, -0.1], [54.9, 72.1, 66.4, 63.3, 41.1, 16.8, 3.4, 2.1, 4.6, 23.7, 51.2, 58.4], [14, 14, 14, 13, 11, 8, 4, 3, 4, 8, 11, 13]],
  ['Andijon', 40.73, 72.32, [4.2, 7.9, 15.8, 23, 28.4, 33.4, 35, 33.4, 28.9, 21.5, 12.8, 5.6], [-3.3, -1.2, 4.8, 10.6, 15.1, 19, 20.6, 18.9, 14, 7.9, 2.3, -1.8], [21.7, 31.9, 32.9, 26.8, 25, 12.8, 4.8, 4.1, 3.4, 17.5, 30.3, 32.6], [8, 10, 10, 9, 10, 8, 5, 3, 3, 6, 7, 9]],
  ['Angren', 41.0, 70.18, [5.8, 7.5, 13.5, 19.8, 25, 30.1, 32.4, 31.4, 26.9, 20.2, 13.1, 7.6], [-2.3, -1, 4.2, 9.2, 13.6, 18, 19.4, 18, 13, 7.6, 2.9, -0.7], [74.8, 95.1, 94.6, 83.5, 51, 23.4, 9.1, 5.3, 9, 36.7, 69.5, 81.4], [13, 14, 14, 13, 11, 8, 4, 3, 4, 8, 10, 13]],
  ['Baxmal', 39.72, 68.02, [4.5, 6.1, 11.5, 17.2, 21.9, 27.1, 29.9, 29.1, 24.6, 18, 11.6, 6.7], [-5.2, -4.1, 1.3, 6.2, 10, 13.7, 16.2, 15.2, 10.3, 5, 0.7, -3.2], [42.5, 55.7, 73.3, 74.4, 63.5, 24.5, 11.2, 7, 7.9, 22.7, 48.1, 47.3], [11, 12, 15, 13, 12, 7, 3, 2, 2, 6, 9, 10]],
  ['Boysun', 38.2, 67.2, [7.3, 8.7, 13.8, 19.5, 25, 30.4, 33.2, 32.3, 27.9, 21.2, 14.2, 9.7], [-1.8, -0.6, 3.9, 8.2, 12, 16, 17.9, 16.4, 12.2, 6.9, 2.9, -0.1], [56.8, 73.6, 91.2, 76.5, 54.4, 13.1, 4.6, 0.6, 2.4, 14.3, 42.4, 49.7], [12, 13, 13, 11, 9, 4, 1, 0, 1, 3, 9, 10]],
  ['Buxoro', 39.72, 64.62, [7, 10, 17.1, 24.4, 30.7, 36, 37.3, 35.6, 30, 22.9, 14.5, 8.2], [-2.2, -0.4, 4.7, 10.5, 15.6, 19.9, 21.6, 19.4, 13.6, 7.4, 2.2, -1.2], [16.5, 24.1, 25.1, 22.3, 11.1, 1.8, 0.4, 0.3, 0.8, 2.7, 14.5, 12.8], [10, 10, 10, 8, 7, 3, 1, 1, 1, 4, 8, 9]],
  ['Chimboy', 42.95, 59.8, [0.6, 3.9, 12.7, 22.1, 29.2, 34.2, 35.7, 34, 27.4, 19.7, 9.4, 2.4], [-8.2, -6.8, -0.2, 7.8, 14.3, 18.9, 20.6, 18.2, 11.5, 4, -2.1, -6.6], [11.2, 11.9, 19.2, 18.8, 21, 7.1, 2.5, 2.4, 3.4, 8.1, 15.2, 10.5], [7, 5, 6, 5, 6, 3, 2, 2, 2, 4, 6, 7]],
  ['Dalvarzin', 40.4, 69.28, [6.6, 9.7, 16.8, 23.3, 29.1, 34.3, 35.4, 33.6, 29.1, 22.6, 14.2, 7.9], [-1.7, 0.2, 5.8, 11, 15.7, 19.6, 20.5, 18.4, 13.3, 8.1, 3.2, -0.4], [32.5, 44.1, 51.5, 50.7, 29.9, 11.1, 3.3, 1.9, 4.2, 17.6, 39.9, 38.9], [10, 11, 12, 11, 10, 5, 3, 2, 3, 6, 8, 10]],
  ['Denov', 38.27, 67.9, [10.3, 12.6, 18.7, 24.9, 30.3, 35.7, 37.3, 35.5, 31.4, 25.3, 17.7, 12.2], [1.6, 3, 7.7, 12.9, 17.9, 22.5, 23.7, 21.6, 17, 11.4, 6.4, 3.1], [44.7, 59.3, 66.2, 51.3, 28.5, 4.7, 0.4, 0.1, 1, 11.1, 34.4, 44.5], [10, 11, 11, 9, 6, 2, 1, 0, 1, 3, 7, 9]],
  ['Jizzax', 40.12, 67.83, [6.7, 9.1, 15.6, 22.2, 28.4, 34, 35.4, 33.8, 28.8, 22.2, 13.9, 8], [-1.5, -0.2, 5.1, 10.3, 14.8, 18.7, 20, 18.2, 13.1, 8, 3.3, -0.5], [41.3, 57.4, 69, 60.5, 39.3, 11, 2.9, 1.8, 4.7, 21.2, 47.5, 46.2], [13, 14, 14, 11, 10, 5, 2, 2, 3, 6, 10, 12]],
  ['Fargʻona', 40.38, 71.75, [4.9, 8, 15.5, 22.6, 28.1, 33.3, 35.2, 33.9, 29.3, 21.5, 13, 6.4], [-2.5, -0.4, 5.4, 10.8, 15.1, 18.8, 20.8, 19.2, 14.3, 8.5, 3, -1.1], [16, 21.6, 25.1, 22.5, 21.4, 13.6, 4.5, 3.8, 4, 13.9, 18.9, 22], [9, 10, 10, 11, 14, 12, 9, 6, 4, 6, 7, 9]],
  ['Jasliq', 43.88, 57.88, [-2.7, 0.2, 9.1, 19.5, 27.6, 33.7, 35.9, 34.1, 26.7, 17.8, 6.7, -0.6], [-9.7, -8.5, -1.6, 6.3, 13.5, 18.6, 20.9, 18.4, 11.2, 3.6, -3, -7.9], [10.4, 9.2, 16.3, 16.2, 14.1, 11.1, 6.2, 3.7, 3.3, 8, 12.1, 10.6], [10, 7, 7, 6, 7, 4, 4, 2, 3, 4, 7, 10]],
  ['Qoraqalpogʻiston', 44.85, 56.33, [-2.8, -0.6, 8.7, 19.2, 27.1, 33.3, 35.5, 34, 26.4, 17.5, 6.3, -0.6], [-9.8, -9.1, -1.8, 6.1, 12.9, 18.2, 20.7, 18.4, 11.2, 3.8, -2.8, -7.7], [15.3, 11.9, 19.2, 21.6, 16.4, 14.3, 8.1, 5.5, 4.5, 11.4, 17.1, 14.6], [13, 11, 9, 7, 8, 6, 5, 3, 3, 5, 9, 13]],
  ['Qarshi', 38.75, 65.72, [9.1, 11.9, 17.9, 24.6, 31.3, 36.7, 38.4, 36.6, 31.4, 24.5, 16.3, 10.5], [-0.6, 1, 5.9, 11.3, 16.4, 20.6, 22.4, 19.9, 14.4, 8.6, 3.8, 0.5], [35.7, 42.1, 46.5, 34.8, 18.8, 1.6, 0.6, 0.2, 1.1, 4.7, 24.4, 27.2], [11, 11, 12, 9, 7, 2, 1, 0, 1, 4, 8, 10]],
  ['Qoʻshrabot', 40.23, 66.55, [5.7, 7.7, 14.2, 20.7, 26.6, 32.5, 35, 34, 29, 21.7, 13.6, 7.9], [-4, -2.2, 2.6, 7.5, 11.6, 15.9, 18.5, 17, 11, 4.9, 0.7, -2.4], [55.6, 69.2, 71.3, 57.6, 34.8, 9.5, 2.9, 2.2, 2.7, 11.9, 40.8, 47], [11, 11, 11, 10, 7, 3, 1, 1, 1, 4, 8, 10]],
  ['Muborak', 39.25, 65.15, [8, 11.1, 17.8, 24.9, 31.2, 36.8, 38.5, 37.2, 31.9, 24.2, 15.6, 9.3], [-1.3, 0.4, 5.6, 11.2, 16.2, 20.5, 22.5, 20.2, 14.4, 7.9, 2.9, -0.6], [28, 33.8, 32.7, 28.8, 13.8, 1.6, 0.3, 0.3, 0.9, 3.8, 17.1, 18.7], [9, 9, 10, 8, 6, 2, 1, 1, 1, 3, 6, 7]],
  ['Namangan', 41.0, 71.58, [4.5, 8.2, 16.1, 23.4, 29, 34.2, 35.6, 33.9, 29.2, 21.9, 12.9, 5.6], [-2.8, -0.4, 5.6, 11.2, 15.7, 19.9, 21.7, 20.2, 15.3, 9.2, 3.2, -1.3], [16.9, 27.6, 27.4, 24, 24.4, 12, 4.3, 3.1, 3.8, 14.4, 23.9, 25.3], [8, 10, 10, 10, 10, 8, 5, 4, 4, 6, 7, 10]],
  ['Navoiy', 40.13, 65.35, [7.3, 10.1, 16.6, 23.5, 29.5, 34.9, 36.5, 35, 29.8, 22.8, 14.7, 8.9], [-0.8, 0.6, 5.4, 10.8, 15.3, 19, 20.8, 18.6, 13.3, 7.8, 3.5, 0.3], [28, 34.7, 33.6, 30.3, 17.5, 2.6, 0.6, 0.6, 1.8, 4.6, 21, 23.3], [11, 10, 10, 8, 7, 3, 1, 1, 1, 4, 7, 9]],
  ['Nukus', 42.48, 59.62, [0.9, 4.2, 13, 22, 29.5, 34.8, 36.4, 34.6, 28, 19.8, 9.6, 2.7], [-7.5, -6, 0.8, 8.6, 14.8, 19.5, 21.4, 19, 12.3, 5.1, -1.4, -6], [9.6, 9.2, 16.3, 16.6, 11.5, 3.4, 2.5, 1.7, 2.8, 7.1, 12.8, 10.6], [11, 9, 9, 8, 8, 5, 3, 2, 3, 5, 8, 10]],
  ['Samarqand', 39.63, 66.95, [7.4, 9.6, 15.3, 21.5, 27.1, 32.5, 34.5, 33.3, 28.7, 22, 14.5, 9.2], [-1.3, -0.1, 4.7, 9.8, 14.2, 18.1, 19.6, 18, 13.5, 7.8, 3.3, -0.1], [41.1, 52.2, 73.2, 62.9, 40, 6.8, 1.6, 1.6, 2.7, 16, 40.3, 39.2], [14, 13, 15, 13, 11, 5, 2, 2, 2, 6, 10, 12]],
  ['Shahrisabz', 39.25, 67.07, [9, 11.4, 16.9, 22.9, 28.8, 34.8, 36.9, 35.5, 30.6, 23.6, 16.1, 10.9], [-0.2, 1.1, 6.1, 11, 15.5, 19.7, 21.7, 19.6, 14.5, 9, 4.5, 1.1], [71.8, 86, 98.2, 80.8, 45, 7.2, 1.1, 1.2, 2.7, 18.4, 60.2, 62.2], [14, 13, 15, 12, 9, 4, 1, 1, 2, 6, 10, 12]],
  ['Sirdaryo', 40.82, 68.68, [5.6, 8.8, 16.3, 23.2, 29.6, 35.1, 36.6, 35.1, 29.9, 22.7, 13.6, 6.6], [-2.8, -1.2, 4.3, 9.5, 14.2, 17.8, 18.9, 16.7, 11.2, 6.3, 1.7, -1.9], [39.7, 52.7, 53.1, 46.7, 28.9, 7.7, 2.2, 1.6, 4.3, 16.6, 37.3, 45.8], [12, 11, 12, 11, 8, 4, 2, 1, 2, 6, 9, 11]],
  ['Tomdi', 41.73, 64.62, [3.2, 6.2, 15, 23.1, 30.3, 36, 37.8, 36.1, 29.6, 21.2, 11.2, 4.3], [-4.4, -3.1, 3.4, 10.4, 16.9, 22.1, 24.1, 22, 15.5, 8.2, 1.3, -3.6], [10.6, 15.8, 17.5, 14.9, 12.9, 4.5, 1.7, 2.3, 0.4, 4.1, 12.4, 12.1], [8, 7, 6, 6, 5, 2, 1, 1, 0, 2, 5, 6]],
  ['Termiz', 37.28, 67.32, [10.8, 13.5, 19.8, 26.9, 33.2, 38.3, 40, 38, 33, 26, 17.9, 12.1], [-0.1, 1.8, 6.9, 12.3, 16.8, 20.1, 21.5, 19.3, 14.3, 9.2, 4.7, 0.8], [22.9, 29.6, 31.5, 24.3, 9.5, 1.3, 0.2, 0, 0.5, 3, 20, 17.8], [10, 11, 11, 9, 6, 2, 0, 0, 1, 3, 8, 9]],
  ['Urganch', 41.57, 60.63, [2.7, 5.7, 14, 22.4, 29.4, 34.6, 35.9, 34, 27.8, 20.3, 10.6, 4.2], [-5.7, -4.2, 2.2, 9, 14.8, 19.2, 20.7, 18, 11.8, 5.3, -0.3, -4.4], [13.3, 15.9, 22, 18.8, 12.5, 5.1, 1, 1.8, 1.8, 5.9, 12.3, 12.5], [12, 9, 8, 8, 8, 5, 3, 2, 3, 5, 7, 10]],
  ['Yangiyer', 40.28, 68.83, [6.1, 8.8, 16, 23, 29.3, 35, 36.4, 34.7, 29.6, 22.4, 13.8, 7.5], [-0.5, 0.8, 6.2, 11.3, 15.7, 19.9, 21.5, 19.3, 14.1, 8.8, 3.8, 0.6], [34.2, 46.2, 59.2, 60.4, 36.8, 10.2, 3.7, 2.1, 4.4, 18.1, 38.8, 37.1], [9, 10, 11, 10, 8, 4, 2, 1, 2, 5, 8, 10]]
];
const dist = (a, b, c, d) => Math.hypot((a - c) * 111.2, (b - d) * 111.2 * Math.cos((a + c) * Math.PI / 360));
const near = (arr, lat, lon, la, lo) => { let b = 0, bd = 1e9; arr.forEach((s, i) => { const d = dist(lat, lon, s[la], s[lo]); if (d < bd) { bd = d; b = i; } }); return { i: b, km: Math.round(bd) }; };
/* joyga eng yaqin rasmiy iqlim stansiyasi (tartib raqami) */
const station = (lat, lon) => near(STN, lat, lon, 1, 2).i;
const ROW_W = .7;                       // qator kengligi, m (sugʻorish hisobidagi bilan bir xil)

/* ---------- sana: kun raqami (1970-01-01 dan beri, UTC) ---------- */
const dnOf = (y, m, d) => Math.floor(Date.UTC(y, m, d) / 864e5);
const dDate = dn => new Date(dn * 864e5);
const fd = dn => { const d = dDate(dn); return d.getUTCDate() + '-' + MON[d.getUTCMonth()]; };
const fdr = (a, b) => { const A = dDate(a), B = dDate(b); return A.getUTCMonth() === B.getUTCMonth() ? A.getUTCDate() + '–' + fd(b) : fd(a) + ' – ' + fd(b); };
const clim = (arr, dn) => { const d = dDate(dn), m = d.getUTCMonth(), f = (d.getUTCDate() - 15) / 30, m2 = (m + (f < 0 ? 11 : 1)) % 12; return arr[m] + (arr[m2] - arr[m]) * Math.abs(f); };
const climDay = (dn, st) => { const a = STN[st] || STN[0], m = dDate(dn).getUTCMonth(); return { tx: r1(clim(a[3], dn)), tn: r1(clim(a[4], dn)), pr: a[5][m] / 30.4, clim: true }; };

/* ---------- Oʻzgidromet rasmiy prognozi (www.meteo.uz ochiq maʼlumoti): viloyat markazlari ---------- */
const UZH = [['tashkent', 'Toshkent', 41.26, 69.22], ['nurafshon', 'Nurafshon', 41.03, 69.41], ['andijan', 'Andijon', 40.78, 72.34], ['namangan', 'Namangan', 41, 71.67], ['fergana', 'Fargʻona', 40.38, 71.78],
  ['gulistan', 'Guliston', 40.49, 68.78], ['jizzakh', 'Jizzax', 40.12, 67.84], ['samarkand', 'Samarqand', 39.65, 66.96], ['navoiy', 'Navoiy', 40.08, 65.38], ['bukhara', 'Buxoro', 39.77, 64.43],
  ['qarshi', 'Qarshi', 38.86, 65.79], ['termez', 'Termiz', 37.22, 67.28], ['urgench', 'Urganch', 41.55, 60.63], ['nukus', 'Nukus', 42.45, 59.61]];
const UZH_KM = 100;                     // bundan uzoq tumanga viloyat markazi prognozi qoʻllanmaydi
const uzhCity = (lat, lon) => { const n = near(UZH, lat, lon, 2, 3), c = UZH[n.i]; return { id: c[0], n: c[1], km: n.km }; };
const CLD = { clear: 'ochiq havo', partly_cloudy: 'oz bulutli', mostly_cloudy: 'bulutli', cloudy: 'bulutli', overcast: 'bulutli' };
function uzhSky(prec, cloud) {
  const p = String(prec || 'none'), sn = /snow|sleet/.test(p), rn = /rain|shower|drizzle|thunder|hail/.test(p);
  if (sn || rn) return { type: sn ? 'snow' : 'rain', cloud: .95, lb: (/light/.test(p) ? 'yengil ' : /heavy/.test(p) ? 'kuchli ' : '') + (sn ? 'qor' : 'yomgʻir') };
  if (/fog|mist|haze/.test(p)) return { type: 'cloud', cloud: .7, lb: 'tuman' };
  return { type: cloud === 'clear' ? 'sun' : 'cloud', cloud: cloud === 'clear' ? .1 : cloud === 'partly_cloudy' ? .4 : .85, lb: CLD[cloud] || 'bulutli' };
}
/* forecast/city javobi -> { dn: {tx, tn, type, cloud, lb, wind} }; kunduzgi va tungi qismi ham bor kunlargina */
function uzhDays(rows) {
  const D = {}, out = {};
  for (const r of Array.isArray(rows) ? rows : []) { const dn = Math.floor(Date.parse(r.date + 'T00:00:00Z') / 864e5); if (isFinite(dn)) (D[dn] = D[dn] || {})[r.day_part] = r; }
  for (const dn in D) { const d = D[dn].day, n = D[dn].night; if (!d || !n || !isFinite(d.air_t_max) || !isFinite(n.air_t_min) || d.air_t_max === null || n.air_t_min === null) continue;
    const a = uzhSky(d.precipitation, d.cloud_amount), b = uzhSky(n.precipitation, n.cloud_amount), wet = x => x.type === 'rain' || x.type === 'snow';
    out[dn] = Object.assign({ tx: +d.air_t_max, tn: Math.min(+n.air_t_min, +d.air_t_max), wind: Math.max(+d.wind_speed_max || 0, +n.wind_speed_max || 0) }, wet(a) || !wet(b) ? a : b); }
  return out;
}
/* rasmiy kunlar qoʻshimcha model kunlari ustiga yoziladi; yogʻin yoʻq deyilgan kunda mm ham 0 */
function uzhApply(days, U, dnOfDay) {
  let k = 0;
  for (const f of days) { const u = U[dnOfDay(f)]; if (!u) continue; const wet = u.type === 'rain' || u.type === 'snow'; Object.assign(f, u, { uz: 1, pr: wet ? f.clim ? 0 : f.pr || 0 : 0 }); if (!wet) delete f.pp; delete f.clim; k++; }
  return k;
}
/* quyosh chiqishi va botishi (NOAA formulasi), Toshkent vaqti (UTC+5), soat */
function sunTimes(dn, lat, lon) {
  const y = dDate(dn).getUTCFullYear(), g = 2 * Math.PI / 365 * (dn - dnOf(y, 0, 1)), rad = Math.PI / 180;
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const de = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(de)) - Math.tan(lat * rad) * Math.tan(de)) / rad;
  return [(720 - 4 * (lon + ha) - eq) / 60 + 5, (720 - 4 * (lon - ha) - eq) / 60 + 5];
}
const r0 = v => Math.round(v), r1 = v => Math.round(v * 10) / 10;
const kg = v => v < 10 ? r1(v).toString().replace('.', ',') : String(r0(v));
const kgr = (a, b) => kg(a) === kg(b) ? kg(a) : kg(a) + '–' + kg(b);
const g = v => v >= 1000 ? r1(v / 1000).toString().replace('.', ',') + ' kg' : r0(v / 5) * 5 + ' g';

/* ---------- ekinlar ----------
 base: oʻsish uchun quyi harorat (°C), G: birinchi hosilgacha yigʻiladigan issiqlik (gradus-kun, ekilgan/koʻchat oʻtqazilgan kundan),
 dur: hosil yigʻish davri (kun), multi: koʻp marta teriladi, y: hosil kg/m² (past–yuqori), kill: shu haroratda (min) nobud boʻladi,
 st: bosqichlar [ulush, nomi], fert: oʻgʻit [ulush, nomi, izoh, [[oʻgʻit, g/m²]]] (ulush<0: ekishdan oldin), dis/pest: xavflar. */
const A = {
  pomidor: { base: 10, G: 900, dur: 65, multi: 1, y: [4, 7], kill: 0, seedl: 1,
    st: [[0, 'Ildiz olmoqda'], [.12, 'Oʻsish'], [.4, 'Gullash'], [.6, 'Meva tugish'], [1, 'Hosil']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin yerga aralashtiring', [['chirigan goʻng', 4000], ['superfosfat', 30]]],
      [.13, '1-oziqlantirish', 'koʻchat ildiz olgach; yoki mol goʻngi eritmasi 1:10, tupiga 1 litr', [['ammiakli selitra', 10], ['superfosfat', 15], ['kaliy sulfat', 10]]],
      [.42, '2-oziqlantirish', 'gullashda; azotni koʻpaytirmang, barg oʻsib ketadi', [['superfosfat', 20], ['kaliy sulfat', 15]]],
      [.72, '3-oziqlantirish', 'meva toʻlishida; kul ham boʻladi (100 g/m²)', [['kaliy sulfat', 20], ['superfosfat', 15]]]],
    dis: ['fito', 'alter', 'fuz'], pest: ['kolorado', 'kosak', 'shira', 'oqqanot', 'kana', 'tunlam'] },
  kartoshka: { base: 7, G: 1150, dur: 14, multi: 0, y: [2, 3.5], kill: -1,
    st: [[0, 'Unib chiqish'], [.15, 'Shoxlash'], [.38, 'Gullash, tuganak bogʻlash'], [.6, 'Tuganak toʻlishi'], [1, 'Kovlashga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishda egatga', [['chirigan goʻng', 4000], ['superfosfat', 25], ['kaliy sulfat', 15]]],
      [.16, '1-oziqlantirish', '1-chopiq bilan birga', [['ammiakli selitra', 10]]],
      [.34, '2-oziqlantirish', 'shonalashda; 100 g/m² kul ham boʻladi', [['kaliy sulfat', 15], ['superfosfat', 10]]],
      [.55, '3-oziqlantirish', 'gullagandan keyin, tuganak toʻlishi uchun', [['superfosfat', 20]]]],
    dis: ['fito', 'alter'], pest: ['kolorado', 'shira', 'simqurt'] },
  bodring: { base: 12, G: 480, dur: 50, multi: 1, y: [4, 7], kill: 1,
    st: [[0, 'Unib chiqish'], [.2, 'Palak yozish'], [.55, 'Gullash'], [1, 'Hosil']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 5000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', '3–4 chin barg chiqqanda', [['ammiakli selitra', 10], ['superfosfat', 15]]],
      [.55, '2-oziqlantirish', 'gullash boshida', [['kaliy sulfat', 15], ['superfosfat', 15]]],
      [1.1, '3-oziqlantirish', 'hosil davrida, 2 haftada bir', [['karbamid (mochevina)', 8], ['kaliy sulfat', 10]]],
      [1.5, '4-oziqlantirish', 'hosil davrida', [['karbamid (mochevina)', 8], ['kaliy sulfat', 10]]]],
    dis: ['unsh', 'pero', 'antr', 'fuz'], pest: ['shira', 'kana', 'oqqanot', 'trips'] },
  qalampir: { base: 10, G: 1000, dur: 70, multi: 1, y: [2.5, 4], kill: 0, seedl: 1,
    st: [[0, 'Ildiz olmoqda'], [.12, 'Oʻsish'], [.4, 'Gullash'], [.6, 'Meva tugish'], [1, 'Hosil']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 4000], ['superfosfat', 30]]],
      [.14, '1-oziqlantirish', 'koʻchat ildiz olgach', [['ammiakli selitra', 10], ['superfosfat', 15], ['kaliy sulfat', 10]]],
      [.42, '2-oziqlantirish', 'gullashda', [['superfosfat', 20], ['kaliy sulfat', 15]]],
      [.75, '3-oziqlantirish', 'meva toʻlishida', [['kaliy sulfat', 20]]]],
    dis: ['alter', 'fuz'], pest: ['shira', 'kosak', 'kana', 'kolorado', 'tunlam'] },
  piyoz: { base: 5, G: 1350, dur: 14, multi: 0, y: [2.5, 4], kill: -12,
    st: [[0, 'Unib chiqish'], [.2, 'Barg oʻsishi'], [.55, 'Bosh bogʻlash'], [.85, 'Bosh toʻlishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin; yangi goʻng solmang', [['chirigan goʻng', 3000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', 'barg 10–12 sm boʻlganda', [['ammiakli selitra', 10]]],
      [.5, '2-oziqlantirish', 'bosh bogʻlashda; bundan keyin azot bermang', [['superfosfat', 20], ['kaliy sulfat', 15]]]],
    dis: ['pero', 'zang'], pest: ['piyozp', 'trips'] },
  sarimsoq: { base: 0, G: 2600, dur: 10, multi: 0, y: [.8, 1.5], kill: -20,
    st: [[0, 'Ildiz otish'], [.3, 'Qishki tinim'], [.55, 'Bahorgi oʻsish'], [.85, 'Bosh toʻlishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 3000], ['superfosfat', 25], ['kaliy sulfat', 15]]],
      [.45, '1-oziqlantirish', 'bahorda oʻsish boshlanganda', [['ammiakli selitra', 10]]],
      [.7, '2-oziqlantirish', 'bosh bogʻlashda', [['superfosfat', 20], ['kaliy sulfat', 15]]]],
    dis: ['zang'], pest: ['piyozp'] },
  sabzi: { base: 4, G: 1250, dur: 30, multi: 0, y: [3, 5], kill: -6,
    st: [[0, 'Unib chiqish'], [.2, 'Barg oʻsishi'], [.5, 'Ildizmeva oʻsishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'faqat chirigan goʻng: yangisi sabzini shoxlatadi', [['chirigan goʻng', 3000], ['superfosfat', 20]]],
      [.2, '1-oziqlantirish', 'yagana qilingandan keyin', [['ammiakli selitra', 8], ['superfosfat', 15]]],
      [.5, '2-oziqlantirish', 'ildizmeva oʻsishida; 100 g/m² kul ham boʻladi', [['kaliy sulfat', 15]]]],
    dis: ['alter', 'unsh'], pest: ['sabzip', 'shira', 'simqurt'] },
  karam: { base: 5, G: 1100, dur: 21, multi: 0, y: [4, 7], kill: -6, seedl: 1,
    st: [[0, 'Ildiz olmoqda'], [.15, 'Barg rozetkasi'], [.55, 'Bosh oʻrash'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 4000], ['superfosfat', 30]]],
      [.12, '1-oziqlantirish', 'koʻchat ildiz olgach', [['ammiakli selitra', 15]]],
      [.35, '2-oziqlantirish', 'barg yozilganda', [['ammiakli selitra', 15], ['superfosfat', 15], ['kaliy sulfat', 10]]],
      [.6, '3-oziqlantirish', 'bosh oʻrash boshida', [['kaliy sulfat', 20], ['superfosfat', 20]]]],
    dis: ['karamb', 'qoraoyoq'], pest: ['karamk', 'shira', 'tunlam'] },
  lavlagi: { base: 5, G: 950, dur: 30, multi: 0, y: [3, 5], kill: -3,
    st: [[0, 'Unib chiqish'], [.2, 'Barg oʻsishi'], [.5, 'Ildizmeva oʻsishi'], [1, 'Yigʻishga tayyor']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 3000], ['superfosfat', 20]]],
      [.2, '1-oziqlantirish', 'yagana qilingandan keyin', [['ammiakli selitra', 10]]],
      [.5, '2-oziqlantirish', 'ildizmeva oʻsishida; bargiga bor kislotasi 2 g/10 L', [['kaliy sulfat', 15], ['superfosfat', 15]]]],
    dis: ['tserk'], pest: ['shira', 'simqurt'] },
  makka: { base: 10, G: 950, dur: 14, multi: 0, y: [.8, 1.4], kill: 0,
    st: [[0, 'Unib chiqish'], [.15, 'Barg oʻsishi'], [.5, 'Roʻvak chiqarish'], [.65, 'Soʻta toʻlishi'], [1, 'Sut pishiqligi']],
    fert: [[-1, 'Asosiy oʻgʻit', 'ekishdan oldin', [['chirigan goʻng', 3000], ['superfosfat', 25]]],
      [.15, '1-oziqlantirish', '4–5 barg chiqqanda', [['ammiakli selitra', 15]]],
      [.45, '2-oziqlantirish', 'roʻvak chiqarishdan oldin', [['ammiakli selitra', 10], ['kaliy sulfat', 10]]]],
    dis: [], pest: ['kosak', 'shira', 'kana', 'tunlam'] },
  tarvuz: { base: 12, G: 1100, dur: 30, multi: 1, y: [3, 6], kill: 1,
    st: [[0, 'Unib chiqish'], [.2, 'Palak yozish'], [.45, 'Gullash'], [.6, 'Meva oʻsishi'], [1, 'Pishish']],
    fert: [[-1, 'Asosiy oʻgʻit', 'uyalarga', [['chirigan goʻng', 3000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', '3–4 chin barg chiqqanda', [['ammiakli selitra', 10], ['superfosfat', 15]]],
      [.45, '2-oziqlantirish', 'gullashda; bundan keyin azot bermang, meva suvli boʻladi', [['superfosfat', 15], ['kaliy sulfat', 15]]]],
    dis: ['unsh', 'antr', 'fuz'], pest: ['shira', 'kana'] },
  qovoq: { base: 10, G: 1300, dur: 25, multi: 1, y: [3, 6], kill: 0,
    st: [[0, 'Unib chiqish'], [.2, 'Palak yozish'], [.45, 'Gullash'], [.6, 'Meva oʻsishi'], [1, 'Pishish']],
    fert: [[-1, 'Asosiy oʻgʻit', 'uyalarga', [['chirigan goʻng', 4000], ['superfosfat', 25]]],
      [.2, '1-oziqlantirish', 'palak yozishda', [['ammiakli selitra', 10], ['superfosfat', 15]]],
      [.45, '2-oziqlantirish', 'gullashda', [['superfosfat', 15], ['kaliy sulfat', 15]]]],
    dis: ['unsh', 'antr'], pest: ['shira', 'kana'] }
};

/* ---------- rasmiy meʼyorlar ----------
 npk: azot, fosfor, kaliy (sof holda, kg/ga; oraliqning oʻrtasi), txt: rasmiy oraliq, gong: t/ga, suv: sugʻorish soni, m3: bir marta sugʻorish, m³/ga,
 fao: FAOSTAT, Oʻzbekiston oʻrtacha hosildorligi, 2020-2024 eng past va eng yuqori yil (kg/m²), src: manba */
const AGROUZ = 'https://www.agro.uz/18554-2';
const RASMIY = {
  pomidor: { npk: [190, 145, 100], txt: 'azot 180–200, fosfor 140–150, kaliy 100', gong: [30, 40], m3: '500–600', oraliq: 'har 6–10 kunda', sx: '70 x 25–30 sm', fao: [3.34, 3.64], src: AGROUZ },
  kartoshka: { npk: [200, 150, 100], txt: 'azot 200, fosfor 150, kaliy 100', gong: [20, 25], suv: '6–8', m3: '450–500', sx: '70 x 30 sm', fao: [2.98, 3.39], src: AGROUZ },
  bodring: { npk: [175, 150, 75], txt: 'azot 150–200, fosfor 150, kaliy 75', gong: [30, 40], suv: '6–8', m3: '400–500', sx: '(70+140) x 40 sm', fao: [3.06, 3.48], src: AGROUZ },
  qalampir: { npk: [160, 120, 80], txt: 'azot 160, fosfor 120, kaliy 80', gong: [25, 30], suv: '14–15', m3: '500–600', sx: '70 x 30 sm', fao: [8.13, 8.36], src: AGROUZ },
  piyoz: { npk: [200, 150, 75], txt: 'azot 200, fosfor 150, kaliy 75', suv: '6–8', m3: '400–600', sx: '(50+20) x 10 sm', fao: [2.89, 3.6], src: AGROUZ },
  sarimsoq: { fao: [2.44, 3.33] },
  sabzi: { npk: [220, 150, 50], txt: 'azot 220, fosfor 150, kaliy 50', suv: '5–7', m3: '550–600', sx: '(50+20) x 8 sm', fao: [6.7, 8.44], src: AGROUZ },
  karam: { npk: [200, 150, 75], txt: 'azot 200, fosfor 150, kaliy 75', gong: [25, 30], suv: '8–15', m3: '450–500', sx: '70 x 25–40 sm', fao: [4.19, 5.86], src: AGROUZ },
  lavlagi: { npk: [200, 150, 120], txt: 'azot 200, fosfor 150, kaliy 120', suv: '6–8', m3: '500–600', sx: '(50+20) x 8 sm', src: AGROUZ },
  makka: { npk: [165, 195, 45], txt: 'azot 150–180, fosfor 170–220, kaliy 40–50', gong: [10, 35], suv: '4–6', sx: 'qator orasi 60–90 sm', fao: [.91, 1.27], src: 'https://www.agro.uz/makkajo-xori' },
  tarvuz: { npk: [150, 95, 55], txt: 'azot 100–200, fosfor 90–100, kaliy 50–60', suv: '6–8', fao: [3.43, 4.14], src: 'https://www.agro.uz/tarvuz' },
  qovoq: { suv: '3–7', src: 'https://www.agro.uz/qovoq-yetishtirishda-yangicha-usuldan-foydalanilmoqda/' }
};
/* Oʻgʻit jadvali rasmiy meʼyordan: fosforning 75% va kaliyning hammasi ekishdan oldin, qolgan fosfor birinchi oziqlantirishda,
 azot oʻsuv davrida ikkiga boʻlib (yuz.uz, Fermerlar kengashi tavsiyasi). Sof modda: selitra 34% N, oddiy superfosfat 19% P2O5, kaliy sulfat 50% K2O. */
for (const k in RASMIY) {
  const o = RASMIY[k], a = A[k]; if (o.fao) a.y = o.fao; if (!o.npk) continue;
  const [n, p, q] = o.npk.map(v => v / 10), f = a.fert.filter(e => e[0] >= 0 && e[0] < 1), base = [];
  if (o.gong) base.push(['chirigan goʻng', (o.gong[0] + o.gong[1]) * 50]); else { const g0 = a.fert[0][3].find(x => /goʻng/.test(x[0])); if (g0) base.push(g0); }
  base.push(['superfosfat', p * .75 / .19], ['kaliy sulfat', q / .5]);
  a.fert = [[-1, 'Asosiy oʻgʻit', a.fert[0][2], base], [f[0][0], '1-oziqlantirish', f[0][2].split(';')[0], [['ammiakli selitra', n / 2 / .34], ['superfosfat', p * .25 / .19]]],
    [f[1][0], '2-oziqlantirish', f[1][2].split(';')[0], [['ammiakli selitra', n / 2 / .34]]]];
}

/* ---------- kasalliklar ----------
 w: xavfli kun sharti (kunlik ob-havo: tm oʻrtacha harorat, rh namlik %, wet yogʻinli yoki juda nam kun),
 hi/mid: yaqin 8 kunda (4 kun oldin, 4 kun keyin) shunday kunlar soni. */
const DIS = {
  fito: { n: 'Fitoftoroz', w: f => f.wet && f.tm >= 10 && f.tm <= 25, hi: 3, mid: 2,
    sign: 'bargda qoʻngʻir-kulrang dogʻ, ostida oq gʻubor; mevada qattiq qoʻngʻir dogʻ',
    treat: 'kasal barglarni yulib, yoqib yuboring; 1% Bordo suyuqligi (10 L suvga 100 g mis kuporosi + 100 g ohak) yoki mis xloroksid (10 L ga 40 g) seping, 7–10 kunda takrorlang',
    prev: 'ildiz ostidan sugʻoring, bargni hoʻllamang; pastki barglarni olib tashlang; kartoshka yonida ekmang' },
  alter: { n: 'Alternarioz (quruq dogʻlanish)', w: f => f.tm >= 22 && f.tm <= 30 && (f.wet || f.rh >= 70), hi: 4, mid: 3,
    sign: 'pastki barglarda halqa-halqa qoʻngʻir dogʻ',
    treat: 'kasal barglarni olib tashlang; mis saqlovchi preparat yoki mankotseb asosidagi fungitsid yorliq boʻyicha',
    prev: 'almashlab ekish; oʻsimlik qoldiqlarini yigʻishtiring' },
  unsh: { n: 'Un-shudring', w: f => f.tm >= 18 && f.tm <= 30 && f.rh >= 45 && f.rh <= 80 && !f.wet, hi: 6, mid: 4,
    sign: 'barg ustida oq unsimon gʻubor, barg sargʻayib quriydi',
    treat: 'kolloid oltingugurt (10 L ga 30–40 g; havo +30° dan issiq boʻlsa sepmang) yoki 4 L suvga 1 osh qoshiq soda + 1 choy qoshiq suyuq sovun',
    prev: 'qalin ekmang; kechqurun bargni hoʻllamang' },
  pero: { n: 'Soxta un-shudring (peronosporoz)', w: f => f.wet && f.tm >= 12 && f.tm <= 22, hi: 2, mid: 1,
    sign: 'barg ustida sargʻish burchakli dogʻ, ostida kulrang-binafsha gʻubor',
    treat: 'mis xloroksid (10 L ga 40 g) yoki 1% Bordo suyuqligi; sugʻorishni kamaytiring',
    prev: 'ertalab sugʻoring; qator orasini shamollatib turing' },
  antr: { n: 'Antraknoz', w: f => f.wet && f.tm >= 20 && f.tm <= 28, hi: 2, mid: 1,
    sign: 'barg va mevada botiq qoʻngʻir dogʻ, nam havoda pushti yostiqchalar',
    treat: '1% Bordo suyuqligi yoki mis xloroksid; kasal mevani terib yo‘q qiling',
    prev: 'urugʻni ekishdan oldin dorilang; almashlab ekish' },
  fuz: { n: 'Fuzarioz soʻlish', w: f => f.tm >= 26, hi: 99, mid: 5,
    sign: 'issiqda tup birdan soʻliydi, poya kesigida qoʻngʻir tomirlar',
    treat: 'davosi yoʻq: kasal tupni ildizi bilan sugʻurib, yoqib yuboring; teshikka kul seping',
    prev: 'bir joyga 3–4 yil ekmang; sugʻorishni bir tekis qiling' },
  zang: { n: 'Zang', w: f => (f.wet || f.rh >= 80) && f.tm >= 10 && f.tm <= 22, hi: 3, mid: 2,
    sign: 'bargda sariq-toʻq sariq qavariq dogʻlar',
    treat: 'kasal barglarni olib tashlang; mis xloroksid yorliq boʻyicha',
    prev: 'almashlab ekish; ortiqcha azot bermang' },
  tserk: { n: 'Tserkosporoz', w: f => f.wet && f.tm >= 22 && f.tm <= 32, hi: 2, mid: 1,
    sign: 'bargda qizgʻish hoshiyali mayda kulrang dogʻlar',
    treat: 'mis saqlovchi preparat yorliq boʻyicha',
    prev: 'almashlab ekish; barg qoldiqlarini yoʻqotish' },
  karamb: { n: 'Bakterioz (shilliq chirish)', w: f => f.wet && f.tm >= 22, hi: 3, mid: 2,
    sign: 'bosh ichida shilimshiq, yoqimsiz hidli chirish',
    treat: 'kasal boshlarni olib tashlang; sugʻorishni kamaytiring',
    prev: 'karamni bir joyga 4 yil ekmang' },
  qoraoyoq: { n: 'Qora oyoq', w: f => (f.wet || f.rh >= 85) && f.tm <= 16, hi: 3, mid: 2, young: .15,
    sign: 'yosh koʻchat poyasi ildiz boʻgʻzidan qorayib ingichkalashadi va yiqiladi',
    treat: 'sugʻorishni kamaytiring, tuproqni yumshatib kul seping; kaliy permanganatning och pushti eritmasi bilan sugʻoring',
    prev: 'koʻchatni qalin ekmang, ortiqcha sugʻormang' }
};
/* ---------- zararkunandalar ---------- */
const PEST = {
  kolorado: { n: 'Kolorado qoʻngʻizi', w: f => f.tm >= 15, hiT: 22, mon: [3, 7],
    sign: 'yoʻl-yoʻl qoʻngʻiz, qizgʻish lichinkalar, barg ostida sariq tuxum toʻdalari',
    treat: '2–3 kunda bir qoʻngʻiz, lichinka va tuxumni terib yoʻq qiling; koʻp boʻlsa Bacillus thuringiensis asosidagi biopreparat yoki ruxsat etilgan insektitsid yorliq boʻyicha' },
  kosak: { n: 'Koʻsak qurti (tunlam)', w: f => f.tm >= 22, hiT: 27, mon: [5, 8],
    sign: 'meva va soʻtada teshik, ichida yashil-qoʻngʻir qurt',
    treat: 'feromon tuzoq qoʻying; teshilgan mevani terib yoʻq qiling; trixogramma (biolaboratoriyadan) yoki Bt biopreparati; koʻp boʻlsa insektitsid yorliq boʻyicha' },
  shira: { n: 'Shira (bit)', w: f => f.tm >= 16 && f.tm <= 28 && !f.wet, hiT: 23, mon: [3, 9],
    sign: 'barg ostida mayda yashil-qora hasharotlar, barg buraladi, yopishqoq',
    treat: 'kuchli suv bilan yuving; 10 L suvga 200 g xoʻjalik sovuni eritib seping, 3 kunda takrorlang; koʻp boʻlsa insektitsid yorliq boʻyicha' },
  oqqanot: { n: 'Oqqanot', w: f => f.tm >= 22, hiT: 29, mon: [5, 9],
    sign: 'tupni silkitganda mayda oq kapalaklar uchadi',
    treat: 'sariq yelimli tuzoq iling; barg ostiga sovunli suv seping' },
  kana: { n: 'Oʻrgimchakkana', w: f => f.tx >= 30 && !f.wet && f.rh < 55, hiT: 35, mon: [5, 8], need: 3,
    sign: 'barg ostida ingichka toʻr, bargda mayda oqish nuqtalar',
    treat: 'kechqurun barg ostiga suv purkang (kana namlikni yoqtirmaydi); kolloid oltingugurt (havo +30° dan past paytda) yoki akaritsid yorliq boʻyicha' },
  trips: { n: 'Trips', w: f => f.tx >= 28 && !f.wet, hiT: 34, mon: [5, 8], need: 3,
    sign: 'bargda kumushsimon chiziqlar, uchlari quriydi',
    treat: 'koʻk yelimli tuzoq; sovunli suv; koʻp boʻlsa insektitsid yorliq boʻyicha' },
  piyozp: { n: 'Piyoz pashshasi', w: f => f.tm >= 12 && f.tm <= 22, hiT: 16, mon: [3, 6],
    sign: 'barg sargʻayib soʻliydi, piyoz boshida oq qurtlar',
    treat: 'qatorlar orasiga kul va tamaki changi (1:1) seping, 7 kunda takrorlang',
    prev: 'piyozni sabzi bilan qatorma-qator eking: hidi pashshani qochiradi' },
  sabzip: { n: 'Sabzi pashshasi', w: f => f.tm >= 14 && f.tm <= 22, hiT: 18, mon: [4, 8],
    sign: 'barg qizgʻish tus oladi, ildizmevada yoʻllar',
    treat: 'qatorlarga kul va tamaki changi seping; yaganani kechqurun qiling',
    prev: 'sabzini piyoz bilan qatorma-qator eking' },
  karamk: { n: 'Karam kapalagi va kuyasi', w: f => f.tm >= 15 && f.tm <= 28, hiT: 20, mon: [3, 9],
    sign: 'bargda teshiklar, barg ostida yashil qurtlar va sariq tuxumlar',
    treat: 'tuxum va qurtlarni terib yoʻq qiling; Bacillus thuringiensis asosidagi biopreparat seping' },
  simqurt: { n: 'Simqurt', w: f => f.tm >= 10, hiT: 99, mon: [3, 5], young: .25,
    sign: 'tuganak va ildizmevada ingichka yoʻllar, ichida sariq qattiq qurt',
    treat: 'tuzoq: kartoshka boʻlaklarini 10 sm chuqurga koʻmib, 2–3 kunda qurtlari bilan yigʻib oling',
    prev: 'kuzda yerni chuqur haydang; begona oʻtlarni yoʻqoting' },
  tunlam: { n: 'Kuzgi tunlam qurti', w: f => f.tm >= 12, hiT: 18, mon: [3, 5], young: .2,
    sign: 'kechasi yosh koʻchat poyasini tuproq yuzasidan kesib ketadi',
    treat: 'kechqurun fonar bilan qurtlarni terib oling; koʻchat atrofidagi tuproqni yumshating' }
};

/* ---------- oylik umumiy ishlar (mavsumdan tashqari kunlar uchun) ---------- */
const MONTH = [
  'Urugʻ va oʻgʻit xarid qiling, asboblarni taʼmirlang. Issiq kunlarda daraxtlarga qishki sugʻorish berish mumkin.',
  'Ertagi kartoshka ekiladi. Muddati: 10-fevral – 15-mart. Qalampir urugʻini koʻchatga seping. Issiqxona plyonkasini tekshiring.',
  'Ertagi kartoshka ekiladi. Muddati: 10-fevral – 15-mart. Sabzi, piyoz, lavlagi va ertagi karam ekiladi; koʻchatlarni chiniqtiring.',
  'Koʻchatlarni ochiq yerga oʻtqazing (sovuq qaytmasligini kuzating). Kolorado qoʻngʻizi uygʻonadi.',
  'Chopiq, yagana, birinchi oziqlantirishlar. Zararkunandalarni har 2–3 kunda tekshiring.',
  'Jaziramada ertalab yoki kechqurun sugʻoring; qatorlarni mulchalang. Takroriy ekin uchun yer tayyorlang.',
  'Hosil yigʻish qizgʻin davri. Oʻrgimchakkana va koʻsak qurtiga qarshi koʻzdan kechiring.',
  'Kuzgi piyoz ekiladi. Janubda: 5-avgust – 5-sentabr. Markazda: 15-avgust – 15-sentabr. Shimolda: 30-avgust – 30-sentabr. Takroriy ekinlarni parvarishlang.',
  'Piyoz va sarimsoqni shu oy ichida eking. Kech hosilni yigʻing.',
  'Toʻqsonbosti uchun yer va urugʻ tayyorlang: sabzi, koʻk piyoz, lavlagi, karam, koʻkatlar. Oʻsimlik qoldiqlarini yigʻishtiring.',
  'Toʻqsonbosti usulida sabzavot ekiladi. Yerni chuqur haydang, chirigan goʻng soling.',
  'Janubda toʻqsonbosti sabzisi ekiladi. Muddati: 15-dekabr – 30-dekabr. Issiqxona ustidagi qorni tushiring. Kelgusi yil rejasini tuzing.'
];

/* ---------- oʻsish yoʻli: ekilgan kundan hosil tugaguncha ---------- */
// wx(dn) -> {tx, tn} (haqiqiy yoki iqlim), c: CROPS[k] (sayt maʼlumoti: tmin, frost, win)
function timeline(k, pd, today, wx) {
  const a = A[k]; if (!a) return null;
  let gdd = 0, gNow = 0, first = 0, end = 0, kill = 0, cold = 0;
  const cross = {};                        // ulush -> sana
  const marks = [...new Set(a.fert.map(f => Math.max(0, f[0])).concat(a.st.map(s => s[0])))];
  for (let dn = pd; dn <= pd + 420; dn++) {
    const w = wx(dn), tm = (w.tx + w.tn) / 2;
    if (dn > pd && w.tn <= a.kill && (!first || dn <= end)) { kill = dn; break; }
    gdd += Math.max(0, Math.min(tm, 30) - a.base);
    for (const m of marks) if (cross[m] === undefined && gdd >= m * a.G) cross[m] = dn;
    if (!first && gdd >= a.G) { first = dn; end = dn + a.dur; }
    if (dn === today) { gNow = gdd; cold = tm < a.base + 1 ? 1 : 0; }
    if (first && dn >= end && dn >= today) break;
  }
  if (today < pd) gNow = 0;
  const p = gNow / a.G;
  let status, stage = a.st[0][1];
  for (const s of a.st) if (p >= s[0]) stage = s[1];
  if (today < pd) status = 'reja';
  else if (kill && kill <= today && (!first || kill < first)) status = 'sovuq';
  else if (first && today >= first && today <= end && (!kill || today < kill)) status = 'hosil';
  else if (first && (today > end || (kill && today >= kill))) status = 'tugadi';
  else if (!first && !kill && today > pd + 400) status = 'pishmaydi';
  else status = 'osish';
  if (status === 'hosil' && kill) end = Math.min(end, kill);
  return { k, pd, p, gdd: gNow, first, end: first ? (kill && kill < end && kill > first ? kill : end) : 0, kill, cross, stage, status, cold };
}

/* hosil: jami (kg) va sanalar oraligʻidagi ulush (uchburchak taqsimot, choʻqqisi 35%) */
function share(T, a, b) {
  if (!T.first) return 0;
  const s = T.first, e = A[T.k].multi ? T.first + A[T.k].dur : T.first + A[T.k].dur, m = s + (e - s) * .35;
  const F = x => x <= s ? 0 : x >= e ? 1 : x <= m ? (x - s) * (x - s) / ((e - s) * (m - s)) : 1 - (e - x) * (e - x) / ((e - s) * (e - m));
  const cap = T.end || e;
  return Math.max(0, F(Math.min(b, cap)) - F(Math.min(a, cap)));
}
function yieldOf(T, len) {
  const a = A[T.k], area = len * ROW_W, part = T.first ? share(T, T.first, T.end + 1) : 0;
  return { lo: a.y[0] * area * part, hi: a.y[1] * area * part, full: [a.y[0] * area, a.y[1] * area], area };
}
/* sugʻorish uchun Kc koeffitsiyenti bosqichga qarab (0: dalada oʻsimlik yoʻq) */
/* FAO-56, 12-jadval: ekin koeffitsiyenti [boshlangʻich, oʻrta, oxirgi]; 22-jadval: ildiz chuqurligi (m, quyi chegara) va suv yoʻqotish ulushi p.
 Sugʻorish chegarasi RAW = p * 150 mm/m (oʻrta qumoq tuproq, 19-jadval) * ildiz chuqurligi */
const FAO = { pomidor: [.6, 1.15, .8, .7, .4], kartoshka: [.5, 1.15, .75, .4, .35], bodring: [.6, 1, .75, .7, .5], qalampir: [.6, 1.05, .9, .5, .3], piyoz: [.7, 1.05, .75, .3, .3], sarimsoq: [.7, 1, .7, .3, .3],
  sabzi: [.7, 1.05, .95, .5, .35], karam: [.7, 1.05, .95, .5, .45], lavlagi: [.5, 1.05, .95, .6, .5], makka: [.3, 1.15, 1.05, .8, .5], tarvuz: [.4, 1, .75, .8, .4], qovoq: [.5, 1, .8, 1, .35] };
const raw = k => Math.round(FAO[k][4] * 150 * FAO[k][3]);
/* atmosferadan tashqari radiatsiya, mm/kun (FAO-56, 21-tenglama) va harorat boʻyicha ET0 (FAO-56, 52-tenglama) */
function ra(dn, lat) {
  const J = dn - dnOf(dDate(dn).getUTCFullYear(), 0, 1) + 1, f = lat * Math.PI / 180, w = 2 * Math.PI * J / 365, dr = 1 + .033 * Math.cos(w), d = .409 * Math.sin(w - 1.39), ws = Math.acos(-Math.tan(f) * Math.tan(d));
  return .408 * 24 * 60 / Math.PI * .082 * dr * (ws * Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.sin(ws));
}
const et0T = (tx, tn, dn, lat) => Math.max(0, .0023 * ((tx + tn) / 2 + 17.8) * Math.sqrt(Math.max(1, tx - tn)) * ra(dn, lat));
/* bosqich koeffitsiyenti, oʻrta bosqichga nisbatan (CROPS[k].kc = oʻrta Kc) */
function kcf(T) {
  if (!T || T.status === 'reja' || T.status === 'sovuq' || T.status === 'tugadi' || T.status === 'pishmaydi') return 0;
  const [a, b, c] = FAO[T.k], p = T.p;
  if (T.status === 'hosil') return A[T.k].multi ? 1 : c / b;
  return (p < .15 ? a : p < .45 ? a + (b - a) * (p - .15) / .3 : b) / b;
}

/* ---------- bugungi boshlangʻich suv tanqisligi (mm) ----------
 Oxirgi sugʻorishdan (wd) kechagacha har kun: bugʻlanish qoʻshiladi, yogʻin ayiriladi. Sayt va bot uchun bitta.
 wxd(dn) -> kunlik ob-havo yoki null, wx(dn) -> {tx,tn} (iqlim ham boʻladi), kcAt(dn) -> bosqich koeffitsiyenti, et(f, dn) -> ET0 */
function deficit0(c, pd, wd, today, wx, wxd, kcAt, et) {
  let def = 0;
  for (let dn = Math.max(wd, pd, today - 30); dn < today; dn++) {
    const kc = kcAt(dn); if (!kc) continue;
    const f = wxd(dn) || wx(dn), e = et(f, dn) * c.kc * kc * ((f.tx + f.tn) / 2 < c.tmin ? .35 : 1);
    def = Math.max(0, Math.min(c.thr * 1.9, def + e - (f.pr || 0) * (f.type === 'snow' ? .6 : .85)));
  }
  return def;
}

/* ---------- standart ekish sanasi: oxirgi ekish muddatining 1/3 qismi ---------- */
function defaultPd(k, c, today) {
  const y = dDate(today).getUTCFullYear(); let best = null;
  for (const yy of [y - 1, y]) for (const w of c.win) {
    if (/urugʻ/.test(w[2]) && /Koʻchatga/.test(w[2])) continue;
    const mm = w[0] + (w[1] - w[0]) / 3, m = Math.floor(mm), dn = dnOf(yy, m, 1 + Math.round((mm - m) * 29));
    if (dn <= today && (best === null || dn > best)) best = dn;
  }
  return best === null ? today : best;
}

/* ---------- reja kodida sana: 2 belgili base36 (1296 kunlik aylana) ---------- */
const EPOCH = dnOf(2025, 0, 1);
const encD = dn => (((dn - EPOCH) % 1296 + 1296) % 1296).toString(36).padStart(2, '0');
function decD(s, today) { const v = parseInt(s, 36); if (!isFinite(v)) return null; let dn = EPOCH + v; while (dn + 1296 <= today + 400) dn += 1296; while (dn > today + 400) dn -= 1296; return dn; }

/* ---------- kunlik ob-havo xususiyatlari (xavf hisoblash uchun) ---------- */
function dayFeat(f) {
  const tm = (f.tx + f.tn) / 2;
  const rh = isFinite(f.rh) ? f.rh : f.type === 'rain' || f.type === 'snow' ? 90 : f.type === 'cloud' ? 68 : 45;
  return { tx: f.tx, tn: f.tn, tm, rh, wet: (f.pr || 0) >= 1 || rh >= 88, pr: f.pr || 0 };
}
/* xavflar: wxd(dn) -> kunlik maʼlumot yoki null (nomaʼlum) */
function risks(T, today, wxd) {
  const out = [], a = T && A[T.k];
  if (!T || !(T.status === 'osish' || T.status === 'hosil')) return out;
  const days = [];
  for (let dn = today - 4; dn <= today + 4; dn++) { if (dn < T.pd) continue; const f = wxd(dn); if (f) days.push(dayFeat(f)); }
  if (!days.length) return out;
  const mon = dDate(today).getUTCMonth();
  for (const id of a.dis) {
    const d = DIS[id]; if (d.young && T.p > d.young) continue;
    if (id !== 'qoraoyoq' && T.p < .1) continue;
    const n = days.filter(d.w).length, lv = n >= d.hi ? 2 : n >= d.mid ? 1 : 0;
    if (lv) out.push({ id, type: 'kasallik', n: d.n, lv, sign: d.sign, treat: d.treat, prev: d.prev, spray: id !== 'fuz' && id !== 'karamb' });
  }
  for (const id of a.pest) {
    const d = PEST[id]; if (d.young && T.p > d.young) continue;
    if (mon < d.mon[0] || mon > d.mon[1]) continue;
    const ok = days.filter(d.w), need = d.need || 3;
    if (ok.length < need) continue;
    const tmAvg = ok.reduce((s, f) => s + f.tm, 0) / ok.length, txMax = Math.max(...ok.map(f => f.tx));
    const lv = (d.hiT >= 30 ? txMax >= d.hiT : tmAvg >= d.hiT) ? 2 : 1;
    out.push({ id, type: 'zararkunanda', n: d.n, lv, sign: d.sign, treat: d.treat, prev: d.prev, spray: !/terib|tuzoq: kartoshka|fonar/.test(d.treat.slice(0, 40)) });
  }
  return out.sort((x, y) => y.lv - x.lv);
}

/* ---------- dorilash uchun qulay vaqt ----------
 hours: [{dn, hr, t, rh, pp, pr, w}], yomgʻirsiz (keyingi 4 soat ham), shamol < 4 m/s, +8…+28°, ertalab 5–10 yoki kechqurun 17–21 */
function sprayOk(H, i) {
  const h = H[i]; if (!h) return false;
  if (!((h.hr >= 5 && h.hr <= 10) || (h.hr >= 17 && h.hr <= 21))) return false;
  if (h.w >= 4 || h.t < 8 || h.t > 28) return false;
  for (let j = i; j < Math.min(H.length, i + 5); j++) if ((H[j].pr || 0) > 0 || (H[j].pp || 0) >= 30) return false;
  return true;
}
function sprayWindow(hours, today, nowHr) {
  if (!hours || !hours.length) return null;
  const H = hours.filter(h => h.dn > today || (h.dn === today && h.hr >= nowHr)).slice(0, 48);
  const good = i => sprayOk(H, i);
  for (let i = 0; i < H.length; i++) if (good(i)) {
    let j = i; while (good(j + 1) && H[j + 1].dn === H[i].dn) j++;
    return { dn: H[i].dn, h1: H[i].hr, h2: H[j].hr + 1, t: H[i].t, w: H[i].w };
  }
  return { none: true };
}
const hh = h => String(h).padStart(2, '0') + ':00';

/* ---------- oʻgʻit voqealari ---------- */
function fertEvents(T, len) {
  const a = A[T.k], area = len * ROW_W, out = [];
  for (const f of a.fert) {
    const dn = f[0] < 0 ? T.pd - 5 : T.cross[f[0]];
    if (dn === undefined) continue;
    if (T.end && dn > T.end) continue;
    if (T.kill && dn >= T.kill) continue;
    out.push({ dn, name: f[1], note: f[2], items: f[3].map(([n, gm]) => [n, gm * area]), pre: f[0] < 0 });
  }
  return out;
}
const fertText = e => e.items.map(([n, gr]) => n + ' ' + g(gr)).join(', ');

/* ---------- bitta qator holati (sayt kartasi va bot uchun) ---------- */
function rowInfo(k, pd, len, today, wx, wxd) {
  const T = timeline(k, pd, today, wx); if (!T) return null;
  const Y = yieldOf(T, len), F = fertEvents(T, len), R = risks(T, today, wxd);
  const nextF = F.find(e => e.dn >= today - 2 && !e.pre) || null;
  return { T, Y, F, R, nextF };
}
function statusText(I, c) {
  const T = I.T, Y = I.Y;
  switch (T.status) {
    case 'reja': return 'Ekiladi: ' + fd(T.pd);
    case 'sovuq': return 'Sovuq urgan boʻlishi mumkin (' + fd(T.kill) + ', ' + c.n.toLowerCase() + ' ' + (A[T.k].kill >= 0 ? '0°' : A[T.k].kill + '°') + ' da nobud boʻladi)';
    case 'tugadi': return 'Mavsum tugagan' + (T.first ? ': hosil ' + fdr(T.first, T.end) + (T.kill && T.kill <= T.end ? ' (sovuq tushguncha)' : '') : '');
    case 'pishmaydi': return 'Bu sharoitda pishmaydi';
    case 'hosil': return 'Hosil yigʻilmoqda: ' + fdr(T.first, T.end);
    default: return T.stage + (T.cold ? ', sovuqda oʻsish toʻxtagan' : '') + (T.first ? '. Hosil ~' + fd(T.first) : '');
  }
}
/* hosil prognozi matni */
function harvestText(I, today) {
  const T = I.T, Y = I.Y, a = A[T.k];
  if (!T.first) return T.status === 'sovuq' ? 'Hosil kutilmaydi.' : 'Hosil vaqti aniqlanmadi.';
  const tot = kgr(Y.lo, Y.hi) + ' kg';
  if (T.status === 'tugadi') return 'Mavsumda taxminan ' + tot + ' hosil (' + fdr(T.first, T.end) + ').';
  const parts = [];
  if (a.multi) {
    const dur = T.end - T.first, pk = T.first + Math.round(dur * .35);
    const wk = share(T, pk - 3, pk + 4);
    parts.push((T.status === 'hosil' ? 'Hosil ' : 'Birinchi hosil ~') + fd(T.first) + (T.status === 'hosil' ? ' dan ' + fd(T.end) + ' gacha' : ', oxirgisi ~' + fd(T.end)) + '.');
    parts.push('Eng koʻp hosil ' + fdr(pk - 3, pk + 3) + ' haftasida: ~' + kgr(Y.full[0] * wk, Y.full[1] * wk) + ' kg/hafta.');
    const s14 = share(T, T.first, T.first + 14);
    parts.push('Dastlabki 2 haftada ~' + kgr(Y.full[0] * s14, Y.full[1] * s14) + ' kg, jami ~' + tot + '.');
  } else {
    parts.push((T.status === 'hosil' ? 'Yigʻish vaqti: ' : 'Yigʻishga tayyor ~') + fdr(T.first, T.end) + ', taxminan ' + tot + '.');
  }
  if (T.status === 'osish') parts.push('Pishishiga ~' + Math.max(0, T.first - today) + ' kun.');
  if (T.status === 'hosil') { const wk = share(T, today, today + 7); parts.push('Shu hafta ~' + kgr(Y.full[0] * wk, Y.full[1] * wk) + ' kg.'); }
  return parts.join(' ');
}


/* ---------- ekish meʼyorlari (urugʻ, koʻchat, tuganak), oila (almashlab ekish uchun) ----------
 kind: kochat (koʻchat dona), uya (uyaga urugʻ), tuganak (kg), tish (sarimsoq tishi), sepma (urugʻ g/m²)
 inrow: qatordagi oraliq (m), lines: bitta egatdagi qator soni, hole: uyaga urugʻ soni, tg: 1000 dona urugʻ vazni (g)
 Qiymatlar oʻrtacha agrotexnik meʼyorlar: nav va tuproqqa qarab farq qiladi. */
const SEED = {
  pomidor:   { kind: 'kochat', inrow: .3, lines: 1, tg: 3, fam: 'ituzum', spray: .08 },
  kartoshka: { kind: 'tuganak', inrow: .3, lines: 1, unit: .06, fam: 'ituzum', spray: .05 },
  bodring:   { kind: 'uya', inrow: .4, lines: 1, hole: 2, tg: 25, fam: 'qovoq', spray: .07 },
  qalampir:  { kind: 'kochat', inrow: .3, lines: 1, tg: 6, fam: 'ituzum', spray: .07 },
  piyoz:     { kind: 'sepma', rate: 1.35, lines: 2, fam: 'piyoz', spray: .04 },
  sarimsoq:  { kind: 'tish', inrow: .1, lines: 2, unit: .004, fam: 'piyoz', spray: .04 },
  sabzi:     { kind: 'sepma', rate: .55, lines: 2, fam: 'soyabon', spray: .04 },
  karam:     { kind: 'kochat', inrow: .4, lines: 1, tg: 4, fam: 'karam', spray: .06 },
  lavlagi:   { kind: 'sepma', rate: 1.5, lines: 2, fam: 'sho‘ra', spray: .04 },
  makka:     { kind: 'uya', inrow: .25, lines: 1, hole: 2, tg: 300, fam: 'boshoq', spray: .08 },
  tarvuz:    { kind: 'uya', inrow: 1, lines: 1, hole: 3, tg: 100, fam: 'qovoq', spray: .06 },
  qovoq:     { kind: 'uya', inrow: 1, lines: 1, hole: 2, tg: 250, fam: 'qovoq', spray: .06 }
};
const FAMN = { ituzum: 'ituzumdoshlar (pomidor, kartoshka, qalampir)', qovoq: 'qovoqdoshlar', piyoz: 'piyozdoshlar', soyabon: 'soyabonguldoshlar', karam: 'karamdoshlar', 'sho‘ra': 'sho‘radoshlar', boshoq: 'boshoqdoshlar' };
/* bitta boʻlak uchun ekish materiali: len (m), ew (egat eni, m), cnt (egatlar soni) */
function seedNeed(k, len, ew, cnt) {
  const s = SEED[k], area = len * ew * cnt, lines = s.lines || 1;
  const plants = s.inrow ? Math.floor(len / s.inrow) * lines * cnt : 0;
  if (s.kind === 'kochat') return { area, plants, items: [['koʻchat', Math.ceil(plants * 1.1), 'dona', 'koʻchat oʻlib qolishi uchun 10% zaxira bilan']],
    alt: 'Koʻchatni oʻzingiz oʻstirsangiz: ~' + g(plants * 1.6 * s.tg / 1000) + ' urugʻ' };
  if (s.kind === 'uya') return { area, plants, items: [['urugʻ', plants * s.hole * s.tg / 1000 * 1.1, 'g', 'har uyaga ' + s.hole + ' tadan; unib chiqqach 1 tasini qoldiring']] };
  if (s.kind === 'tuganak') return { area, plants, items: [['urugʻlik kartoshka', plants * s.unit, 'kg', 'tuxumdek (50–70 g) tuganaklar']] };
  if (s.kind === 'tish') return { area, plants, items: [['sarimsoq tishi', plants * s.unit, 'kg', 'yirik tishlar, egatda 2 qator']] };
  return { area, plants: 0, items: [['urugʻ', area * s.rate, 'g', 'egatda ' + lines + ' qator qilib sepiladi, keyin yagana qilinadi']] };
}
/* dorilar: 10 litr suvga miqdor (g yoki ml) */
const PREP = {
  bordo: { n: '1% Bordo suyuqligi', items: [['mis kuporosi', 100], ['soʻndirilgan ohak', 100]], how: 'kuporos va ohakni alohida idishda eritib, kuporos eritmasini ohak sutiga quying', wait: 'kamida 15 kun' },
  misxl: { n: 'Mis xloroksid', items: [['mis xloroksid', 40]], wait: 'kamida 20 kun' },
  oltin: { n: 'Kolloid oltingugurt', items: [['kolloid oltingugurt', 35]], how: 'havo +30° dan issiq boʻlsa sepmang, barg kuyadi' },
  soda: { n: 'Soda va sovun eritmasi', items: [['ichimlik sodasi', 50], ['suyuq sovun', 30]], wait: 'kutish shart emas' },
  sovun: { n: 'Sovunli suv', items: [['xoʻjalik sovuni', 200]], how: 'sovunni qirib, iliq suvda eriting', wait: 'kutish shart emas' },
  bt: { n: 'Bt biopreparati (Bacillus thuringiensis)', items: [], how: 'meʼyor preparat yorligʻida; kechqurun seping, quyoshda tez parchalanadi' },
  kmno4: { n: 'Kaliy permanganat (och pushti eritma)', items: [['kaliy permanganat', 3]], how: 'ildiz atrofiga quying, bargga emas' },
  kul: { n: 'Kul va tamaki changi (1:1)', dust: 10, how: 'qatorlar orasiga quruq holda seping, 7 kunda takrorlang' }
};
const DOSE = { fito: ['bordo', 'misxl'], alter: ['misxl'], unsh: ['oltin', 'soda'], pero: ['misxl', 'bordo'], antr: ['bordo', 'misxl'], zang: ['misxl'], tserk: ['misxl'],
  qoraoyoq: ['kmno4'], kolorado: ['bt'], kosak: ['bt'], shira: ['sovun'], oqqanot: ['sovun'], kana: ['oltin'], trips: ['sovun'], piyozp: ['kul'], sabzip: ['kul'], karamk: ['bt'] };
/* bir marta sepish uchun: eritma (L) va har bir moddaning miqdori */
function prepNeed(id, k, area) {
  const P = PREP[id]; if (!P) return null;
  if (P.dust) return { P, L: 0, items: [[P.n, P.dust * area]] };
  const L = Math.max(1, area * ((SEED[k] && SEED[k].spray) || .06));
  return { P, L, items: P.items.map(([n, q]) => [n, q * L / 10]) };
}

/* ---------- kunlik ish rejasi ----------
 ctx: {rows:[{i,k,pd,len?}] (len: qatorning teng uzunligi = maydon / ROW_W), unit ('qator' yoki 'boʻlak'), len, crops (CROPS), today (dn), day (0 bugun, 1 ertaga), wx, wxd, f (kun ob-havosi),
       water: [{i,k,l}] sugʻoriladigan qatorlar, hours (soatlik), nowHr} */
function dayPlan(ctx) {
  const { rows, len, crops, today, day, wx, wxd, f } = ctx, dn = today + day, T = [], U = '-' + (ctx.unit || 'qator');
  const infos = rows.map(r => ({ r, I: rowInfo(r.k, r.pd, r.len || len, dn, wx, wxd) })).filter(o => o.I);
  const rowsOf = list => list.map(o => (o.r.i + 1)).join(', ') + U;
  const hot = f.tx >= 30;
  // 1. sugʻorish
  if (ctx.water && ctx.water.length) {
    const tot = ctx.water.reduce((s, w) => s + w.l, 0);
    T.push({ t: hot ? '06:00–08:00' : '07:00–10:00', ic: '💧', kind: 'suv', title: 'Sugʻorish: ' + ctx.water.map(w => w.i + 1).join(', ') + U + ', jami ~' + r0(tot) + ' L',
      text: ctx.water.map(w => (w.i + 1) + U + ' (' + crops[w.k].n.toLowerCase() + ') ~' + r0(w.l) + ' L').join('; ') + '. Ildiz ostidan, bargni hoʻllamasdan' + (hot ? '; kunduzi sugʻormang.' : '.') });
  }
  // 2. hosil yigʻish
  const hv = infos.filter(o => o.I.T.status === 'hosil');
  if (hv.length) T.push({ t: '06:00–09:00', ic: '🧺', kind: 'hosil', title: 'Hosil yigʻish: ' + rowsOf(hv),
    text: [...new Set(hv.map(o => o.r.k))].map(k => { let lo = 0, hi = 0; for (const o of hv) if (o.r.k === k) { const wk = share(o.I.T, dn, dn + 7); lo += o.I.Y.full[0] * wk; hi += o.I.Y.full[1] * wk; } return crops[k].n + ' shu hafta ~' + kgr(lo, hi) + ' kg'; }).join('; ') + '. Salqinda tering, soyada saqlang.' });
  // 3. zararkunanda va kasallik: koʻzdan kechirish va dorilash
  const risky = [];
  for (const o of infos) for (const r of o.I.R) risky.push({ o, r });
  const byName = {};
  for (const x of risky) (byName[x.r.n] = byName[x.r.n] || { r: x.r, rows: [], lv: 0 }).rows.push(x.o.r.i + 1), byName[x.r.n].lv = Math.max(byName[x.r.n].lv, x.r.lv);
  const groups = Object.values(byName).sort((a, b) => b.lv - a.lv);
  if (groups.length) T.push({ t: '07:00–08:00', ic: '🔎', kind: 'tekshir', title: 'Koʻzdan kechiring: ' + groups.map(x => x.r.n.toLowerCase()).slice(0, 3).join(', '),
    text: groups.slice(0, 4).map(x => x.r.n + ' (' + x.rows.join(', ') + U + ', xavf ' + (x.lv > 1 ? 'yuqori' : 'oʻrta') + '): ' + x.r.sign).join('. ') + '.' });
  const toSpray = groups.filter(x => x.lv > 1 && x.r.spray);
  if (toSpray.length) {
    const sw = sprayWindow(ctx.hours, dn, day === 0 ? ctx.nowHr : 0), kn = day === 0 ? 'Bugun' : 'Bu kuni';
    let when = '17:00–20:00', note = '';
    if (sw && !sw.none) { when = hh(sw.h1) + '–' + hh(sw.h2); if (sw.dn !== dn) note = ' ' + kn + ' qulay vaqt yoʻq: ' + (sw.dn === today + 1 ? 'ertaga' : fd(sw.dn)) + ' ' + when + '.'; }
    else if (sw && sw.none) note = (day === 0 ? ' Yaqin' : ' Shu') + ' 2 kunda yomgʻir yoki shamol: dorilashni keyinga qoldiring.';
    else if (f.type === 'rain' || f.wind >= 6) note = ' ' + kn + ' yomgʻir yoki shamol: dorilashni keyinga qoldiring.';
    T.push({ t: sw && !sw.none && sw.dn === dn ? hh(sw.h1) : '18:00', ic: '🧪', kind: 'dori', title: 'Dorilash: ' + toSpray.slice(0, 3).map(x => x.r.n.toLowerCase()).join(', ') + (sw && !sw.none && sw.dn === dn ? ', ' + when : ''),
      text: toSpray.slice(0, 3).map(x => x.r.n + ': ' + x.r.treat).join('. ') + '. Kutish muddati (oxirgi sepishdan hosilgacha) preparat yorligʻida: shu muddat oʻtmaguncha hosil uzmang. Qoʻlqop va niqob taqing.' + note });
  }
  // 4. oʻgʻit
  const due = [];
  for (const o of infos) for (const e of o.I.F) if (!e.pre && e.dn >= dn - 2 && e.dn <= dn + 1) due.push({ o, e });
  if (due.length) T.push({ t: ctx.water && ctx.water.length ? '10:00' : '08:00', ic: '🌿', kind: 'ogit', title: 'Oʻgʻit: ' + due.map(x => (x.o.r.i + 1) + U).join(', '),
    text: due.map(x => (x.o.r.i + 1) + U + ', ' + crops[x.o.r.k].n.toLowerCase() + ', ' + x.e.name.toLowerCase() + ': ' + fertText(x.e) + ' (' + x.e.note + ')').join('. ') + '. Oʻgʻitni nam tuproqqa, qator yoniga solib, tuproq bilan aralashtiring.' });
  // 5. ob-havo himoyasi
  const tender = infos.filter(o => (o.I.T.status === 'osish' || o.I.T.status === 'hosil' || o.I.T.kill === dn) && f.tn < crops[o.r.k].frost);
  if (tender.length) T.push({ t: '17:00–18:00', ic: '🥶', kind: 'sovuq', title: 'Sovuqdan yoping: ' + rowsOf(tender),
    text: 'Kechasi ' + (f.tn > 0 ? '+' : f.tn < 0 ? '−' : '') + Math.abs(r0(f.tn)) + '° gacha: agrotola yoki plyonka bilan yoping, ertalab oching.' });
  if (f.tx >= 35 && infos.some(o => o.I.T.status === 'osish' || o.I.T.status === 'hosil')) T.push({ t: '11:00', ic: '🔥', kind: 'issiq', title: 'Jaziramadan himoya', text: 'Pomidor, qalampir va bodringga soyabon toʻr torting; qatorlarni mulchalang.' });
  if (f.wind >= 10) T.push({ t: '08:00', ic: '💨', kind: 'shamol', title: 'Kuchli shamol: ' + f.wind + ' m/s', text: 'Tayoq, toʻr va plyonkalarni mahkamlang.' });
  // 6. ekish rejasi
  const plant = infos.filter(o => o.I.T.status === 'reja' && o.I.T.pd - dn <= 3);
  if (plant.length) T.push({ t: '08:00', ic: '🌱', kind: 'ekish', title: 'Ekish: ' + rowsOf(plant), text: plant.map(o => crops[o.r.k].n + ' ' + fd(o.I.T.pd) + ' da ekiladi. ' + fertText(fertEvents(o.I.T, o.r.len || len).find(e => e.pre) || { items: [] })).join('. ') + ' yerga aralashtiring.' });
  if (!T.length) T.push({ t: '', ic: '📋', kind: 'oy', title: MON[dDate(dn).getUTCMonth()][0].toUpperCase() + MON[dDate(dn).getUTCMonth()].slice(1) + ' ishlari', text: MONTH[dDate(dn).getUTCMonth()] });
  T.sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
  return { tasks: T, infos };
}

const AGRO = { SEED, FAMN, seedNeed, PREP, DOSE, prepNeed, A, DIS, PEST, MONTH, STN, station, UZH_KM, uzhCity, uzhSky, uzhDays, uzhApply, sunTimes, RASMIY, FAO, raw, ra, et0T, ROW_W, dnOf, dDate, fd, fdr, climDay, timeline, share, yieldOf, kcf, deficit0, defaultPd, encD, decD, dayFeat, risks, sprayWindow, sprayOk, fertEvents, fertText, rowInfo, statusText, harvestText, dayPlan, kg, kgr, g, hh };
if (typeof module !== 'undefined' && module.exports) module.exports = AGRO; else root.AGRO = AGRO;
})(typeof window !== 'undefined' ? window : globalThis);
