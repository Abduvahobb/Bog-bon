/* Bogʻbon AI yordamchi.
   Internet boʻlsa va BOGBON_AI_URL sozlangan boʻlsa: savol (va rasm) AI serverga (Gemini) boradi (tools/ai-worker).
   Aks holda telefonning oʻzidagi maʼlumotlar bazasi javob beradi: ekinlar, kasalliklar, dorilar meʼyori,
   urugʻ va koʻchat soni, ekish vaqti, oʻgʻit, ob-havo. Rasmni internetsiz faqat ranglar boʻyicha tahlil qiladi. */
(function () {
  'use strict';
  const APP = window.APP, AGRO = window.AGRO;
  if (!APP || !AGRO) return;
  const $ = s => document.querySelector(s);
  const log = $('#ailog'), form = $('#aiform'), txt = $('#aitxt'), file = $('#aifile'), prev = $('#aiprev'), stat = $('#aistat');
  if (!log || !form) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = (v, d) => { const x = d ? Math.round(v * 10 ** d) / 10 ** d : Math.round(v); return x.toLocaleString('ru-RU').replace(/\u00a0/g, ' ').replace('.', ','); };
  const sot = m2 => m2 >= 10000 ? nf(m2 / 10000, 2) + ' ga' : nf(m2 / 100, m2 < 1000 ? 1 : 0) + ' sotix';
  const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const dstr = d => d.getDate() + '-' + MON[d.getMonth()];
  const KEY = 'bogbon.chat';
  const url = () => (window.BOGBON_AI_URL || '').trim();
  const online = () => !!url() && navigator.onLine !== false;

  /* ---------- matnni solishtirish ---------- */
  const norm = s => String(s || '').toLowerCase().replace(/[ʻʼ'`’‘]/g, '').replace(/[^a-z0-9а-яё\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const stems = s => new Set(norm(s).split(' ').filter(w => w.length >= 3).map(w => w.slice(0, 6)));
  const has = (t, re) => re.test(t);
  const SYN = { pomidor: 'pomidor tomat помидор', kartoshka: 'kartoshka kartos kartof картош', bodring: 'bodring ogurets огур', qalampir: 'qalampir murch bolgar перец', piyoz: 'piyoz пияз лук',
    sarimsoq: 'sarimsoq чеснок', sabzi: 'sabzi морков', karam: 'karam капуст', lavlagi: 'lavlagi свекл', makka: 'makka makkajoxori jo xori кукуруз', tarvuz: 'tarvuz арбуз', qovoq: 'qovoq тыкв' };
  function cropsIn(t) {
    const out = [];
    for (const k of Object.keys(APP.CROPS)) { const words = norm((SYN[k] || k) + ' ' + APP.CROPS[k].n).split(' '); if (words.some(w => w.length >= 4 && t.includes(w.slice(0, Math.min(6, w.length))))) out.push(k); }
    return out;
  }
  /* matndagi maydon: "2 sotix", "1,5 ga", "300 m2" */
  function areaIn(t) {
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*(gektar|ga|sotix|sotik|sotih|m2|kv|metr kv)\b/);
    if (!m) return 0; const v = parseFloat(m[1].replace(',', '.'));
    return /^(gektar|ga)$/.test(m[2]) ? v * 10000 : /^sot/.test(m[2]) ? v * 100 : v;
  }
  /* rejadagi shu ekin maydoni */
  function planArea(k) { const S = APP.S(); let a = 0; S.rows.forEach((r, i) => { if (r === k) a += APP.AR(i); }); return a; }
  const BOOST = [[/oq (gubor|un|qatlam)|unsimon|un shudring/, ['unsh', 'pero']], [/qongiz|chipor|yol yol/, ['kolorado']], [/shira|bit\b|yopishqoq/, ['shira']],
    [/kana|orgimchak|ingichka tor/, ['kana']], [/qurt|kemir|teshik/, ['kosak', 'tunlam', 'karamk', 'simqurt']], [/oq kapalak|oqqanot|mayda oq/, ['oqqanot']],
    [/qongir|qora dog|dog/, ['fito', 'alter', 'antr', 'tserk']], [/sol(ib|di|moqda|ish)|qurib/, ['fuz']], [/zang/, ['zang']], [/chirib|shilliq|hid/, ['karamb']],
    [/ildiz bogzi|qora oyoq|nihol yiqil/, ['qoraoyoq']], [/pashsha/, ['piyozp', 'sabzip']], [/trips|kumushrang/, ['trips']]];
  function diagnose(t, ks) {
    const us = stems(t), out = [];
    const pool = (ks.length ? ks : Object.keys(APP.CROPS)).flatMap(k => [...AGRO.A[k].dis.map(id => ['dis', id, k]), ...AGRO.A[k].pest.map(id => ['pest', id, k])]);
    const seen = new Map();
    for (const [ty, id, k] of pool) {
      const X = (ty === 'dis' ? AGRO.DIS : AGRO.PEST)[id]; if (!X) continue;
      const doc = stems(X.n + ' ' + X.sign); let sc = 0;
      for (const s of us) if (doc.has(s)) sc += 1;
      if (norm(X.n).split(' ').some(w => w.length >= 5 && t.includes(w.slice(0, 6)))) sc += 4;
      for (const [re, ids] of BOOST) if (re.test(t) && ids.includes(id)) sc += 2.5;
      if (ks.length) sc += .3;
      const o = seen.get(id); if (!o || o.sc < sc) seen.set(id, { ty, id, k, X, sc });
    }
    for (const o of seen.values()) if (o.sc >= 2) out.push(o);
    if (!out.length && ks.length) { const best = [...seen.values()].sort((a, b) => b.sc - a.sc)[0]; if (best && best.sc >= 1.3) out.push(best); }
    return out.sort((a, b) => b.sc - a.sc).slice(0, 2);
  }
  function doseFor(id, k, area) {
    const ids = AGRO.DOSE[id] || []; if (!ids.length) return '';
    return ids.slice(0, 2).map(pid => {
      const N = AGRO.prepNeed(pid, k, area); if (!N) return '';
      const P = N.P;
      const it = N.items.length ? N.items.map(([n, q]) => n + ' <b>' + AGRO.g(q) + '</b>').join(' + ') : '';
      return '<li><b>' + esc(P.n) + '</b>: ' + (N.L ? nf(N.L, N.L < 10 ? 1 : 0) + ' L eritma' + (it ? ', unga ' : '') : '') + it + (P.how ? (it || N.L ? '. ' : '') + esc(P.how[0].toUpperCase() + P.how.slice(1)) : '') + (P.wait ? '. Hosilgacha kutish: ' + esc(P.wait) : '') + '.</li>';
    }).join('');
  }

  /* ---------- internetsiz javoblar ---------- */
  const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const qbtn = (q, l) => '<button type="button" data-q="' + esc(q) + '">' + esc(l || q) + '</button>';
  function myCrops() { const S = APP.S(); return [...new Set(S.rows.filter(Boolean))]; }
  function rowsOf(k) { return APP.S().rows.map((x, i) => x === k ? i + 1 : 0).filter(Boolean); }
  function suggest(ks) {
    const my = ks && ks.length ? ks : myCrops(), out = [];
    for (const k of my.slice(0, 2)) { const n = APP.CROPS[k].n.toLowerCase(); out.push(qbtn(n + ' qachon ekiladi'), qbtn(n + 'ga qanday oʻgʻit'), qbtn(n + ' kasalliklari')); }
    out.push(qbtn('bugun nima qilay'), qbtn('ob-havo, sovuq boʻladimi'));
    return '<div class="aiwiz">' + out.slice(0, 7).join('') + '</div>';
  }
  function todayTasks() {
    let tasks = []; try { tasks = (APP.workCtx(0).tasks || []).filter(x => x.kind !== 'oy'); } catch (e) { }
    return tasks;
  }
  /* bilimlar bazasidan qidiruv: kasallik, zararkunanda, dori, ekin maslahati */
  function smart(q, t, ks) {
    // salomlashish va rahmat: tomorqangiz haqida qisqa holat
    if (/^(salom|assalom|asalom|salam|hayrli|xayrli|qalay|qalesan|qalaysiz|privet|hello|hi)\b/.test(t) && t.split(' ').length <= 4) {
      const my = myCrops(), tk = todayTasks();
      return 'Assalomu alaykum! ' + (my.length ? 'Tomorqangizda: ' + my.map(k => APP.CROPS[k].n.toLowerCase() + ' (' + rowsOf(k).join(', ') + '-' + APP.UN() + ')').join(', ') + '. ' : 'Hali tomorqangizga ekin qoʻymagansiz: <a href="#tomorqa">Tomorqa</a> sahifasida qoʻshing. ') +
        (tk.length ? '<br><b>Bugun ' + tk.length + ' ta ish bor:</b> ' + esc(strip(tk[0].title)) + (tk.length > 1 ? ' va boshqalar.' : '.') : '<br>Bugun shoshilinch ish yoʻq.') + '<br>Nima haqida soʻraysiz?' + suggest(ks);
    }
    if (/^(rahmat|raxmat|tashakkur|spasibo|katta rahmat)/.test(t)) return 'Arzimaydi! Yana savol boʻlsa yozing. Hosilingiz moʻl boʻlsin.';
    // bugun / ertaga nima qilish kerak
    if (/(bugun|ertaga|hozir).*(nima|ish|qil)/.test(t) || (/^(nima qil(ay|ish|amiz)|ishlar)/.test(t) && t.split(' ').length <= 4)) {
      const j = /ertaga/.test(t) ? 1 : 0; let tk = []; try { tk = APP.workCtx(j).tasks || []; } catch (e) { }
      if (!tk.length) return (j ? 'Ertaga' : 'Bugun') + ' rejangizda ish yoʻq. <a href="#ishlar">Ish rejasi</a>';
      return '<b>' + (j ? 'Ertaga' : 'Bugun') + ' qilinadigan ishlar:</b><ul>' + tk.slice(0, 6).map(x => '<li>' + (x.t ? esc(x.t) + ' ' : '') + '<b>' + esc(strip(x.title)) + '</b>' + (x.text ? ': ' + esc(strip(x.text)).slice(0, 220) : '') + '</li>').join('') + '</ul><a href="#ishlar">Toʻliq ish rejasi</a>';
    }
    // dori nomi
    for (const id in AGRO.PREP) { const P = AGRO.PREP[id], w = norm(P.n + ' ' + P.items.map(x => x[0]).join(' ')).split(' ').filter(x => x.length >= 4 && !/suyuq|eritma/.test(x));
      if (w.some(x => t.includes(x.slice(0, 5)))) return '<div class="aicard"><b>' + esc(P.n) + '</b><p>10 L suvga: ' + P.items.map(([n, g]) => esc(n) + ' <b>' + nf(g) + ' g</b>').join(', ') + '.</p>' + (P.how ? '<p>Tayyorlash: ' + esc(P.how) + '.</p>' : '') + (P.wait ? '<p>Hosildan oldin kutish: ' + esc(P.wait) + '.</p>' : '') + '<p>Qoʻlqop va niqob taqing, shamolsiz paytda seping.</p></div>'; }
    // kasallik va zararkunanda: nomi yoki belgisi boʻyicha eng mosi
    const qs = stems(q); if (!qs.size) return '';
    const sc = txt => { const ws = stems(txt); let n = 0; for (const w of qs) if (ws.has(w)) n++; return n; };
    const all = [...Object.entries(AGRO.DIS).map(([id, X]) => ({ id, X, ty: 'kasallik' })), ...Object.entries(AGRO.PEST).map(([id, X]) => ({ id, X, ty: 'zararkunanda' }))]
      .map(o => ({ ...o, s: sc(o.X.n) * 3 + sc(o.X.sign) + sc(o.X.prev || '') * .5 })).filter(o => o.s >= 2).sort((a, b) => b.s - a.s);
    if (all.length) return all.slice(0, 2).map(o => '<div class="aicard"><b>' + esc(o.X.n) + '</b> <small>' + o.ty + '</small><p>Belgisi: ' + esc(o.X.sign) + '.</p><p>Nima qilish: ' + esc(o.X.treat) + '.</p>' + (o.X.prev ? '<p>Oldini olish: ' + esc(o.X.prev) + '.</p>' : '') + '</div>').join('');
    // tushunilmadi: halol javob va oʻz ekinlariga mos tugmalar
    return 'Bu savolni internetsiz yaxshi tushunmadim. Ekin nomini va nima boʻlganini qisqa yozing (masalan «pomidor bargi sargʻaydi») yoki tugmani bosing:' + suggest(ks);
  }
  function answer(q) {
    const t = norm(q), ks = cropsIn(t), A0 = areaIn(t), S = APP.S(), U = APP.UN();
    const cropArea = k => A0 || planArea(k) || 100;
    const areaNote = k => A0 ? '' : planArea(k) ? ' (rejangizdagi ' + sot(planArea(k)) + ')' : ' (1 sotix uchun; maydonni yozsangiz, masalan «3 sotix», shunga hisoblayman)';
    const R = [];
    const seedQ = has(t, /necha|qancha|nechta|miqdor/) && has(t, /kochat|urug|nihol|ekish|ekaman|eksam|tuganak|kerak/);
    const whenQ = has(t, /qachon|vaqt|muddat|payt/) && has(t, /ek(ish|aman|sa|ay)|ekil/);
    const fertQ = has(t, /ogit|selitra|karbamid|superfosfat|kaliy|gong|oziqlan/);
    const sickQ = has(t, /kasal|dori|davol|zararkunanda|hasharot|qurt|dog|sargay|qongiz|shira|kana|gubor|chiri|sol(ib|di|moqda|ish|gan)|qurib|teshik|kemir|bit\b|kapalak|pashsha|chipor/);
    const wxQ = has(t, /ob havo|havo|sovuq|qor|yomgir|issiq|jazirama|shamol|harorat/);
    const harvQ = has(t, /hosil|pish|yigish|terish/);
    const moneyQ = has(t, /foyda|daromad|xarajat|narx|pul|iqtisod|samarador|rentab/);
    const whatQ = has(t, /nima ek|qayerga|qaysi ekin|nimani ek/);
    const waterQ = has(t, /sugor|suv\b|litr/);

    if (sickQ) {
      const D = diagnose(t, ks);
      if (D.length) {
        R.push('Belgilarga qarab ehtimoli kattasi:' + (D.length > 1 ? ' (2 ta variant)' : ''));
        for (const d of D) {
          const k = ks[0] || d.k, ar = cropArea(k);
          R.push('<div class="aicard"><b>' + esc(d.X.n) + '</b> <small>' + (d.ty === 'dis' ? 'kasallik' : 'zararkunanda') + '</small><p>Belgisi: ' + esc(d.X.sign) + '.</p><p>Nima qilish: ' + esc(d.X.treat) + '.</p>' +
            (doseFor(d.id, k, ar) ? '<p>Dori miqdori, ' + esc(APP.CROPS[k].n.toLowerCase()) + ', ' + sot(ar) + areaNote(k) + ', bir marta sepishga:</p><ul>' + doseFor(d.id, k, ar) + '</ul>' : '') +
            (d.X.prev ? '<p>Oldini olish: ' + esc(d.X.prev) + '.</p>' : '') + '</div>');
        }
        R.push('<small>Aniq bilish uchun barg ustidan va ostidan yaqin rasm yuboring. Dorini shamolsiz paytda, qoʻlqop va niqob bilan seping.</small>');
      } else if (ks.length) { const k = ks[0], a = AGRO.A[k], nm = APP.CROPS[k].n;
        R.push('<b>' + esc(nm) + '</b>da bu belgi kam uchraydi. ' + esc(nm) + 'ning asosiy kasallik va zararkunandalari, qaysi biriga oʻxshaydi?<div class="aiwiz">' +
          [...a.dis.map(id => AGRO.DIS[id]), ...a.pest.map(id => AGRO.PEST[id])].filter(Boolean).map(X => '<button type="button" data-q="' + esc(nm + ' ' + X.n) + '">' + esc(X.n) + '</button>').join('') + '</div>' +
          '<small>Agar hech biri oʻxshamasa: koʻpincha sabab sugʻorish (koʻp yoki kam), oʻgʻit yetishmasligi yoki sovuq urishi boʻladi. «Ekinim oʻsmayapti» yordamchisi Hosil sahifasida.</small>'); }
      else R.push('Belgini aniqroq yozing: qaysi ekin, bargmi yoki mevami, rangi qanday (sariq, qoʻngʻir, oq gʻubor), hasharot koʻrindimi. Yoki pastdagi tugmalardan tanlang yoki rasm yuboring.');
    }
    if (seedQ && ks.length) {
      for (const k of ks) {
        const ar = cropArea(k), sn = AGRO.seedNeed(k, ar / (S.ew || .7), S.ew || .7, 1), sd = AGRO.SEED[k];
        R.push('<div class="aicard"><b>' + esc(APP.CROPS[k].n) + ', ' + sot(ar) + '</b>' + areaNote(k) + '<ul>' + sn.items.map(([n, qv, u, note]) => '<li>' + esc(n) + ': <b>' + (u === 'g' ? AGRO.g(qv) : u === 'kg' ? nf(qv, qv < 10 ? 1 : 0) + ' kg' : nf(qv) + ' ' + u) + '</b>' + (note ? ' — ' + esc(note) : '') + '</li>').join('') + '</ul>' +
          '<p>Tuplar orasi ' + nf(sd.inrow * 100) + ' sm' + (sd.lines > 1 ? ', egatda ' + sd.lines + ' qator' : '') + ', egat eni ' + nf((S.ew || .7) * 100) + ' sm. Jami taxminan ' + nf(sn.plants) + ' tup.</p>' + (sn.alt ? '<p>' + esc(sn.alt) + '</p>' : '') + '</div>');
      }
    }
    if (whenQ && ks.length && APP.windows) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      for (const k of ks) { const w = APP.windows(k, today)[0]; const c = APP.CROPS[k];
        R.push('<b>' + esc(c.n) + '</b>: ' + (w ? (w.wait ? 'ochiq yerga ' + dstr(w.a) + ' – ' + dstr(w.b) + ' oraligʻida (' + w.wait + ' kundan keyin)' : 'hozir ekish mumkin, ' + dstr(w.b) + ' gacha') : 'ekish oynasi topilmadi') +
          '. ' + c.win.map(x => x[2] + ': ' + MON[Math.floor(x[0])] + ' – ' + MON[Math.floor(x[1])]).join('; ') + '. Tunda harorat ' + c.tmin + '° dan past tushmasin.'); }
    }
    if (fertQ) {
      const rows = S.rows.map((k, i) => k && (!ks.length || ks.includes(k)) ? { i, k, I: APP.rowInfoAt(i) } : null).filter(o => o && o.I);
      const ev = rows.flatMap(o => o.I.F.filter(e => e.dn >= APP.TODAY - 1).slice(0, 2).map(e => ({ o, e }))).sort((a, b) => a.e.dn - b.e.dn).slice(0, 5);
      if (ev.length) R.push('Rejangiz boʻyicha yaqin oʻgʻitlar:<ul>' + ev.map(({ o, e }) => '<li><b>' + AGRO.fd(e.dn) + '</b>, ' + (o.i + 1) + '-' + U + ' (' + esc(APP.CROPS[o.k].n.toLowerCase()) + '): ' + esc(e.name) + ' — ' + esc(AGRO.fertText(e)) + '. ' + esc(e.note[0].toUpperCase() + e.note.slice(1)) + '.</li>').join('') + '</ul>Butun mavsumga kerak boʻladigan oʻgʻit Hisob sahifasida.');
      else if (ks.length) { const k = ks[0], a = AGRO.A[k], ar = cropArea(k);
        R.push('<b>' + esc(APP.CROPS[k].n) + '</b>, ' + sot(ar) + areaNote(k) + ':<ul>' + a.fert.map(f => '<li>' + esc(f[1]) + ' (' + esc(f[2]) + '): ' + f[3].map(([n, gm]) => esc(n) + ' <b>' + AGRO.g(gm * ar) + '</b>').join(', ') + '</li>').join('') + '</ul>'); }
      else R.push('Qaysi ekin uchun? Masalan: «pomidorga qanday oʻgʻit, 2 sotix».');
    }
    if (wxQ && APP.V && APP.V.length) {
      const V = APP.V.slice(0, 7), cold = V.filter(f => f.tn <= 2), hot = V.filter(f => f.tx >= 35), wet = V.filter(f => f.pr >= 3);
      R.push('Keyingi 7 kun: ' + V.map(f => dstr(f.d) + ' ' + Math.round(f.tn) + '…' + Math.round(f.tx) + '°' + (f.pr >= 1 ? ', ' + nf(f.pr, 1) + ' mm' : '')).join('; ') + '.' +
        (cold.length ? ' <b>Sovuq xavfi</b>: ' + cold.map(f => dstr(f.d)).join(', ') + ' — nozik ekinlarni yoping.' : '') + (hot.length ? ' <b>Jazirama</b>: ' + hot.map(f => dstr(f.d)).join(', ') + '.' : '') + (wet.length ? ' Yomgʻir: ' + wet.map(f => dstr(f.d)).join(', ') + ' — oldidan dori sepmang.' : ''));
    }
    if (harvQ) {
      const rows = S.rows.map((k, i) => k && (!ks.length || ks.includes(k)) ? { i, k, I: APP.rowInfoAt(i) } : null).filter(o => o && o.I);
      if (rows.length) R.push('<ul>' + rows.slice(0, 8).map(o => '<li>' + (o.i + 1) + '-' + U + ', ' + esc(APP.CROPS[o.k].n.toLowerCase()) + ': ' + esc(AGRO.harvestText(o.I, APP.TODAY)) + '</li>').join('') + '</ul>');
    }
    if (moneyQ) { const s = $('#calcsum'); R.push('Xarajat, daromad va foyda Hisob sahifasida hisoblanadi: sotish narxi rasmiy bozor maʼlumotidan olinadi, urugʻ va dori narxini oʻzingiz yozasiz.' + (s && s.innerText.trim() ? '<br><small>' + esc(s.innerText.replace(/\s+/g, ' ').slice(0, 260)) + '</small>' : '') + ' <a href="#hisob">Hisobni ochish</a>'); }
    if (whatQ) R.push('Tomorqa sahifasidagi «Qayerga nima ekishni maslahat ber» tugmasi har bir boʻlak uchun almashlab ekish va mavsumga qarab ekin tanlaydi. <a href="#tomorqa">Tomorqaga oʻtish</a>');
    if (waterQ && !R.length) R.push('Har bir egatga necha litr suv kerakligi Bugun sahifasida, ob-havo va ekin bosqichiga qarab hisoblangan. ' + (ks[0] ? esc(APP.CROPS[ks[0]].tip) : '') + ' <a href="#bugun">Bugunni ochish</a>');
    if (!R.length && ks.length) { const k = ks[0], c = APP.CROPS[k], sd = AGRO.SEED[k];
      R.push('<b>' + esc(c.n) + '</b>: ' + esc(c.tip) + ' Tuplar orasi ' + nf(sd.inrow * 100) + ' sm. Sovuqqa chidami: ' + c.frost + '°. Soʻrashingiz mumkin: «' + c.n.toLowerCase() + ' 2 sotixga nechta koʻchat», «' + c.n.toLowerCase() + ' qachon ekiladi», «' + c.n.toLowerCase() + ' bargi sargʻaydi».'); }
    if (!R.length) { const x = smart(q, t, ks); if (x) R.push(x); }
    if (!R.length) R.push('Men tomorqa boʻyicha yordam beraman. Masalan soʻrang:<ul><li>«1 gektar kartoshkaga qancha urugʻ kerak»</li><li>«pomidor bargida qoʻngʻir dogʻ, nima sepay»</li><li>«bodring qachon ekiladi»</li><li>«ob-havo, sovuq boʻladimi»</li><li>«oʻgʻit qachon solaman»</li></ul>');
    return R.join('<br>');
  }

  /* ---------- rasm: kichraytirish va ranglar tahlili ---------- */
  let img = null; // {media_type, data, url, colors}
  // rasm (Image yoki ImageBitmap) -> 1024 px JPEG + ranglar. Kanvas ishlamasa ham rasm qabul qilinadi.
  function fromBitmap(im, w0, h0, src) {
    try {
      const s = Math.min(1, 1024 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, w, h);
      const u = cv.toDataURL('image/jpeg', .85);
      let c = null; try { c = colors(g, w, h); } catch (e) { }
      return { media_type: 'image/jpeg', data: u.split(',')[1], url: u, colors: c };
    } catch (e) {
      if (src && /^data:image\/jpeg;base64,/.test(src)) return { media_type: 'image/jpeg', data: src.split(',')[1], url: src, colors: null };
      throw new Error('kanvas');
    }
  }
  function loadSrc(src) {
    return new Promise((res, rej) => {
      const im = new Image(); im.onerror = () => rej(new Error('format'));
      im.onload = () => { try { res(fromBitmap(im, im.naturalWidth, im.naturalHeight, src)); } catch (e) { rej(e); } };
      im.src = src;
    });
  }
  async function loadImage(f) {
    if (f.type && !/^image\//.test(f.type)) throw new Error('turi: ' + f.type);
    const u = URL.createObjectURL(f);
    try { return await loadSrc(u); }
    catch (e) {
      if (window.createImageBitmap) {
        try { const bm = await createImageBitmap(f); return fromBitmap(bm, bm.width, bm.height); } catch (x) { }
      }
      if (/hei[cf]/i.test(f.type + f.name)) throw new Error('HEIC');
      throw e;
    } finally { URL.revokeObjectURL(u); }
  }
  const PHOTO_ERR = 'Bu rasm ochilmadi. Boshqa rasm tanlang (JPG yoki PNG) yoki qayta suratga oling.' + (window.BOGBON_VER ? ' [v' + BOGBON_VER + ']' : '');
  function showImg(x) {
    img = x;
    prev.innerHTML = (x.url ? '<img src="' + x.url + '" alt="Tanlangan rasm">' : '<b class="aiph" aria-hidden="true">📷</b>') + '<span>Rasm tayyor. Endi <b>Yuborish</b> ni bosing.</span><button type="button" id="aiprx" aria-label="Rasmni olib tashlash">×</button>';
    prev.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function colors(g, w, h) {
    const d = g.getImageData(0, 0, w, h).data; let n = 0, gr = 0, ye = 0, br = 0, wh = 0, bk = 0;
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], G = d[i + 1], b = d[i + 2], mx = Math.max(r, G, b), mn = Math.min(r, G, b), s = mx ? (mx - mn) / mx : 0; n++;
      if (mx > 200 && s < .15) wh++; else if (mx < 50) bk++;
      else if (G > r * 1.05 && G > b * 1.1 && s > .2) gr++;
      else if (r > 150 && G > 120 && b < G * .7 && s > .3) ye++;
      else if (r > G && G > b && mx < 170 && s > .25) br++;
    }
    const p = x => Math.round(x / n * 100);
    return { green: p(gr), yellow: p(ye), brown: p(br), white: p(wh), dark: p(bk) };
  }
  /* internetsiz rasm: ranglar + 2 qadamli tanlov (ekin -> belgi), natijada aniq tashxis va dori meʼyori */
  const SYM = [['brown', 'Qoʻngʻir dogʻ', 'bargida qoʻngʻir dogʻ'], ['white', 'Oq gʻubor', 'bargida oq gʻubor, un sepilgandek'], ['yellow', 'Sargʻayish', 'barglari sargʻaymoqda'],
    ['', 'Kemirilgan, teshik', 'barglari kemirilgan, teshik, qurt'], ['', 'Mayda hasharot', 'barg ostida mayda hasharot, shira'], ['', 'Soʻlish', 'soʻlib qolyapti'],
    ['brown', 'Mevada dogʻ, chirish', 'mevasida qoʻngʻir dogʻ, chirish'], ['', 'Qoʻngʻiz', 'qoʻngʻiz va qizgʻish lichinka']];
  function symButtons(k, c) {
    const nm = APP.CROPS[k].n, ord = SYM.slice().sort((a, b) => ((c && b[0] && c[b[0]] >= 5) ? 1 : 0) - ((c && a[0] && c[a[0]] >= 5) ? 1 : 0));
    return '<p><b>' + esc(nm) + '</b>: rasmdagi belgi qaysi biriga oʻxshaydi?</p><div class="aiwiz">' + ord.map(x => '<button type="button" data-q="' + esc(nm + ' ' + x[2]) + '">' + esc(x[1]) + '</button>').join('') + '</div>';
  }
  function cropButtons(c) {
    const S = APP.S(), mine = [...new Set(S.rows.filter(Boolean))], all = mine.concat(Object.keys(APP.CROPS).filter(k => !mine.includes(k)));
    return '<p>Bu qaysi ekin?</p><div class="aiwiz">' + all.map(k => '<button type="button" data-wiz="' + k + '" data-c="' + esc(JSON.stringify(c)) + '">' + esc(APP.CROPS[k].n) + '</button>').join('') + '</div>';
  }
  function photoOffline(c, q) {
    const t = norm(q), ks = cropsIn(t);
    if (q && (has(t, /dog|gubor|sargay|kemir|teshik|hasharot|shira|sol|chiri|qongiz|qurt|kana/))) return answer(q);
    const hints = [];
    if (!c) hints.push('rasm qabul qilindi');
    else if (c.green + c.yellow + c.brown < 15) hints.push('rasmda oʻsimlik kam koʻrinyapti: bargni yaqindan, kunduzgi yorugʻda oling');
    else {
      if (c.white >= 8 && c.green >= 20) hints.push('oq qism bor: un-shudring yoki oqqanot boʻlishi mumkin');
      if (c.brown >= 5) hints.push('qoʻngʻir dogʻlar bor: fitoftoroz, alternarioz yoki kuyish boʻlishi mumkin');
      if (c.yellow >= 15) hints.push('sargʻayish bor: azot yetishmasligi, ortiqcha suv, shira yoki kana');
      if (!hints.length) hints.push('barg asosan yashil, katta dogʻ koʻrinmadi');
    }
    const h = hints.join('; ');
    return (c ? '<b>Rasmda:</b> ' + h.charAt(0).toUpperCase() + h.slice(1) + '.' : '<b>Rasm qabul qilindi.</b>') +
      '<br>Aniq aytishim uchun ' + (ks[0] ? 'bitta savolga' : '2 ta savolga') + ' javob bering (tugmani bosing):' + (ks[0] ? symButtons(ks[0], c) : cropButtons(c));
  }

  /* ---------- chat ---------- */
  let H = []; try { H = JSON.parse(localStorage.getItem(KEY) || '[]').slice(-30); } catch (e) { H = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(H.slice(-30))); } catch (e) {} };
  const LANG = () => window.I18N ? I18N.lang() : 'uz';
  function bubble(m) {
    const d = document.createElement('div'); d.className = 'aim ' + (m.role === 'user' ? 'me' : 'ai') + (m.off ? ' off' : '');
    d.innerHTML = (m.img ? '<img src="' + m.img + '" alt="Yuborilgan rasm">' : '') + (m.role === 'user' || (!m.off && /ru|en/.test(LANG())) ? '<div data-noi18n>' : '<div>') + (m.role === 'user' ? esc(m.text).replace(/\n/g, '<br>') : m.html || esc(m.text).replace(/\n/g, '<br>')) + '</div>' +
      (m.role !== 'user' ? '<small class="aisrc">' + (m.off ? 'Internetsiz javob' : 'AI javobi') + '</small>' : '');
    if (m.role !== 'user' && !/aidots/.test(m.html || '')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'aispk'; b.innerHTML = SPK + '<span>Tinglash</span>'; b.onclick = () => speak(d, b); d.appendChild(b); }
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function md(s) { // AI matnini xavfsiz HTML ga: **qalin**, roʻyxat, qator
    return esc(s).split(/\n{2,}/).map(p => {
      const L = p.split('\n');
      if (L.every(l => /^\s*([-•*]|\d+[.)])\s+/.test(l))) return '<ul>' + L.map(l => '<li>' + l.replace(/^\s*([-•*]|\d+[.)])\s+/, '') + '</li>').join('') + '</ul>';
      return '<p>' + L.join('<br>') + '</p>';
    }).join('').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+\s*/gm, '');
  }
  function context() {
    const S = APP.S(), city = $('#city'), U = APP.UN(), lines = [];
    lines.push('Bugun: ' + dstr(new Date()) + '. Joy: ' + (city && city.selectedOptions[0] ? city.selectedOptions[0].textContent : '?') + '.');
    const tot = S.rows.reduce((s, k, i) => s + (k ? APP.AR(i) : 0), 0);
    lines.push('Dala: egat uzunligi ' + S.len + ' m, eni ' + nf((S.ew || .7) * 100) + ' sm, ekilgan maydon ' + sot(tot) + '.');
    S.rows.forEach((k, i) => { if (!k) return; const I = APP.rowInfoAt(i);
      lines.push((i + 1) + '-' + U + ': ' + APP.CROPS[k].n + ', ' + sot(APP.AR(i)) + (I ? ', ' + AGRO.statusText(I, APP.CROPS[k]) : '')); });
    if (APP.V && APP.V.length) lines.push('Ob-havo 7 kun: ' + APP.V.slice(0, 7).map(f => dstr(f.d) + ' ' + Math.round(f.tn) + '…' + Math.round(f.tx) + '°' + (f.pr >= 1 ? ' ' + nf(f.pr, 1) + 'mm' : '')).join('; '));
    if (APP.soilT) { const t = APP.soilT(0); if (t) lines.push('Tuproq harorati (6 sm, 3 kun oʻrtacha): ' + nf(t.t, 1) + '°' + (t.est ? ' (taxmin)' : '') + '.'); }
    /* tasdiqlangan meʼyorlar: AI dozani shu roʻyxatdan oladi */
    lines.push('Tasdiqlangan dori meʼyorlari (10 L suvga): ' + Object.values(AGRO.PREP).map(P => P.n + ': ' + (P.dust ? 'kv.m ga ' + P.dust + ' g quruq' : P.items.length ? P.items.map(([n, q]) => n + ' ' + q + ' g').join(' + ') : 'yorliqdagi meʼyor') + (P.wait ? ', kutish ' + P.wait : '')).join('; ') + '.');
    return lines.join('\n');
  }
  function setStat() { stat.textContent = online() ? 'AI ulangan: savol va rasmni AI tahlil qiladi.' : url() ? 'Internet yoʻq: telefondagi bilimlar bazasi javob beradi.' : 'Internetsiz rejim: javoblar telefondagi bilimlar bazasidan.'; stat.dataset.on = online() ? '1' : ''; if (window.BOGBON_VER) stat.title = 'Versiya ' + BOGBON_VER; }
  addEventListener('online', setStat); addEventListener('offline', setStat);

  let busy = false;
  async function send(q, im, voice) {
    if (busy || (!q && !im)) return; busy = true;
    const um = { role: 'user', text: q || 'Rasmdagi ekinda nima boʻlgan?', img: im ? im.url : '' };
    bubble(um); H.push({ role: 'user', text: um.text }); // rasm tarixda saqlanmaydi (joy)
    const wait = bubble({ role: 'ai', html: '<span class="aidots" aria-label="Javob tayyorlanmoqda"><i></i><i></i><i></i></span>' });
    let html = '', off = true;
    if (online()) {
      if (window.BogbonStats) BogbonStats.count(voice ? 'voice' : 'ai');
      try {
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), 90000);
        const r = await fetch(url(), { method: 'POST', headers: { 'content-type': 'application/json' }, signal: ac.signal,
          body: JSON.stringify({ messages: H.slice(-10).map(m => ({ role: m.role, text: m.text })), context: context(), lang: LANG(), image: im && im.data ? { media_type: im.media_type, data: im.data } : null }) });
        clearTimeout(to);
        const j = await r.json();
        if (j.text) { html = md(j.text); off = false; } else html = '<small>' + esc(j.error || 'AI javob bermadi') + '</small><br>';
      } catch (e) { html = '<small>AI bilan aloqa boʻlmadi, internetsiz javob:</small><br>'; }
    }
    if (off) html += im ? photoOffline(im.colors, q) : answer(q);
    wait.remove();
    const am = { role: 'assistant', text: off ? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 1500) : html.replace(/<[^>]+>/g, ' ').slice(0, 3000), html, off };
    const ad = bubble({ role: 'ai', html, off }); H.push(am); save(); busy = false;
    if (voice) speak(ad, ad.querySelector('.aispk')); /* ovozli savolga ovozli javob */
  }

  /* ---------- ovoz: gapirib soʻrash (Whisper) va javobni tinglash ---------- */
  const SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
  let ttsOff = false, player = null, cur = null;
  const plain = d => [...d.childNodes].filter(n => !(n.classList && (n.classList.contains('aisrc') || n.classList.contains('aispk') || n.classList.contains('aiask')))).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  function stopSpeak() { if (player) { player.pause(); player = null; } if (window.speechSynthesis) speechSynthesis.cancel(); if (cur) { cur.classList.remove('on'); cur.querySelector('span').textContent = cur.dataset.t || 'Tinglash'; cur = null; } }
  /* bitta doimiy audio: bosilgan zahoti ochib qoʻyiladi, aks holda telefon (ayniqsa iPhone) kechikib kelgan ovozni bloklaydi */
  const SIL = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=', aud = new Audio(), ready = new Map();
  const say1 = (text, lang) => { const k = lang + '|' + text; if (!ready.has(k)) { const q = fetch(url() + '/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang }) }).then(async r => { if (r.status === 501) ttsOff = true; if (!r.ok || !/audio/.test(r.headers.get('content-type') || '')) throw new Error('tts ' + r.status); return URL.createObjectURL(await r.blob()); }); q.catch(() => ready.delete(k)); ready.set(k, q); } return ready.get(k); };
  /* gaplarga boʻlinadi: birinchi boʻlak tezroq keladi, qolganlari shu payt tayyorlanadi */
  const parts = t => { const o = []; let c = ''; for (const g of t.slice(0, 480).match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?](?=\S)[^.!?]*)*[.!?]*\s*/g) || [t]) { if (c && (c + g).length > (o.length ? 170 : 110)) { o.push(c.trim()); c = ''; } c += g; } if (c.trim()) o.push(c.trim()); return o; };
  async function speak(d, b) {
    if (!b) return; if (cur === b) { stopSpeak(); return; } stopSpeak();
    const text = plain(d); if (!text) return; const lb = t => { if (cur === b) b.querySelector('span').textContent = t; };
    cur = b; b.classList.add('on'); lb('Tayyorlanmoqda…');
    const done = () => { if (cur === b) stopSpeak(); };
    if (!ttsOff && url() && navigator.onLine) {
      player = aud; aud.src = SIL; aud.play().catch(() => {});
      const L = LANG(), P = parts(text), Q = P.map((x, i) => i < 2 ? say1(x, L) : null); let n = 0; Q.forEach(q => q && q.catch(() => {}));
      try {
        for (; n < P.length; n++) {
          const u = await (Q[n] || say1(P[n], L)); if (cur !== b) return; if (P[n + 1] && !Q[n + 1]) { Q[n + 1] = say1(P[n + 1], L); Q[n + 1].catch(() => {}); }
          lb('Toʻxtatish'); player = aud; aud.src = u; await new Promise((ok, no) => { aud.onended = ok; aud.onpause = () => { if (cur !== b) ok(); }; aud.onerror = no; aud.play().catch(no); }); if (cur !== b) return;
        }
        done(); return;
      } catch (e) { if (cur !== b) return; if (n > 0) { done(); return; } }
    }
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [], re = { ru: /^ru/i, en: /^en/i }[LANG()] || /^uz/i, v = vs.find(x => re.test(x.lang));
    if (v) { lb('Toʻxtatish'); const u = new SpeechSynthesisUtterance(text.slice(0, 1200)); u.voice = v; u.lang = v.lang; u.onend = u.onerror = done; speechSynthesis.speak(u); return; }
    done(); log.classList.add('notts'); APP.toast(navigator.onLine ? 'Ovoz hozir kelmadi: limit tugagan yoki server band. Birozdan keyin bosing yoki ekrandan oʻqing.' : 'Ovoz uchun internet kerak. Hozircha ekrandan oʻqing.');
  }
  APP.speak = speak; APP.stopSpeak = stopSpeak;
  if (window.speechSynthesis) speechSynthesis.getVoices();

  const mic = $('#aimic'); let rec = null, chunks = [], recTo = 0;
  const mime = () => ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  const micUI = (st, t) => { mic.dataset.st = st; mic.setAttribute('aria-label', t); mic.title = t; txt.placeholder = st === 'rec' ? 'Gapiring… tugatgach mikrofonni bosing' : st === 'wait' ? 'Ovoz matnga aylanmoqda…' : 'Savol yozing yoki 🎤 bosib gapiring'; };
  async function micStart() {
    if (!online()) { APP.toast('Ovozli savol uchun internet kerak. Hozircha savolni yozing.'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { APP.toast('Bu brauzer ovoz yozolmaydi. Chrome yoki Bogʻbon ilovasidan foydalaning.'); return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { APP.toast('Mikrofonga ruxsat berilmadi. Telefon sozlamalarida Bogʻbon uchun mikrofonni yoqing.'); return; }
    stopSpeak(); chunks = []; const mt = mime();
    rec = new MediaRecorder(stream, mt ? { mimeType: mt, audioBitsPerSecond: 32000 } : undefined);
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); clearTimeout(recTo); micSend(new Blob(chunks, { type: rec.mimeType || mt || 'audio/webm' })); rec = null; };
    rec.start(); micUI('rec', 'Yozishni toʻxtatish'); recTo = setTimeout(() => rec && rec.state === 'recording' && rec.stop(), 45000);
  }
  async function micSend(blob) {
    if (blob.size < 2000) { micUI('', 'Gapirib soʻrash'); APP.toast('Ovoz juda qisqa. Mikrofonni bosib, savolni gapiring, keyin yana bosing.'); return; }
    micUI('wait', 'Ovoz tanilmoqda');
    try {
      const b64 = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = no; fr.readAsDataURL(blob); });
      const r = await fetch(url() + '/stt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ audio: b64, lang: LANG() }) });
      const j = await r.json(); micUI('', 'Gapirib soʻrash');
      if (j.text) { txt.value = ''; send(j.text, img, true); img = null; prev.innerHTML = ''; }
      else APP.toast(esc(j.error || 'Ovoz tanilmadi. Yana bir marta aniqroq gapiring.'));
    } catch (e) { micUI('', 'Gapirib soʻrash'); APP.toast('Ovozni yuborib boʻlmadi. Internetni tekshiring.'); }
  }
  if (mic) { micUI('', 'Gapirib soʻrash'); mic.addEventListener('click', () => { if (mic.dataset.st === 'wait') return; if (rec && rec.state === 'recording') rec.stop(); else micStart(); }); }

  for (const m of H) bubble(m.role === 'user' ? m : { role: 'ai', html: m.html || esc(m.text), off: m.off });
  if (!H.length) bubble({ role: 'ai', off: true, html: 'Salom! Men Bogʻbon yordamchisiman. Nima ekish, nechta koʻchat yoki necha kg urugʻ kerak, qaysi dori va qancha sepish, oʻgʻit qachon solinadi, ob-havo xavfi — soʻrang. Barg yoki meva rasmini ham yuborishingiz mumkin.' });
  setStat();

  form.addEventListener('submit', e => { e.preventDefault(); const q = txt.value.trim(), im = img; txt.value = ''; txt.style.height = ''; img = null; prev.innerHTML = ''; send(q, im); });
  txt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  txt.addEventListener('input', () => { txt.style.height = ''; txt.style.height = Math.min(txt.scrollHeight, 140) + 'px'; });
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0]; file.value = ''; if (!f) return;
    prev.innerHTML = '<span>Rasm ochilmoqda…</span>';
    try { showImg(await loadImage(f)); }
    catch (e) {
      // rasmni koʻrsatib boʻlmasa ham yordamchi ishlaydi: ekin va belgi tugmalar bilan tanlanadi
      if (/^image\//.test(f.type || 'image/')) { showImg({ media_type: '', data: null, url: '', colors: null }); APP.toast('Rasmni koʻrsatib boʻlmadi' + (e && e.message === 'HEIC' ? ' (HEIC turi)' : '') + ', lekin yordam beraman: <b>Yuborish</b> ni bosing va ekin hamda belgini tanlang.'); }
      else { prev.innerHTML = ''; APP.toast(PHOTO_ERR + ' <small>(' + esc(String(e && e.message || e)) + ')</small>'); }
    }
  });
  // Android ilova: rasm telefonning oʻzida ochiladi (kamera, galereya, HEIC, katta rasm)
  const N = window.BogbonNative;
  if (N && N.pickPhoto) {
    file.closest('label').addEventListener('click', e => { e.preventDefault(); N.pickPhoto(); });
    window.bogbonPhoto = async () => {
      const u = N.takePhoto(), er = N.photoError && N.photoError();
      if (er) { APP.toast(er); return; }
      if (!u) return;
      prev.innerHTML = '<span>Rasm ochilmoqda…</span>';
      // ilova rasmni tayyor JPEG qilib beradi: brauzer koʻrsata olmasa ham shu rasm ishlatiladi
      try { showImg(await loadSrc(u)); } catch (e) { showImg({ media_type: 'image/jpeg', data: u.split(',')[1], url: '', colors: null }); }
    };
    window.bogbonPhoto(); // ilova xotira tufayli qayta ochilgan boʻlsa, kutib turgan rasm
  }
  prev.addEventListener('click', e => { if (e.target.id === 'aiprx') { img = null; prev.innerHTML = ''; } });
  $('#aiq').addEventListener('click', e => { const b = e.target.closest('button[data-q]'); if (b) send(b.dataset.q, null); });
  log.addEventListener('click', e => {
    const w = e.target.closest('button[data-wiz]'), b = e.target.closest('button[data-q]');
    if (w) { let c = null; try { c = JSON.parse(w.dataset.c); } catch (x) {} const html = symButtons(w.dataset.wiz, c); bubble({ role: 'ai', html, off: true }); H.push({ role: 'assistant', text: APP.CROPS[w.dataset.wiz].n, html, off: true }); save(); }
    else if (b) send(b.dataset.q, null);
  });
  const clr = $('#aiclr'); if (clr) clr.onclick = () => { H = []; save(); log.innerHTML = ''; bubble({ role: 'ai', off: true, html: 'Suhbat tozalandi. Savolingizni yozing.' }); };
  const ft = document.querySelector('footer .wrap'); if (ft && window.BOGBON_VER) ft.insertAdjacentHTML('beforeend', '<span>Versiya ' + BOGBON_VER + '</span>');
  APP.aiAnswer = answer; // test uchun
})();
