/* Bogʻbon: yillik reja (2–3 hosil), sodda rejim, rasmli kundalik, mahalla sinovi */
(function () {
  'use strict';
  const APP = window.APP, AGRO = window.AGRO, $ = s => document.querySelector(s); if (!APP || !AGRO) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = (v, d) => (+v).toLocaleString('ru-RU', { maximumFractionDigits: d || 0 }).replace(/\u00a0/g, ' ').replace('.', ',');
  const C = APP.CROPS, get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

  /* ---------- yillik reja: bitta yerdan ketma-ket hosil ----------
   Ekish oynasi va oʻsish muddati AGRO dan (iqlim meʼyori), ketma-ket ekinlar oilasi har xil (almashlab ekish) */
  const TAY = 7, OY = 460;
  function yillik() {
    const c = APP.city(), st = AGRO.station(c.lat, c.lon), memo = {}, wx = dn => memo[dn] || (memo[dn] = AGRO.climDay(dn, st)), T0 = APP.TODAY, y0 = AGRO.dDate(T0).getUTCFullYear(), W = [];
    const at = (y, x) => AGRO.dnOf(y, Math.floor(x), 1 + Math.round((x % 1) * 29));
    for (const k in C) for (const w of C[k].win) if (!/Koʻchatga/.test(w[2])) for (let y = y0; y <= y0 + 2; y++) W.push({ k, a: at(y, w[0]), b: at(y, w[1]) });
    const tm = {}, run = (k, s) => { const q = k + s; if (tm[q] === undefined) { const t = AGRO.timeline(k, s, s, wx); tm[q] = t && t.first && t.end - s < 330 ? t.end : 0; } return tm[q]; }, out = [];
    (function step(ch, ready) {
      if (ch.length) out.push(ch); if (ch.length === 3) return;
      const S0 = ch.length ? ch[0].s : 0, last = ch[ch.length - 1];
      for (const w of W) {
        const s = Math.max(w.a, ready); if (s > w.b || (!ch.length && s > T0 + 300)) continue;
        if (last && (AGRO.SEED[w.k].fam === AGRO.SEED[last.k].fam || ch.some(x => x.k === w.k) || s - last.e > 120)) continue;
        const e = run(w.k, s); if (e && e - (ch.length ? S0 : s) <= OY) step(ch.concat({ k: w.k, s, e }), e + TAY);
      }
    })([], T0 + 1);
    return out;
  }
  const score = ch => ch.length * 200 - (ch[ch.length - 1].e - ch[0].s) * .35 - (ch[0].s - APP.TODAY) * .12;
  let ycache = null, ykey = '';
  function renderYillik() {
    const el = $('#ylist'); if (!el || !$('#yillik').open) return; const c = APP.city(), key = APP.TODAY + c.id; if (key !== ykey) { ycache = yillik().filter(x => x.length > 1).sort((a, b) => score(b) - score(a)); ykey = key; }
    const sel = $('#yk'); if (!sel.options.length) sel.innerHTML = '<option value="">Farqi yoʻq</option>' + Object.keys(C).map(k => '<option value="' + k + '">' + C[k].n + '</option>').join('');
    const want = sel.value, pick = []; for (const ch of ycache) { if (want && !ch.some(x => x.k === want)) continue; const ks = ch.map(x => x.k); if (pick.some(p => p.filter(x => ks.includes(x.k)).length > 1)) continue; pick.push(ch); if (pick.length === 3) break; }
    el.innerHTML = pick.length ? pick.map((ch, i) => {
      const a = ch[0].s, L = ch[ch.length - 1].e - a;
      return '<article class="yv"><h4>' + (i + 1) + '-variant: ' + ch.length + ' ta hosil</h4><div class="ybar" aria-hidden="true">' + ch.map(x => '<i style="left:' + (x.s - a) / L * 100 + '%;width:' + (x.e - x.s) / L * 100 + '%;background:' + C[x.k].c + '"></i>').join('') + '</div><ol>' + ch.map(x => { const f = (AGRO.RASMIY[x.k] || {}).fao;
        return '<li><b>' + C[x.k].n + '</b><span>' + AGRO.fd(x.s) + ' – ' + AGRO.fd(x.e) + '</span>' + (f ? '<span>sotixiga ' + nf(f[0] * 100) + '–' + nf(f[1] * 100) + ' kg</span>' : '') + '</li>'; }).join('') + '</ol></article>'; }).join('') : '<p class="empty">Bu ekin bilan bir yilda ikkinchi hosil sigʻmaydi. Boshqa ekin tanlang.</p>';
  }
  if ($('#yillik')) { $('#yillik').addEventListener('toggle', renderYillik); $('#yk').onchange = renderYillik; }

  /* ---------- sodda rejim ---------- */
  const so = $('#sodda');
  function renderSodda() {
    if (!so || so.hidden) return; const P = APP.workCtx(0), T = P.tasks.filter(t => t.kind !== 'oy').slice(0, 3), demo = APP.S().demo, w = T.find(t => t.kind === 'suv' && !t.done);
    $('#sotop').innerHTML = '<p>' + esc($('#today').textContent.replace(/\s*Joyni oʻzgartirish\s*$/, '')) + '</p><h2>' + esc($('#head').textContent) + '</h2>';
    $('#solist').innerHTML = T.length ? T.map(t => '<li' + (t.done ? ' class="ok"' : '') + '><b>' + esc(t.title) + '</b><p>' + esc(t.text.split('. ')[0].replace(/\.$/, '')) + '.</p></li>').join('') : '<li><b>Bugun shoshilinch ish yoʻq</b><p>Dam oling yoki dalani bir aylanib chiqing.</p></li>';
    const b = $('#sosuv'); b.hidden = !w; if (w) b.dataset.water = w.rows.join(','); $('#sodemo').hidden = !demo;
  }
  function sodda(on) { so.hidden = !on; document.documentElement.classList.toggle('sod', on); put('bogbon.sodda', on ? 1 : 0); if (on) { renderSodda(); scrollTo(0, 0); $('#soplay').focus({ preventScroll: true }); } else { if (APP.stopSpeak) APP.stopSpeak(); APP.jump = true; } }
  if (so) {
    document.addEventListener('click', e => { if (e.target.closest('[data-sodda]')) sodda(true); if (!so.hidden && e.target.closest('#sodda [data-fresh]')) sodda(false); });
    $('#soyop').onclick = () => sodda(false);
    $('#soplay').onclick = () => { const d = document.createElement('div'); d.textContent = [...so.querySelectorAll('#sotop h2,#sotop p,#solist b,#solist p')].sort((a, b) => (b.tagName === 'H2') - (a.tagName === 'H2')).map(x => x.textContent.trim().replace(/[.:]?$/, '.')).map(t => window.I18N && !/^uz/.test(I18N.lang()) ? t : t.replace(/−(\d)/g, 'minus $1').replace(/(\d)°/g, '$1 daraja').replace(/…((?:minus |\+)?\d+ daraja)/g, 'dan $1gacha')).join(' '); APP.speak(d, $('#soplay')); };
    if (get('bogbon.sodda', 0) && !/[?&](taqdimot|sinov)\b/.test(location.search)) sodda(true);
  }

  /* ---------- rasmli kundalik: rasmlar faqat shu telefonda (IndexedDB) ---------- */
  let db = null, urls = [];
  const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open('bogbon-rasm', 1); r.onupgradeneeded = () => r.result.createObjectStore('r', { keyPath: 'id' }).createIndex('f', 'f'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; }));
  const tx = async (m, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('r', m), q = fn(t.objectStore('r')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
  const small = f => new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); cv.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', .82); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('rasm')); }; im.src = u; });
  async function renderRasm() {
    const el = $('#rasmlar'); if (!el) return; const S = APP.S(), sel = $('#rrow'), v = sel.value;
    sel.innerHTML = '<option value="">Butun dala</option>' + S.rows.map((k, i) => k ? '<option value="' + i + '">' + (i + 1) + '-qator, ' + C[k].n.toLowerCase() + '</option>' : '').join(''); sel.value = v; if (sel.selectedIndex < 0) sel.value = '';
    let L = []; try { L = (await tx('readonly', s => s.index('f').getAll(APP.field()))).filter(x => sel.value === '' ? x.r === undefined : x.r === +sel.value && x.c === S.rows[x.r]).sort((a, b) => a.dn - b.dn || a.id - b.id); } catch (e) { el.innerHTML = '<p class="empty">Bu brauzer rasm saqlashga ruxsat bermadi.</p>'; return; }
    urls.forEach(u => URL.revokeObjectURL(u)); urls = []; const url = x => { const u = URL.createObjectURL(x.b); urls.push(u); return u; };
    const fig = (x, cap) => { const pd = x.r !== undefined ? S.pd[x.r] : null, k = pd && x.dn >= pd ? ', ' + (x.dn - pd) + '-kun' : ''; return '<figure><img src="' + url(x) + '" alt="' + esc((x.c ? C[x.c].n + ', ' : '') + AGRO.fd(x.dn)) + '" loading="lazy"><figcaption>' + (cap ? '<b>' + cap + '</b>' : '') + '<span>' + AGRO.fd(x.dn) + k + '</span></figcaption><button type="button" class="lx" data-rdel="' + x.id + '" aria-label="Rasmni oʻchirish">×</button></figure>'; };
    el.innerHTML = !L.length ? '<p class="empty">Hali rasm yoʻq. Haftada bir marta bir joydan suratga oling: ekin qanday oʻsgani koʻrinadi.</p>' :
      (L.length > 1 ? '<div class="r2">' + fig(L[0], 'Boshida') + fig(L[L.length - 1], 'Hozir') + '</div>' : '') + (L.length === 1 || L.length > 2 ? '<div class="rg">' + (L.length === 1 ? L : L.slice(1, -1)).map(x => fig(x)).join('') + '</div>' : '');
    const o = L[L.length - 1]; $('#rhint').textContent = o ? (APP.TODAY - o.dn >= 7 ? 'Oxirgi rasmga ' + (APP.TODAY - o.dn) + ' kun boʻldi: yangisini oling.' : 'Keyingi rasm vaqti: ' + AGRO.fd(o.dn + 7) + '.') : '';
  }
  if ($('#rfile')) {
    $('#rrow').onchange = renderRasm;
    $('#rfile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const S = APP.S(), r = $('#rrow').value;
      try { const b = await small(f), o = { id: Date.now(), f: APP.field(), dn: APP.TODAY, b }; if (r !== '') { o.r = +r; o.c = S.rows[+r]; } await tx('readwrite', s => s.put(o)); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); APP.toast('Rasm saqlandi. U faqat shu telefonda turadi.'); renderRasm(); }
      catch (x) { APP.toast('Rasm saqlanmadi. JPG yoki PNG rasm tanlang.'); } };
    $('#rasmlar').onclick = async e => { const b = e.target.closest('[data-rdel]'); if (!b || !confirm('Bu rasm oʻchirilsinmi?')) return; await tx('readwrite', s => s.delete(+b.dataset.rdel)); renderRasm(); };
  }

  /* ---------- mahalla sinovi ---------- */
  const SK = 'bogbon.sinov', rpc = (f, b) => window.BogbonStats.rpc(f, b), OL = { suv: ['Suv', 'litr'], xarajat: ['Xarajat', 'soʻm'], hosil: ['Hosil', 'kg'] };
  const uid = () => window.BogbonStats.uid(), box = $('#sinovbox');
  const F = [['m', 'Maydon, sotix'], ['s', 'Suv, litr'], ['x', 'Xarajat, soʻm'], ['h', 'Hosil, kg']];
  let sn = get(SK, null), sinovBusy = false;
  const link = c => 'https://abduvahobb.github.io/Bog-bon/?sinov=' + c;
  function drawSinov() {
    if (!box) return;
    if (!sn) { box.innerHTML = '<form class="lform" id="snq"><label class="field">Sinov kodi<input id="snk" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="6 belgi"></label><button class="btn pri">Qoʻshilish</button></form><details class="more"><summary>Yangi sinov ochish (mahalla uchun)</summary><form class="lform" id="sny"><label class="field lt">Sinov nomi<input id="snn" minlength="3" maxlength="80" placeholder="Masalan: Navbahor mahallasi" required></label><button class="btn pri">Kod olish</button></form><p class="hint">Sinov nomi hammaga koʻrinadi: odam ismini yozmang.</p></details>'; return; }
    const v = (p, k) => sn[p] && sn[p][k] !== undefined && sn[p][k] !== null ? sn[p][k] : '';
    box.innerHTML = '<p class="snt"><b>' + esc(sn.nom) + '</b><span>Kod: <b class="snc">' + esc(sn.code) + '</b></span><button type="button" class="tb" id="snl">Taklif havolasini yuborish</button></p><form id="snf" novalidate><div class="sng"><span></span><b>Ilova bilan</b><b>Odatdagidek</b>' +
      F.map(([k, n]) => '<span>' + n + '</span>' + ['i', 'o'].map(p => '<input type="number" min="0" step="any" inputmode="decimal" data-p="' + p + '" data-k="' + k + '" value="' + v(p, k) + '" aria-label="' + (p === 'i' ? 'Ilova bilan' : 'Odatdagidek') + ', ' + n + '"' + '' + '>').join('')).join('') + '</div><div class="snb"><button type="button" class="btn ghost" id="snkun">Kundalikdan olish</button><button class="btn pri">Natijani yuborish</button></div></form>' +
      '<p class="hint">Faqat shu raqamlar yuboriladi. Ism, telefon va manzil yuborilmaydi. Raqamlarni keyin oʻzgartirib, qayta yuborish mumkin.</p><div id="snr"></div><button type="button" class="tb" id="snx">Sinovdan chiqish</button>';
    holat();
  }
  async function holat() { const el = $('#snr'); if (!el || !sn) return; try { const q = await rpc('sinov_holat', { p_code: sn.code }); if (q) el.innerHTML = jadval(q); } catch (e) { el.innerHTML = '<p class="empty">Umumiy natija internet yoqilganda koʻrinadi.</p>'; } }
  const jadval = q => '<h4>Umumiy natija: ' + q.xonadon + ' xonadon</h4>' + (q.olchov || []).map(o => { const n = OL[o.k]; if (o.i === null || o.o === null) return '<p class="hint">' + n[0] + ': yana ' + Math.max(1, 3 - o.n) + ' xonadon ikkala qismni ham yozsa, natija ochiladi.</p>';
    return '<p class="sno"><b>' + n[0] + '</b><span>Ilova bilan: ' + nf(o.i, 1) + ' ' + n[1] + '</span><span>Odatdagidek: ' + nf(o.o, 1) + ' ' + n[1] + '</span><span>1 sotixga</span></p>'; }).join('');
  async function qosh(code) { code = String(code || '').trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(code)) { APP.toast('Kod 6 belgidan iborat boʻladi.'); return; }
    try { const q = await rpc('sinov_holat', { p_code: code }); if (!q) { APP.toast('Bunday kod topilmadi.'); return; } sn = { code: q.code, nom: q.nom, hid: sn && sn.code === code ? sn.hid : uid(), i: {}, o: {} }; put(SK, sn); drawSinov(); APP.toast('Sinovga qoʻshildingiz.'); } catch (e) { APP.toast('Internetga ulanib boʻlmadi. Keyinroq urinib koʻring.'); } }
  if (box) {
    box.addEventListener('submit', async e => { e.preventDefault(); if (sinovBusy) return; sinovBusy = true; try {
      if (e.target.id === 'snq') await qosh($('#snk').value);
      else if (e.target.id === 'sny') { const p = APP.place(); try { const c = await rpc('sinov_yarat', { p_nom: $('#snn').value, p_region: p.region || null, p_city: p.city || null }); await qosh(c); } catch (x) { APP.toast('Sinov ochilmadi. Internetni tekshirib, qayta urining.'); } }
      else if (e.target.id === 'snf') { const g = { i: {}, o: {} }; e.target.querySelectorAll('input').forEach(x => { const n = parseFloat(x.value); g[x.dataset.p][x.dataset.k] = isFinite(n) && n >= 0 ? n : null; }); if (!(g.i.m > 0 && g.o.m > 0)) { APP.toast('Ikkala qismning maydonini yozing.'); return; }
        sn.i = g.i; sn.o = g.o; put(SK, sn); const A = q => [Math.max(1, q.m * 100), q.s, q.x, q.h];
        try { const ok = await rpc('sinov_yubor', { p_code: sn.code, p_hid: sn.hid, p_yil: new Date().getFullYear(), p_i: A(g.i), p_o: A(g.o) }); APP.toast(ok ? 'Natija yuborildi. Rahmat!' : 'Bunday kod topilmadi.'); holat(); } catch (x) { APP.toast('Yuborilmadi. Raqamlar telefonda saqlandi, internet yoqilganda qayta bosing.'); } }
    } finally { sinovBusy = false; } });
    box.addEventListener('click', async e => {
      if (e.target.id === 'snl') { const t = 'Bogʻbon: «' + sn.nom + '» sinoviga qoʻshiling. ' + link(sn.code); try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); APP.toast('Havola nusxalandi.'); } } catch (x) { if (!x || x.name !== 'AbortError') APP.toast('Kod: ' + sn.code); } }
      if (e.target.id === 'snkun') { const q = APP.natija(); if (!q.n && !q.all) { APP.toast('Hali yozuv yoʻq.'); return; } const s = (k, v) => { const x = box.querySelector('[data-p=i][data-k=' + k + ']'); if (v > 0) x.value = Math.round(v * 100) / 100; }; s('m', q.area / 100); s('s', q.wm); s('x', q.xar); s('h', q.all); APP.toast(q.wm ? 'Kundalikdagi raqamlar qoʻyildi.' : 'Suv qoʻyilmadi: kundalikda oʻlchangan suv yoʻq.'); }
      if (e.target.id === 'snx' && confirm('Sinovdan chiqasizmi? Yuborilgan natija umumiy hisobda qoladi.')) { sn = null; try { localStorage.removeItem(SK); } catch (x) { } drawSinov(); }
    });
    drawSinov();
    const m = /[?&]sinov=([A-Za-z2-9]{6})\b/.exec(location.search); if (m) { history.replaceState(null, '', location.pathname + '#sinov'); dispatchEvent(new Event('hashchange')); $('#sinov').open = true; if (!sn || sn.code !== m[1].toUpperCase()) { if (!sn) qosh(m[1]); else APP.toast('Siz boshqa sinovdasiz. Avval undan chiqing.'); } }
  }
  APP.extra = () => { renderYillik(); renderSodda(); renderRasm(); };
  renderRasm();
})();
