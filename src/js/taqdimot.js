/* Bogʻbon: taqdimot rejimi. Maket fasllarni ketma-ket koʻrsatadi, raqamlar AGRO hisobidan (rasmiy meʼyorlar) olinadi.
   Birinchi slayd - bugungi haqiqiy ob-havo; qolgan kunlar namoyish, ob-havosi 1991–2020 iqlim meʼyoridan. */
(function () {
  'use strict';
  const APP = window.APP, AGRO = window.AGRO, $ = s => document.querySelector(s), el = $('#taq'); if (!el || !APP || !AGRO) return;
  const nf = (v, d) => v.toLocaleString('ru-RU', { maximumFractionDigits: d || 0 }).replace(/\u00a0/g, ' ').replace('.', ',');
  const deg = v => { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°'; }, RM = matchMedia('(prefers-reduced-motion: reduce)');
  const SEC = 11; let i = -1, tm = 0, play = false, y0 = 0, lock = null, back = null;
  const norm = (m, d) => { const y = new Date().getFullYear(), dn = AGRO.dnOf(y, m, d), c = APP.city(), q = AGRO.climDay(dn, AGRO.station(c.lat, c.lon)); return { dn, lat: c.lat, tx: q.tx, tn: q.tn, d: new Date(y, m, d) }; };
  const day = (n, o) => Object.assign({ d: n.d, tx: n.tx, tn: n.tn, pr: 0, type: 'sun', cloud: .15, wind: 2 }, o || {});
  const YOZ = ['pomidor', 'bodring', 'pomidor', 'qalampir', 'karam', 'qovoq'], BAHOR = ['kartoshka', 'piyoz', 'sabzi', 'karam', 'piyoz', 'lavlagi'];
  function slides() {
    const live = APP.isLive(), jul = norm(6, 10), apr = norm(3, 5), okt = norm(9, 28), yan = norm(0, 15);
    const e = AGRO.et0T(jul.tx, jul.tn, jul.dn, jul.lat) * AGRO.FAO.pomidor[1], raw = AGRO.raw('pomidor'), ev = Math.max(1, Math.round(raw / e)), F = {};
    AGRO.A.pomidor.fert.forEach(f => f[3].forEach(([n, g]) => F[n] = (F[n] || 0) + g / 10));
    const Y = AGRO.RASMIY.pomidor.fao, me = n => 'Oʻrtacha: ' + deg(n.tn) + '…' + deg(n.tx) + ' (1991–2020)';
    return [
      { k: 'Bugun', t: live ? $('#head').textContent : 'Har kuni aniq ish rejasi', s: live ? $('#today').textContent.replace(/\s*Joyni oʻzgartirish\s*$/, '') : 'Ob-havo yuklanganda bugungi ish shu yerda chiqadi.', th: -.62, ph: 1.04, z: 1.1, sky: null },
      { k: 'Bahor', w: me(apr), t: 'Qachon ekishni aytadi', s: 'Ekish muddatlari vazirlik tavsiyasidan. Tuproq yetarli isimasa, ilova kutishni aytadi.', th: -.5, ph: .98, z: 1.02, sky: '#9fd0f0', dm: { f: day(apr), p: .3, rows: BAHOR, hour: 10, moist: 75 } },
      { k: 'Yoz', w: me(jul), t: 'Suvni oʻlchab beradi', b: nf(raw * 100) + ' litr', s: '1 sotix pomidorga, taxminan har ' + ev + ' kunda. Hisob FAO-56 usulida.', th: -.35, ph: .92, z: .92, sky: '#f1d6a0', dm: { f: day(jul), p: .7, rows: YOZ, hour: 11, moist: 52, water: true } },
      { k: 'Oʻgʻit va hosil', w: me(jul), t: 'Oʻgʻitni meʼyordan hisoblaydi', b: [['ammiakli selitra', 'selitra'], ['superfosfat', 'superfosfat'], ['kaliy sulfat', 'kaliy sulfat']].map(([a, b]) => nf(F[a], 1) + ' kg ' + b).join(', '), s: '1 sotix pomidorga, butun mavsum uchun, vazirlik meʼyori boʻyicha. Oʻzbekistonda oʻrtacha hosil: sotixiga ' + nf(Y[0] * 100) + '–' + nf(Y[1] * 100) + ' kg (FAOSTAT 2020–2024).', th: -.75, ph: .8, z: .85, sky: '#9fd0f0', dm: { f: day(jul), p: 1, rows: YOZ, hour: 15, moist: 80 } },
      { k: 'Kuz', w: me(okt), t: 'Yer boʻsh qolmaydi', s: 'Sarimsoq, piyoz va toʻqsonbosti ekish vaqtini eslatadi.', th: -.9, ph: 1, z: .95, sky: '#e9cfa6', dm: { f: day(okt), p: -1, hour: 16, moist: 70 } },
      { k: 'Qish', w: me(yan), t: 'Sovuqdan oldin ogohlantiradi', s: 'Kechasi ayoz boʻlsa, qaysi qatorni yopishni oldindan aytadi.', th: -.45, ph: 1.05, z: 1, sky: '#cfd8e0', dm: { f: day(yan, { type: 'snow', pr: 7, cloud: .95, tx: Math.min(yan.tx, 0) }), p: -1, hour: 12, moist: 85 } },
      { k: 'Tun', t: 'Ertangi reja Telegramga keladi', s: 'Har kuni ertalab soat 6 da. Bepul, roʻyxatdan oʻtmasdan.', th: -.3, ph: 1.08, z: .98, sky: '#7f93b5', dm: { f: day(jul), p: .8, rows: YOZ, hour: 22, night: 1, moist: 75 } },
      { k: 'Taklif', t: 'Bitta mahallada sinab koʻraylik', s: 'Bir mavsum, 20–30 xonadon. Suv va hosilni oʻlchaymiz, natijani raqamda koʻrsatamiz.', th: -.62, ph: 1, z: 1.05, sky: null, end: true }
    ];
  }
  let S = [];
  /* diktor (oʻzbekcha) va musiqa. Brauzer ovozni faqat bosilgandan keyin ruxsat beradi: havoladan ochilganda birinchi teginishda yoqiladi */
  const OV = window.BOGBON_CDN || '', vo = new Audio(), mu = new Audio(); vo.preload = 'auto'; mu.loop = true; let snd = true, wait = false;
  const uzb = () => !window.I18N || /^uz/.test(I18N.lang()), vol = () => { mu.volume = vo.src && !vo.paused && !vo.ended ? .22 : .6; };
  function say() { vo.pause(); if (!snd || el.hidden) return; if (!mu.src) mu.src = OV + 'ovoz/musiqa.mp3'; const bad = e => { if (e && e.name === 'NotAllowedError') { wait = true; ico(); } }; mu.play().catch(bad);
    if (uzb() && play) { vo.src = OV + 'ovoz/' + i + '.mp3'; vo.play().then(vol).catch(bad); } vol(); }
  function hush() { vo.pause(); mu.pause(); }
  function ico() { const b = $('#taqs'), on = snd && !wait; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Ovozni oʻchirish' : 'Ovozni yoqish'); b.querySelector('span').textContent = wait ? 'Ovozni yoqish' : ''; b.classList.toggle('off', !on); }
  vo.onended = vo.onpause = vol;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(n) {
    i = (n + S.length) % S.length; const q = S[i], a = $('#a-taq'); a.dataset.th = q.th; a.dataset.ph = q.ph; a.dataset.k = q.z;
    APP.demo = q.dm || null; APP.paintSky(); if (q.sky) document.documentElement.style.setProperty('--sky', q.sky);
    if (APP.G) APP.G.setDay();
    $('#taqc').innerHTML = '<p class="tqk"><b>' + esc(q.k) + '</b>' + (q.dm ? '<span>Namoyish</span>' : '') + (q.w ? '<span>' + esc(q.w) + '</span>' : '') + '</p><h2>' + esc(q.t) + '</h2>' + (q.b ? '<p class="tqb">' + esc(q.b) + '</p>' : '') + '<p>' + esc(q.s) + '</p>' +
      (q.end ? '<div class="tqe"><img src="qr.svg" alt="Sayt QR kodi" width="112" height="112"><a class="btn ghost" href="https://abduvahobb.github.io/Bog-bon/taqdimot.pdf" target="_blank" rel="noopener">Bir betlik maʼlumot (PDF)</a></div>' : '');
    $('#taqd').innerHTML = S.map((x, j) => '<button type="button" data-j="' + j + '" aria-label="' + esc(x.k) + '"' + (j === i ? ' aria-current="true"' : '') + '><i></i></button>').join('');
    arm(); say();
  }
  function arm() { clearTimeout(tm); el.classList.toggle('play', play); el.style.setProperty('--sec', SEC + 's'); const b = $('#taqp'); b.textContent = play ? '❚❚' : '▶'; b.setAttribute('aria-label', play ? 'Toʻxtatish' : 'Davom ettirish');
    if (play) tm = setTimeout(function next() { if (snd && !wait && !vo.paused && !vo.ended) { tm = setTimeout(next, 700); return; } i + 1 < S.length ? show(i + 1) : (play = false, arm()); }, SEC * 1000); }
  function open() {
    if (!el.hidden) return; S = slides(); snd = true; wait = false; ico(); y0 = scrollY; back = document.activeElement; el.hidden = false; document.documentElement.classList.add('taq'); play = !RM.matches; show(0); $('#taqx').focus({ preventScroll: true });
    try { if (el.requestFullscreen && matchMedia('(pointer:fine)').matches) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { }
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { if (el.hidden) l.release(); else lock = l; }).catch(() => {}); } catch (e) { }
  }
  function close() {
    if (el.hidden) return; clearTimeout(tm); play = false; el.hidden = true; hush(); APP.demo = null; document.documentElement.classList.remove('taq'); scrollTo(0, y0); APP.jump = true; APP.paintSky(); if (APP.G) APP.G.setDay();
    if (window.ScrollTrigger) ScrollTrigger.refresh(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (lock) { lock.release().catch(() => {}); lock = null; } if (back && back.focus) back.focus({ preventScroll: true });
  }
  APP.taqdimot = open;
  document.addEventListener('click', e => { if (e.target.closest('[data-taq]')) open(); });
  $('#taqx').onclick = close; $('#taqp').onclick = () => { if (!play && i === S.length - 1) { play = true; show(0); } else { play = !play; arm(); if (play) say(); else vo.pause(); } };
  $('#taqs').onclick = e => { e.stopPropagation(); if (wait) { wait = false; snd = true; } else snd = !snd; ico(); if (snd) say(); else hush(); };
  el.addEventListener('click', () => { if (wait) { wait = false; ico(); say(); } });
  document.addEventListener('visibilitychange', () => { if (el.hidden) return; if (document.hidden) hush(); else if (snd && !wait) mu.play().catch(() => {}); });
  $('#taqn').onclick = () => show(i + 1); $('#taqv').onclick = () => show(i - 1); $('#taqd').onclick = e => { const b = e.target.closest('[data-j]'); if (b) show(+b.dataset.j); };
  addEventListener('keydown', e => { if (el.hidden) return; const k = e.key; if (k === 'Escape') close(); else if (k === 'ArrowRight' || k === 'PageDown') show(i + 1); else if (k === 'ArrowLeft' || k === 'PageUp') show(i - 1); else if (k === ' ' && !e.target.closest('button,a')) $('#taqp').click(); else return; e.preventDefault(); });
  let sx = null; el.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  el.addEventListener('touchend', e => { if (sx === null) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 60) show(i + (d < 0 ? 1 : -1)); }, { passive: true });
  if (/[?&]taqdimot\b/.test(location.search)) setTimeout(open, 2500);
})();
