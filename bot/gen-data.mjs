// Sayt (src/js/app.js) dagi ekinlar, tumanlar va iqlim ma'lumotlarini botga ko'chiradi.
// Ishga tushirish: node bot/gen-data.mjs  ->  bot/data.json
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/js/app.js', import.meta.url), 'utf8');
const a = src.indexOf('const CROPS='), b = src.indexOf('\n', src.indexOf('const RA='));
const body = src.slice(a, b).replace(/^const CITIES=.*$/m, '');
const data = new Function(body + '\nreturn {CROPS,REGIONS,RA};')();
writeFileSync(new URL('./data.json', import.meta.url), JSON.stringify(data));
console.log('data.json:', Object.keys(data.CROPS).length, 'ekin,', data.REGIONS.reduce((s, r) => s + r[1].length, 0), 'joy');
