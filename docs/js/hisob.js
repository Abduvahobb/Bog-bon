/* Bogʻbon: «Hisob» sahifasi. Xarid roʻyxati (urugʻ, koʻchat, oʻgʻit, dori) va iqtisodiy samaradorlik.
   Fermer yozgan narx (localStorage 'bogbon.prices') ustun. Yozilmagan boʻlsa, faqat rasmiy manbadagi narx qoʻyiladi:
   sotish narxi dehqon bozorlari oʻrtachasi, oʻgʻit narxi birja. Manbasi yoʻq narx boʻsh qoladi, toʻqib chiqarilmaydi. */
(function () {
  'use strict';
  const APP = window.APP, AGRO = window.AGRO, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = (v, d) => { const p = 10 ** (d || 0), x = Math.round(v * p) / p; return x.toLocaleString('ru-RU', { maximumFractionDigits: d || 0 }).replace(/\u00a0/g, ' ').replace('.', ','); };
  const som = v => nf(v) + ' soʻm';
  let PR = {};
  try { PR = JSON.parse(localStorage.getItem('bogbon.prices') || '{}') || {}; } catch (e) { PR = {}; }
  const OYL = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  /* Dehqon bozorlari oylik oʻrtacha narxi, soʻm/kg, respublika. Milliy statistika qoʻmitasi (agroxabarlari.uz/bozor-narxlari, 25.12.2026 da olindi).
     Tartib: yanvar–noyabr 2026, oxirgisi dekabr 2025. 0: shu oyda narx eʼlon qilinmagan. makka: don (joʻxori). */
  const BOZOR = {
    pomidor: [23571, 25653, 28268, 25351, 16250, 7815, 5186, 6456, 7986, 8914, 13541, 22638], kartoshka: [5537, 5844, 6385, 6620, 6557, 5411, 4398, 4293, 4576, 4847, 5174, 5288],
    bodring: [35561, 31104, 25403, 13445, 8245, 6188, 5846, 6281, 7520, 8697, 13604, 30284], qalampir: [30649, 33208, 38174, 37354, 21307, 10158, 7901, 7538, 8185, 9079, 12380, 22381],
    piyoz: [2716, 2697, 2567, 2447, 2333, 2380, 2454, 2600, 2685, 2769, 3936, 2716], sarimsoq: [27221, 27479, 27623, 27575, 23994, 18994, 17299, 16583, 16162, 16172, 16909, 26700],
    sabzi: [3454, 3501, 3487, 3599, 3730, 4021, 4485, 4893, 5505, 5379, 4608, 3403], karam: [5192, 5189, 4975, 4759, 4114, 3687, 3788, 3900, 4020, 4192, 4410, 4768],
    makka: [4541, 4592, 4654, 4744, 4820, 4849, 4865, 4853, 4743, 4638, 4596, 4494], tarvuz: [6688, 0, 0, 0, 5200, 3356, 2285, 2659, 2738, 3008, 3809, 5416], qovoq: [5030, 5503, 5934, 6756, 7753, 8286, 6722, 5507, 4657, 4419, 4314, 4717]
  };
  /* Yangi oy narxi: data/narx.json ni GitHub haftada ikki marta yangilaydi (tools/narx.mjs). Internet boʻlmasa oxirgi saqlangani, u ham boʻlmasa yuqoridagi jadval ishlaydi. */
  let OXIR = '2026-11'; const NURL = 'https://raw.githubusercontent.com/Abduvahobb/Bog-bon/main/data/narx.json';
  function useNarx(d) { // hamma ekin toʻgʻri boʻlsagina qabul qilinadi; sana eng eski ekin boʻyicha yoziladi
    if (!d || !d.narx || typeof d.narx !== 'object') return false; const yangi = {}; let ox = '9999';
    for (const k in BOZOR) { const o = d.narx[k]; if (!o || typeof o !== 'object') return false; const a = Array(12).fill(0), ms = Object.keys(o).sort(); let n = 0;
      for (const m of ms) { const v = +o[m]; if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(m) || !(v >= 300 && v <= 150000)) return false; a[+m.slice(5) - 1] = v; n++; }
      if (n < 8) return false; yangi[k] = a; if (ms[n - 1] < ox) ox = ms[n - 1]; }
    if (ox < OXIR) return false; Object.assign(BOZOR, yangi); OXIR = ox; return true;
  }
  try { useNarx(JSON.parse(localStorage.getItem('bogbon.narx') || 'null')); } catch (e) { }
  function manba() { const el = $('#narxmanba'); if (!el) return; const y = +OXIR.slice(0, 4), m = +OXIR.slice(5) - 1, b = (m + 1) % 12; const t = 'Manba: Milliy statistika qoʻmitasi, ' + (m === 11 ? y : y - 1) + '-yil ' + OYL[b] + ' – ' + y + '-yil ' + OYL[m] + '.'; if (el.dataset.t !== t) { el.dataset.t = t; el.textContent = t; } }
  if (navigator.onLine !== false) fetch(NURL, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(d => { if (useNarx(d)) { try { localStorage.setItem('bogbon.narx', JSON.stringify(d)); } catch (e) { } render(); } }).catch(() => { });
  /* Oʻgʻit: Respublika tovar-xomashyo birjasi, soʻm/kg (ulgurji). Selitra va superfosfat: savdo 23.12.2026 (uzkimyosanoat.uz); kaliy sulfat: 05–09.10.2026 byulleteni (uzex.uz) */
  const BIRJA = { 'fert:ammiakli selitra': [3864, 'dekabr 2026'], 'fert:superfosfat': [2952, 'dekabr 2026'], 'fert:kaliy sulfat': [15000, 'oktabr 2026'] };
  let AUTO = {}; // kalit -> { p, src }: shu reja uchun rasmiy narx
  const price = key => PR[key] != null && PR[key] !== '' ? +PR[key] : AUTO[key] ? AUTO[key].p : null;
  const srcOf = key => PR[key] != null && PR[key] !== '' ? 'Oʻzingiz yozgan narx' : AUTO[key] ? AUTO[key].src : '';
  /* har kuni terilgan hosil ulushi × oʻsha oy narxi: qishki qimmat narx yozgi hosilga qoʻyilmaydi */
  function autoPrices() {
    AUTO = {}; for (const k in BIRJA) AUTO[k] = { p: BIRJA[k][0], src: 'Birja narxi, ulgurji: ' + BIRJA[k][1] };
    const S = APP.S(), acc = {};
    S.rows.forEach((k, i) => {
      const I = k && BOZOR[k] ? APP.rowInfoAt(i) : null; if (!I || !I.T.first || !(I.T.end >= I.T.first)) return;
      const q = acc[k] || (acc[k] = { s: 0, w: 0, m: {} }), multi = AGRO.A[k].multi, A = APP.AR(i);
      for (let d = I.T.first; d <= I.T.end; d++) { const m = AGRO.dDate(d).getUTCMonth(), w = (multi ? AGRO.share(I.T, d, d + 1) : 1 / (I.T.end - I.T.first + 1)) * A, p = BOZOR[k][m]; if (!p || !(w > 0)) continue; q.s += p * w; q.w += w; q.m[m] = Math.min(q.m[m] || d, d); }
    });
    for (const k in acc) { const q = acc[k]; if (!q.w) continue; const ms = Object.keys(q.m).sort((a, b) => q.m[a] - q.m[b]); AUTO['sale:' + k] = { p: Math.round(q.s / q.w / 10) * 10, src: 'Bozor narxi: ' + OYL[ms[0]] + (ms.length > 1 ? '–' + OYL[ms[ms.length - 1]] : '') }; }
  }
  const savePR = () => { try { localStorage.setItem('bogbon.prices', JSON.stringify(PR)); } catch (e) { } };
  APP.prices = () => PR; APP.setPrices = p => { for (const k in p) if (p[k] !== '' && p[k] != null && isFinite(+p[k])) PR[k] = Math.max(0, +p[k]); savePR(); render(); };
  /* miqdor -> koʻrinish: g dan kg/t ga */
  const qty = (v, u) => u === 'g' ? (v >= 1000 ? nf(v / 1000, 1) + ' kg' : nf(Math.max(1, v)) + ' g') : u === 'kg' ? (v >= 1000 ? nf(v / 1000, 2) + ' t' : nf(v, v < 10 ? 1 : 0) + ' kg') : nf(v) + ' ' + u;
  /* narx birligi: kichik urugʻ grammi, qolgani kg yoki dona */
  const priceUnit = u => u === 'dona' ? 'dona' : u === 'g' ? 'g' : 'kg';

  function lines() {
    const S = APP.S(), CROPS = APP.CROPS, out = { seed: [], fert: {}, prep: {}, sale: {}, area: 0 }, today = APP.TODAY;
    S.rows.forEach((k, i) => {
      if (!k) return; const A = APP.AR(i); out.area += A;
      const sn = AGRO.seedNeed(k, S.len, S.ew, S.cnt[i]);
      for (const [n, q, u, note] of sn.items) out.seed.push({ i, k, n, q, u, note, plants: sn.plants, area: A, alt: sn.alt });
      const I = APP.rowInfoAt(i);
      if (I) {
        for (const e of I.F) for (const [n, gm] of e.items) { const key = n; out.fert[key] = (out.fert[key] || 0) + gm; }
        const sl = out.sale[k] || (out.sale[k] = { k, lo: 0, hi: 0, area: 0, rows: [] });
        sl.lo += I.Y.full[0]; sl.hi += I.Y.full[1]; sl.area += A; sl.rows.push(i + 1);
      }
      const a = AGRO.A[k];
      for (const id of [...a.dis, ...a.pest]) for (const pid of (AGRO.DOSE[id] || [])) {
        const P = out.prep[pid] || (out.prep[pid] = { pid, area: 0, crops: new Set(), against: new Set(), need: [] });
        P.crops.add(CROPS[k].n.toLowerCase()); P.against.add((AGRO.DIS[id] || AGRO.PEST[id]).n);
        P.need.push(AGRO.prepNeed(pid, k, A));
      }
    });
    return out;
  }
  const pin = (key, unit, val) => '<label class="pin"><input type="number" min="0" step="any" inputmode="decimal" data-pk="' + esc(key) + '" value="' + (price(key) != null ? price(key) : '') + '" placeholder="narx"><span>soʻm/' + unit + '</span></label><small class="psrc">' + srcOf(key) + '</small>';

  /* jadval tuzilishi oʻzgarmasa, faqat sonli kataklar yangilanadi: yozilayotgan maydon oʻchib ketmaydi */
  function put(el, html) {
    const t = document.createElement('div'); t.innerHTML = html;
    const sig = [...t.querySelectorAll('input')].map(i => i.dataset.pk || i.dataset.oc || i.dataset.spray).join('|');
    if (el.dataset.sig === sig && el.querySelector('table')) {
      const a = el.querySelectorAll('td.c, td.q, td small'), b = t.querySelectorAll('td.c, td.q, td small');
      if (a.length === b.length) { b.forEach((x, i) => { if (a[i].innerHTML !== x.innerHTML) a[i].innerHTML = x.innerHTML; }); const ei = t.querySelectorAll('input'); el.querySelectorAll('input').forEach((x, i) => { if (x !== document.activeElement && x.value !== ei[i].value) x.value = ei[i].value; }); return; }
    }
    el.dataset.sig = sig; el.innerHTML = html;
  }
  function render() {
    const host = $('#calc'); if (!host) return;
    const S = APP.S(), L = lines(), U = APP.UN(), oc = S.oc || {}, sprays = S.sprays || {};
    if (!L.seed.length) { host.innerHTML = '<p class="empty">Avval Tomorqa sahifasida yer oʻlchamini kiriting va ekin qoʻying: shu yerda nima va qancha olish kerakligi, xarajat va foyda chiqadi.</p>'; $('#calcsum').innerHTML = ''; return; }
    manba(); autoPrices(); let cost = 0, miss = 0, missD = 0; const rowsH = [];
    // 1. urugʻ / koʻchat
    rowsH.push('<tr class="sec"><th colspan="4">Ekish materiali</th></tr>');
    for (const x of L.seed) {
      const key = 'seed:' + x.k + ':' + x.n, pu = priceUnit(x.u), qn = x.u === 'kg' ? x.q : x.u === 'g' ? x.q : x.q, p = price(key);
      const c = p != null && p !== '' ? +p * qn : null; if (c != null) cost += c; else miss++;
      rowsH.push('<tr><td><b>' + (x.i + 1) + '-' + U + ', ' + esc(APP.CROPS[x.k].n.toLowerCase()) + '</b><small>' + nf(x.area) + ' m²' + (x.plants ? ', ' + nf(x.plants) + ' tup' : '') + '. ' + esc(x.note) + (x.alt ? '. ' + esc(x.alt) : '') + '</small></td><td class="q">' + esc(x.n) + ': <b>' + qty(x.q, x.u) + '</b></td><td>' + pin(key, pu) + '</td><td class="c">' + (c != null ? som(c) : '–') + '</td></tr>');
    }
    // 2. oʻgʻit (butun mavsum)
    const fk = Object.keys(L.fert);
    if (fk.length) rowsH.push('<tr class="sec"><th colspan="4">Oʻgʻit, butun mavsumga</th></tr>');
    for (const n of fk) {
      const kgv = L.fert[n] / 1000, key = 'fert:' + n, gong = /goʻng/.test(n), pu = gong ? 'tonna' : 'kg', qn = gong ? kgv / 1000 : kgv, p = price(key);
      const c = p != null && p !== '' ? +p * qn : null; if (c != null) cost += c; else miss++;
      rowsH.push('<tr><td><b>' + esc(n[0].toUpperCase() + n.slice(1)) + '</b><small>Ish rejasida qachon solish aytiladi</small></td><td class="q"><b>' + qty(kgv, 'kg') + '</b></td><td>' + pin(key, pu) + '</td><td class="c">' + (c != null ? som(c) : '–') + '</td></tr>');
    }
    // 3. dori (zarur boʻlsa)
    const pk = Object.keys(L.prep);
    if (pk.length) rowsH.push('<tr class="sec"><th colspan="4">Dori va himoya vositalari (kasallik chiqsa)</th></tr>');
    for (const id of pk) {
      const P = L.prep[id], PP = AGRO.PREP[id], n = sprays[id] != null ? +sprays[id] : 2, items = {};
      let Lsum = 0; for (const nd of P.need) { if (!nd) continue; Lsum += nd.L; for (const [nm, q] of nd.items) items[nm] = (items[nm] || 0) + q; }
      const parts = Object.entries(items).map(([nm, q]) => { const key = 'prep:' + nm, p = price(key), tq = q * n / 1000, c = p != null && p !== '' ? +p * tq : null; if (c != null) cost += c; else if (n) missD++; return { nm, q, key, c, tq }; });
      rowsH.push('<tr><td><b>' + esc(PP.n) + '</b><small>' + esc([...P.against].slice(0, 3).join(', ')) + ' (' + esc([...P.crops].join(', ')) + '). ' +
        (Lsum ? '1 marta sepish: ~' + nf(Lsum) + ' L eritma. ' : '') + (PP.how ? esc(PP.how) + '. ' : '') + (PP.wait ? 'Kutish muddati: ' + esc(PP.wait) + '.' : '') + '</small>' +
        '<label class="spr">Necha marta: <input type="number" min="0" max="20" step="1" data-spray="' + id + '" value="' + n + '"></label></td>' +
        '<td class="q">' + (parts.length ? parts.map(x => esc(x.nm) + ': <b>' + qty(x.q, 'g') + '</b> bir martaga, jami ' + qty(x.q * n, 'g')).join('<br>') : 'yorliqdagi meʼyor') + '</td>' +
        '<td>' + parts.map(x => pin(x.key, 'kg')).join('') + '</td><td class="c">' + (parts.some(x => x.c != null) ? som(parts.reduce((s, x) => s + (x.c || 0), 0)) : '–') + '</td></tr>');
    }
    // 4. boshqa xarajatlar (shu dalaga)
    rowsH.push('<tr class="sec"><th colspan="4">Boshqa xarajatlar (shu dala uchun, jami)</th></tr>');
    for (const [k, n, hint] of [['suv', 'Suv', 'sugʻorish puli, nasos yoki elektr'], ['ish', 'Ishchi kuchi', 'yollangan ishchilar, traktor, haydash'], ['ijara', 'Yer ijarasi', 'agar ijaraga olgan boʻlsangiz'], ['boshqa', 'Boshqa', 'tayoq, plyonka, tashish, qop']]) {
      const v = oc[k]; if (v) cost += +v;
      rowsH.push('<tr><td><b>' + n + '</b><small>' + hint + '</small></td><td></td><td><label class="pin"><input type="number" min="0" step="any" inputmode="decimal" data-oc="' + k + '" value="' + (v != null ? v : '') + '" placeholder="0"><span>soʻm</span></label></td><td class="c">' + (v ? som(+v) : '–') + '</td></tr>');
    }
    put(host, '<div class="scroll"><table class="ctab2"><thead><tr><th>Nima uchun</th><th>Qancha kerak</th><th>Narxi</th><th>Xarajat</th></tr></thead><tbody>' + rowsH.join('') + '</tbody></table></div>');
    // daromad
    let lo = 0, hi = 0, kgLo = 0, kgHi = 0, smiss = 0; const sh = [];
    for (const k in L.sale) {
      const x = L.sale[k], key = 'sale:' + k, p = price(key); kgLo += x.lo; kgHi += x.hi;
      if (p != null && p !== '') { lo += x.lo * p; hi += x.hi * p; } else smiss++;
      sh.push('<tr><td><b>' + esc(APP.CROPS[k].n) + '</b><small>' + x.rows.join(', ') + '-' + U + ', ' + nf(x.area) + ' m²</small></td><td class="q">Hosil: <b>' + AGRO.kgr(x.lo, x.hi) + ' kg</b><small>' + (x.area >= 100 ? 'sotixiga ' + AGRO.kgr(x.lo / x.area * 100, x.hi / x.area * 100) + ' kg' : '') + '</small></td><td>' + pin(key, 'kg') + '</td><td class="c">' + (p ? som(x.lo * p) + ' – ' + som(x.hi * p) : '–') + '</td></tr>');
    }
    put($('#sale'), '<div class="scroll"><table class="ctab2"><thead><tr><th>Ekin</th><th>Kutilayotgan hosil</th><th>Sotish narxi</th><th>Daromad</th></tr></thead><tbody>' + sh.join('') + '</tbody></table></div>');
    const A = L.area, ready = !miss && !missD && !smiss, can = lo > 0 && !miss && !smiss; // urugʻ va oʻgʻit narxisiz foyda koʻrsatilmaydi: yolgʻon katta chiqadi
    const pl = lo - cost, ph = hi - cost, roi = v => cost > 0 ? nf(v / cost * 100) + '%' : '–';
    $('#calcsum').innerHTML =
      '<div class="kp"><span>Jami xarajat</span><b>' + (cost || !miss ? som(cost) : '–') + '</b><small>' + (miss + missD ? miss + missD + ' ta narx kiritilmagan' : 'hamma narx kiritilgan') + '</small></div>' +
      '<div class="kp"><span>Daromad</span><b>' + (lo ? som(lo) + ' – ' + som(hi) : '–') + '</b><small>' + (smiss ? 'sotish narxini kiriting' : 'hosil ' + AGRO.kgr(kgLo, kgHi) + ' kg') + '</small></div>' +
      '<div class="kp ' + (can ? (pl >= 0 ? 'ok' : 'bad') : '') + '"><span>Sof foyda</span><b>' + (can ? som(pl) + ' – ' + som(ph) : '–') + '</b><small>' + (!can ? 'urugʻ va oʻgʻit narxini yozing' : A >= 100 ? 'sotixiga ' + som(pl / A * 100) + ' – ' + som(ph / A * 100) : '') + '</small></div>' +
      '<div class="kp"><span>Rentabellik</span><b>' + (can ? roi(pl) + ' – ' + roi(ph) : '–') + '</b><small>' + (can && kgLo && cost ? 'tannarx: 1 kg ~' + som(cost / ((kgLo + kgHi) / 2)) : 'foyda ÷ xarajat') + '</small></div>' +
      '<p class="cnote">' + (ready ? 'Hisob jadvaldagi narxlar va oʻrtacha hosil boʻyicha. ' : 'Boʻsh narxlar hisobga kirmaydi: hamma narxni kiritsangiz natija toʻliq boʻladi. ') + (oc.suv || oc.ish || oc.ijara ? '' : 'Suv, ishchi kuchi va ijara hali yozilmagan, ular xarajatga qoʻshilmagan. ') + 'Hosil ob-havo, nav va parvarishga qarab farq qiladi: kam hosilli holat (chap son) bilan ham foyda qolsa, reja ishonchli.</p>';
  }
  document.addEventListener('change', e => {
    const t = e.target, S = APP.S();
    if (t.dataset.pk) { const v = t.value.replace(',', '.'); if (v === '') delete PR[t.dataset.pk]; else PR[t.dataset.pk] = Math.max(0, +v); savePR(); render(); }
    else if (t.dataset.oc) { S.oc = S.oc || {}; const v = t.value.replace(',', '.'); if (v === '') delete S.oc[t.dataset.oc]; else S.oc[t.dataset.oc] = Math.max(0, +v); APP.save(); render(); }
    else if (t.dataset.spray) { S.sprays = S.sprays || {}; S.sprays[t.dataset.spray] = Math.max(0, Math.min(20, Math.round(+t.value) || 0)); APP.save(); render(); }
  });
  APP.renderCalc = render;
})();
