/* Dehqon bozorlari oylik narxini yangilaydi: data/narx.json (ilova shu faylni raw.githubusercontent.com dan oʻqiydi).
   Asosiy manba: agroimkon.uz CSV (Milliy statistika qoʻmitasi, SIAT ochiq maʼlumotlari).
   Tekshiruv: agroxabarlari.uz dagi oxirgi oy narxi. Farq qilsa yoki son shubhali boʻlsa, eski narx saqlanadi. */
import fs from 'node:fs';
const F = new URL('../data/narx.json', import.meta.url), OY = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const K = { pomidor: ['tomatoes', 'pomidor'], kartoshka: ['potato', 'kartoshka'], bodring: ['cucumbers', 'bodring'], qalampir: ['bell-pepper', 'bulgor-qalampiri'], piyoz: ['onion', 'piyoz'], sarimsoq: ['garlic', 'sarimsoq'], sabzi: ['carrot', 'sabzi'], karam: ['cabbage', 'karam'], makka: ['corn', 'johori'], tarvuz: ['watermelon', 'tarvuz'], qovoq: ['pumpkin', 'qovoq'] };
const get = async u => { for (let i = 0; ; i++) try { const r = await fetch(u, { headers: { 'user-agent': 'bogbon-narx/1.0' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.text(); } catch (e) { if (i > 1) throw e; await new Promise(z => setTimeout(z, 3000)); } };
export function csv(t) { // faqat respublika oʻrtachasi (region_iso = UZ): {'2026-11': 13541}
  if (!/^\uFEFF?period,region_iso,region_en,region_ru,value_uzs,unit/.test(t)) throw new Error('CSV tuzilishi oʻzgargan');
  const o = {}; for (const m of t.matchAll(/^(\d{4}-\d{2}),UZ,.*,([\d.]+),kg\r?$/gm)) o[m[1]] = Math.round(+m[2]); return o;
}
export function html(t) { // agroxabarlari: «2026 yil noyabr | 13 541»
  t = t.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' '); const i = t.indexOf('narxi oylar bo'), o = {}; if (i < 0) return o;
  for (const m of t.slice(i, i + 4000).matchAll(/(20\d\d) yil ([a-z]+) (\d{1,3}(?: \d{3})*)(?= |$)/g)) { const n = OY.indexOf(m[2]); if (n >= 0) o[m[1] + '-' + String(n + 1).padStart(2, '0')] ??= +m[3].replace(/ /g, ''); } return o;
}
/* faqat ikki manba mos kelgan oxirgi oy qabul qilinadi */
export function pick(a, b) {
  const ms = Object.keys(a).sort(), last = ms.at(-1); if (ms.length < 12) return [null, 'oylar kam'];
  if (!b[last]) return [null, 'ikkinchi manbada ' + last + ' yoʻq']; if (Math.abs(a[last] / b[last] - 1) > .03) return [null, `manbalar farq qiladi: ${a[last]} / ${b[last]}`];
  const d = new Date(last + '-01T00:00Z'); d.setUTCMonth(d.getUTCMonth() - 11); const from = d.toISOString().slice(0, 7), o = {};
  for (const m of ms) if (m >= from) { if (a[m] < 300 || a[m] > 150000) return [null, m + ' shubhali: ' + a[m]]; o[m] = a[m]; } return Object.keys(o).length < 8 ? [null, 'oxirgi yil toʻliq emas'] : [o, ''];
}
if (process.argv[1]?.endsWith('narx.mjs')) {
  const old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : { narx: {} }, narx = { ...old.narx }; let ok = 0;
  await Promise.all(Object.entries(K).map(async ([k, [a, b]]) => { try { const [x, y] = await Promise.all([get(`https://agroimkon.uz/data/prices/${a}.csv`).then(csv), get(`https://agroxabarlari.uz/bozor-narxlari/?mahsulot=${b}`).then(html)]), [o, err] = pick(x, y); if (o) { const lo = Object.keys(old.narx[k] || {}).sort().at(-1) || ''; if (Object.keys(o).at(-1) >= lo) { narx[k] = o; ok++; } } else console.log('::warning::' + k + ': ' + err); } catch (e) { console.log('::warning::' + k + ': ' + e.message); } }));
  const s = Object.fromEntries(Object.keys(K).filter(k => narx[k]).map(k => [k, narx[k]])), oxirgi = Object.values(s).flatMap(Object.keys).sort().at(-1);
  console.log(`${ok}/${Object.keys(K).length} ekin tekshirildi, oxirgi oy ${oxirgi}`);
  if (JSON.stringify(s) !== JSON.stringify(old.narx)) { fs.mkdirSync(new URL('.', F), { recursive: true }); fs.writeFileSync(F, JSON.stringify({ manba: 'Milliy statistika qoʻmitasi, dehqon bozorlari oylik oʻrtacha narxi, soʻm/kg', oxirgi, yozildi: new Date().toISOString().slice(0, 10), narx: s }, null, 1) + '\n'); console.log('yangilandi'); } else console.log('oʻzgarish yoʻq');
  if (ok < 6) { console.error('Manbalar oʻqilmadi, eski narx qoldi'); process.exit(1); }
}
