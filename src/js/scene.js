// Bog'bon 3D maketi: havoda suzib turgan tomorqa, Blender'da yasalgan modellar (tools/blender/modellar.py), ob-havo effektlari,
// sahifa bo'ylab "sayohat" (anchor'lar orasida) va tool bo'limida aylantirish/tanlash.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeVFX } from './vfx.js';

const APP = window.APP, T = THREE;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:700px)').matches;
const UP = new T.Vector3(0, 1, 0);

/* ---------- renderer ---------- */
const cv = $('#gl');
let R;
try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { APP.loadFailed && APP.loadFailed(); throw e; }
R.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
R.setClearColor(0x000000, 0);
const sc = new T.Scene();
{ const pm = new T.PMREMGenerator(R), room = new RoomEnvironment(); sc.environment = pm.fromScene(room, .04).texture; room.dispose(); pm.dispose(); }
const cam = new T.PerspectiveCamera(30, 1, .3, 600);
const hemi = new T.HemisphereLight(0xd6e8ff, 0x6b6a3a, .55); sc.add(hemi);
const sun = new T.DirectionalLight(0xfff0d8, 2.2); sun.castShadow = true;
sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
sc.add(sun, sun.target);
const DAYSUN = new T.Color(0xfff0d8), MOON = new T.Color(0x9fb6ff), DAYSKY = new T.Color(0xeaf4ff), NSKY = new T.Color(0x5a74b0), LAMP = new T.Color(0xffb347);
const fill = new T.DirectionalLight(0xcfe2ff, .35); fill.position.set(12, 6, -10); sc.add(fill);
/* orqa (kontur) yorug'lik: ekinlar va daraxtlar chetini ajratib turadi */
const rim = new T.DirectionalLight(0xffe6c4, .55); sc.add(rim);
const lamp = new T.PointLight(0xffb35c, 0, 11, 1.6), lamp2 = new T.PointLight(0xffc27a, 0, 8, 1.6);
const GOLD = new T.Color(0xffb873); let sunAz = -.65, sunEl = .95, tAz = sunAz, tEl = sunEl;
/* quyosh balandligi: chiqish va botish vaqti joy va sanaga qarab astronomik hisobdan */
function sunAt(h) { const [r, s] = APP.sun ? APP.sun() : [6, 20], k = clamp((h - r) / (s - r), 0, 1); return { az: -1.9 + k * 2.6, el: clamp(Math.sin(k * Math.PI) * 1.05, .22, 1.05) }; }
function sizeR() { R.setSize(innerWidth, innerHeight, false); }
sizeR(); addEventListener('resize', sizeR);

/* ---------- materiallar ---------- */
const uCov = { value: 0 };
/* qor: faqat tepaga qaragan yuzalarga yotadi (f - qanchalik) */
const snowy = (m, f = 1) => { m.userData.sf = f; const uF = { value: f };
  m.onBeforeCompile = sh => { sh.uniforms.uCov = uCov; sh.uniforms.uSf = uF;
    sh.vertexShader = 'varying float vUp;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvec3 upN = objectNormal;\n#ifdef USE_INSTANCING\nupN = mat3(instanceMatrix) * upN;\n#endif\nvUp = normalize(mat3(modelMatrix) * upN).y;');
    sh.fragmentShader = 'varying float vUp; uniform float uCov, uSf;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .91, .97), uCov * uSf * smoothstep(.05, .55, vUp));');
    /* barg orqasi ham yorugʻ oʻtkazadi: qorayib qolmasin */
    if (m.side === T.DoubleSide) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  m.customProgramCacheKey = () => 'qor' + m.side; return m; };
const M = (c, o, f = 1) => snowy(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, metalness: 0, flatShading: true }, o || {})), f);
const DMG = new T.Color(0x8a6a35), ICE = new T.Color(0xcfe6f5);
const vc = (o, f) => M(0xffffff, Object.assign({ vertexColors: true, flatShading: false }, o || {}), f), LF = { side: T.DoubleSide, roughness: .75 };
const mat = {
  grass: M(0xffffff, { flatShading: false, roughness: 1 }), base: M(0x5a3b26), bank: M(0x7a5638),
  water: new T.MeshStandardMaterial({ color: 0x3b8fd6, roughness: .08, metalness: .1, emissive: 0x0a2440 }),
  furrow: new T.MeshStandardMaterial({ color: 0x4fa3ff, roughness: .05, transparent: true, opacity: .75, emissive: 0x0b3260 }),
  cloud: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), path: M(0xcbb083, { roughness: 1 }),
  /* Blender modellari: rang va soya vertex color'da */
  v: vc(), ekin: vc(LF, .5), meva: vc({ roughness: .4 }, .4), shisha: new T.MeshStandardMaterial({ color: 0x86b4d4, roughness: .15, metalness: .2 }),
  yozgi: vc(), dast: vc(), ot: vc(LF, .8), orik: vc(LF), orikM: vc({ roughness: .5 }), tut: vc(LF), tutM: vc({ roughness: .5 }), tok: vc(LF), tokM: vc({ roughness: .35 }), atir: vc(LF), atirG: vc(LF), gulcha: vc(LF)
};
const dmgCache = new Map();
const dmg = m => { let d = dmgCache.get(m); if (!d) { d = snowy(m.clone(), m.userData.sf); d.color.lerp(DMG, .8); dmgCache.set(m, d); } return d; };

const gI2 = new T.IcosahedronGeometry(1, 2), gB = new T.BoxGeometry(1, 1, 1);
/* xaritada kichik ekinlar ham ko'rinsin: tabiiy o'lchamga ko'paytma */
const KATTA = { pomidor: 1.05, kartoshka: 1.15, bodring: 1.05, qalampir: 1.2, piyoz: 1.25, sarimsoq: 1.25, sabzi: 1.25, karam: 1, lavlagi: 1.35, makka: 1, tarvuz: 1, qovoq: 1 };

/* ---------- modellar ---------- */
const PROPS = ['U_Uy', 'U_Sori', 'U_Ishkom', 'U_Orik', 'U_Tut', 'U_Buta', 'U_Ot', 'U_Gul', 'U_Tosh', 'U_Panjara', 'U_Quduq', 'U_Tandir', 'U_Qoriqchi'], NAMES = PROPS.concat(Object.keys(APP.CROPS).map(k => 'E_' + k));
const OWN = { U_Orik: { barg: 'orik', meva: 'orikM' }, U_Tut: { barg: 'tut', meva: 'tutM' }, U_Ishkom: { barg: 'tok', meva: 'tokM' }, U_Buta: { barg: 'atir', gul: 'atirG' }, U_Ot: { barg: 'ot' }, U_Gul: { barg: 'gulcha', gul: 'gulcha' } };
const MD = {};
function prep(root, nm) {
  root.updateMatrixWorld(true); const parts = [];
  root.traverse(o => { if (!o.isMesh) return; const n = o.material.name, own = OWN[nm] && OWN[nm][n];
    parts.push({ geo: o.geometry, n, mat: mat[own || (n === 'barg' ? 'ekin' : n)] || mat.v, m: o.matrixWorld.clone() }); });
  const tri = ps => ps.reduce((a, p) => a + (p.geo.index ? p.geo.index.count : p.geo.attributes.position.count) / 3, 0);
  return { parts, yosh: { parts: parts.filter(p => p.n !== 'meva') }, tri: tri(parts) };
}

/* ---------- instancing (growth animatsiyasi bilan) ---------- */
class Batch {
  constructor() { this.g = new Map(); }
  add(model, pos, ry, s, row = -1, mm = null) {
    const P = new T.Matrix4().compose(pos, new T.Quaternion().setFromAxisAngle(UP, ry), s.isVector3 ? s : new T.Vector3(s, s, s));
    for (const p of model.parts) { const mt = mm ? mm(p.mat) : p.mat, k = p.geo.uuid + mt.uuid; let e = this.g.get(k); if (!e) this.g.set(k, e = { geo: p.geo, mat: mt, it: [] }); e.it.push({ P, pm: p.m, row, x: pos.x }); }
  }
  build(parent, shadow = true) {
    const out = [], m = new T.Matrix4();
    for (const e of this.g.values()) { const im = new T.InstancedMesh(e.geo, e.mat, e.it.length); e.it.forEach((it, i) => im.setMatrixAt(i, m.multiplyMatrices(it.P, it.pm))); im.castShadow = shadow; im.receiveShadow = true; im.userData.it = e.it; parent.add(im); out.push(im); }
    return out;
  }
}

/* ---------- tuproq kesimi teksturasi ---------- */
const soilCv = document.createElement('canvas'); soilCv.width = 1024; soilCv.height = 256;
const soilTexA = new T.CanvasTexture(soilCv), soilTexB = new T.CanvasTexture(soilCv);
for (const t of [soilTexA, soilTexB]) { t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; }
function drawSoil(moist, snow) {
  const x = soilCv.getContext('2d'), W = 1024, H = 256, r = APP.rng(7);
  const band = (y0, y1, c0, c1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0); };
  band(0, 20, snow > .5 ? '#f4f7fa' : '#6f9a45', snow > .5 ? '#e3e9ef' : '#5a823a');
  band(20, 116, '#4a2f1c', '#3a2416'); band(116, 204, '#a8835a', '#8f6c47'); band(204, 256, '#7d7065', '#5f554c');
  for (let i = 0; i < 900; i++) { const y = 20 + r() * 236, s = 1 + r() * (y > 204 ? 5 : y > 116 ? 2.5 : 1.6); x.fillStyle = y > 204 ? 'rgba(40,34,30,.45)' : y > 116 ? 'rgba(120,90,55,.6)' : 'rgba(25,14,8,.5)'; x.beginPath(); x.ellipse(r() * W, y, s * 1.4, s, 0, 0, 6.283); x.fill(); }
  for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(30,18,10,.55)'; x.lineWidth = 1.4; x.beginPath(); let px = r() * W, py = 22 + r() * 20; x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (r() - .5) * 18; py += 8 + r() * 10; x.lineTo(px, py); } x.stroke(); }
  const dep = 20 + (184 * clamp(moist, 0, 100) / 100), g = x.createLinearGradient(0, 20, 0, dep + 14);
  g.addColorStop(0, 'rgba(74,146,204,.5)'); g.addColorStop(Math.max(0, (dep - 20) / (dep - 6)), 'rgba(74,146,204,.4)'); g.addColorStop(1, 'rgba(74,146,204,0)');
  x.fillStyle = g; x.fillRect(0, 20, W, dep - 6);
  x.fillStyle = 'rgba(150,205,245,.8)'; for (let i = 0; i < 46; i++) { const y = 26 + r() * (dep - 30); x.beginPath(); x.arc(r() * W, y, 1.5 + r() * 2, 0, 6.283); x.fill(); }
  soilTexA.needsUpdate = soilTexB.needsUpdate = true;
}
const sideA = M(0xffffff, { map: soilTexA, flatShading: false, roughness: .95 }), sideB = M(0xffffff, { map: soilTexB, flatShading: false, roughness: .95 }), slabBottom = M(0x2a1a10);
/* maysa: bir tekis yashil emas, dog'li va yo'l-yo'l */
const grassCv = document.createElement('canvas'); grassCv.width = grassCv.height = 256;
{ const x = grassCv.getContext('2d'), r = APP.rng(11); x.fillStyle = '#6f9a45'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const c = r() < .5 ? '95,135,52' : '128,168,72'; g.addColorStop(0, 'rgba(' + c + ',.55)'); g.addColorStop(1, 'rgba(' + c + ',0)');
    x.save(); x.translate(r() * 256, r() * 256); x.scale(18 + r() * 30, 14 + r() * 24); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  for (let i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? 'rgba(70,110,40,.5)' : 'rgba(150,190,90,.45)'; x.fillRect(r() * 256, r() * 256, 1, 2 + r() * 2); } }
const grassTex = new T.CanvasTexture(grassCv); grassTex.colorSpace = T.SRGBColorSpace; grassTex.wrapS = grassTex.wrapT = T.RepeatWrapping; grassTex.anisotropy = 4;
mat.grass.map = grassTex;
const blobCv = document.createElement('canvas'); blobCv.width = blobCv.height = 128;
{ const x = blobCv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(20,12,6,.42)'); g.addColorStop(1, 'rgba(20,12,6,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
const blobTex = new T.CanvasTexture(blobCv); blobTex.colorSpace = T.SRGBColorSpace;
const gilamCv = document.createElement('canvas'); gilamCv.width = 512; gilamCv.height = 432;
{ /* turkman gilami: ko'chki hoshiya, uch qator go'l nusxa */
  const x = gilamCv.getContext('2d'), W = 512, H = 432, R = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, romb = (c, a, b, w, h) => { x.fillStyle = c; x.beginPath(); x.moveTo(a, b - h); x.lineTo(a + w, b); x.lineTo(a, b + h); x.lineTo(a - w, b); x.fill(); };
  const q = '#8f1d26', t = '#1d2c57', k = '#f1e2c2', o = '#d98a2b';
  R(k, 0, 0, W, H); R(t, 8, 8, W - 16, H - 16); R(k, 40, 40, W - 80, H - 80); R(q, 46, 46, W - 92, H - 92);
  for (let i = 0; i < 16; i++) for (const y of [24, H - 24]) { const a = 24 + i * (W - 48) / 15; romb(i % 2 ? o : k, a, y, 11, 11); romb(q, a, y, 5, 5); }
  for (let i = 1; i < 13; i++) for (const a of [24, W - 24]) { const y = 24 + i * (H - 48) / 13; romb(i % 2 ? o : k, a, y, 11, 11); romb(q, a, y, 5, 5); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const a = 106 + c * 100, y = 108 + r * 108; romb(k, a, y, 44, 48); romb(t, a, y, 39, 43); romb(o, a, y, 27, 30); romb(q, a, y, 21, 24); romb(k, a, y, 9, 10); R(k, a - 2, y - 40, 4, 12); R(k, a - 2, y + 28, 4, 12); R(k, a - 36, y - 2, 12, 4); R(k, a + 24, y - 2, 12, 4);
    if (c < 3 && r < 2) { romb(o, a + 50, y + 54, 15, 17); romb(t, a + 50, y + 54, 8, 9); } } }
const gilamTex = new T.CanvasTexture(gilamCv); gilamTex.colorSpace = T.SRGBColorSpace; gilamTex.anisotropy = 4;
mat.gilam = M(0xffffff, { map: gilamTex, flatShading: false });

/* ---------- sahna ---------- */
const world = new T.Group(); sc.add(world);
const dyn = new T.Group(); world.add(dyn);
/* zarracha effektlari (game-vfx): yomgʻir sachrashi, ekin unishi, ayoz yaltirashi */
const VFX = makeVFX(T);
VFX.PRESETS.drip = [{ count: 6, pool: 'norm', speed: [.6, 1.4], spread: 'cone', up: 1.6, life: [.25, .45], size: [.2, .07], color: [0xf4fbff, 0xb4d8f0], alpha: .95, grav: 9, drag: .5, soft: .5 }];
VFX.PRESETS.sprout = [{ count: 10, pool: 'add', speed: [.1, .4], spread: 'ring', up: 1.1, life: [.7, 1.2], size: [.4, .08], color: [0xe4ffb8, 0x3fae3f], alpha: .9, grav: -.3, drag: .6, soft: .6, jitter: .25 }];
VFX.PRESETS.frost = [{ count: 1, pool: 'add', speed: [0, .05], spread: 'sphere', life: [.6, 1.2], size: [.05, .38], color: [0xffffff, 0xbfe4ff], alpha: .95, soft: .3 }];
const fx = new VFX(world, { max: mobile ? 1200 : 2600, lights: 0 });
const fxP = new T.Vector3(); let dripAcc = 0, frostAcc = 0, tFrost = 0;
const fxAt = (x, y, z) => fxP.set(x + dyn.position.x, y, z + dyn.position.z);
let L = 10, D = 7.2, SW = 20, SD = 14, X0 = 0, X1 = 0, Z0 = 0, Z1 = 0, Rb = 12, rowZ = [], beds = [], furrows = [], cropIMs = [], clouds = [], snowP = null, rainL = null, PA = null, built = false;
const grow = { t0: new Map(), on: false };
let clock = 0, cover = 0, tCover = 0, tSun = 2.2, tHemi = .55, tSnow = 0, tRain = 0, tClouds = 1, wind = 3, cloudC = new T.Color(0xffffff), tCloudC = new T.Color(0xffffff), iceT = 0, ice = 0, needShadow = true, night = 0, tNight = 0;

function placeSun() {
  const r = Rb * 1.9, h = Math.cos(sunEl);
  sun.position.set(r * h * Math.sin(sunAz), r * Math.sin(sunEl) + 2, r * h * Math.cos(sunAz));
  rim.position.set(-sun.position.x, Rb * .8, -sun.position.z);
  sun.color.copy(DAYSUN).lerp(GOLD, clamp((.75 - sunEl) / .5, 0, 1) * .75).lerp(MOON, night);
  rim.intensity = .55 * (1 - night * .7);
}
function clear() {
  for (const o of [...dyn.children]) { dyn.remove(o); if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.userData.own) o.geometry.dispose(); }
  new Set(beds.map(b => b.material)).forEach(m => { if (m.map && m.map !== stripeTex) m.map.dispose(); m.dispose(); }); beds = []; furrows = []; cropIMs = []; clouds = [];
}
const stripeTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 32; const x = c.getContext('2d');
  x.fillStyle = '#6b4a30'; x.fillRect(0, 0, 4, 32); x.fillStyle = '#3c2616'; x.fillRect(0, 22, 4, 10); const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; return t; })();
const box = (w, h, d, m, x, y, z, parent = dyn) => { const o = new T.Mesh(gB, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

function build() {
  clear();
  const S = APP.S(), f = DF(), tm = (f.tx + f.tn) / 2, n = S.n, ew = S.ew || .7, cnt = S.cnt || S.rows.map(() => 1), E = cnt.reduce((a, b) => a + b, 0);
  /* haqiqiy oʻlcham: 1 birlik = 1 metr; har boʻlak cnt[i] ta egat, har egat eni ew */
  L = S.len; D = E * ew; let acc = 0;
  const blk = cnt.map(c => { const a = acc; acc += c; return { a, c, zc: -D / 2 + (a + c / 2) * ew }; });
  rowZ = blk.map(b => b.zc);
  X0 = -L / 2 - 4.4; X1 = L / 2 + 8.6; Z0 = -D / 2 - 3.8; Z1 = Math.max(D / 2 + 3.6, Z0 + 11); SW = X1 - X0; SD = Z1 - Z0;
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2; dyn.position.set(-cx, 0, -cz); Rb = Math.hypot(SW, SD) / 2;
  const rr = APP.rng(APP.hash('bogbon' + L + n));
  /* plita */
  soilTexA.repeat.set(SW / 7, 1); soilTexB.repeat.set(SD / 7, 1); grassTex.repeat.set(SW / 6, SD / 6);
  const slab = new T.Mesh(new T.BoxGeometry(SW, 1.5, SD), [sideB, sideB, mat.grass, slabBottom, sideA, sideA]); slab.userData.own = true;
  slab.position.set(cx, -.75, cz); slab.receiveShadow = true; dyn.add(slab);
  const blob = new T.Mesh(new T.PlaneGeometry(SW * 1.35, SD * 1.5), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); blob.userData.own = true;
  blob.rotation.x = -Math.PI / 2; blob.position.set(cx, -2.6, cz); dyn.add(blob);
  /* tomorqa */
  box(L + 1.1, .06, D + .5, mat.base, 0, .03, 0).castShadow = false;
  const each = E <= 160;
  S.rows.forEach((k, i) => {
    const b0 = blk[i], g = new T.Group(); g.visible = false; dyn.add(g); furrows.push(g);
    if (each) {
      const m = M(0x5a3a24);
      for (let e = 0; e < b0.c; e++) {
        const z = -D / 2 + (b0.a + e + .5) * ew;
        const b = box(L, .18, ew * .64, m, 0, .09, z); b.userData.i = i; beds.push(b);
        const w = box(L, .02, ew * .3, mat.furrow, 0, .07, z + ew / 2, g); w.castShadow = false;
      }
    } else {
      const t = stripeTex.clone(); t.needsUpdate = true; t.repeat.set(1, b0.c);
      const m = new T.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 1 });
      const b = box(L, .18, b0.c * ew, m, 0, .09, b0.zc); b.userData.i = i; beds.push(b);
      const w = box(L, .01, b0.c * ew * .98, mat.furrow, 0, .185, b0.zc, g); w.castShadow = false;
    }
  });
  box(.75, .12, D + 1.4, mat.bank, -L / 2 - .9, .06, 0);
  box(.45, .06, D + 1.4, mat.water, -L / 2 - .9, .11, 0).castShadow = false;
  /* ekinlar */
  const RWS = RW(), B = new Batch(), SD0 = (window.AGRO && AGRO.SEED) || {};
  /* tuplar haqiqiy oraliqda; juda koʻp boʻlsa har stride-tupdan biri chiziladi (soni yozuvda aytiladi) */
  const spOf = k => { const q = SD0[k]; return q && q.inrow ? q.inrow : Math.max(APP.CROPS[k].sp, .3); }, lnOf = k => (SD0[k] && SD0[k].inrow && SD0[k].lines) || 1;
  let NP = 0, NT = 0; RWS.forEach((k, i) => { if (k) { const q = blk[i].c * lnOf(k) * Math.max(1, Math.floor(L / spOf(k))); NP += q; NT += q * (MD['E_' + k] ? MD['E_' + k].tri : 0); } });
  const CAP = mobile ? 1600 : 4200, TRI = mobile ? 3e5 : 9e5, stride = Math.max(1, Math.ceil(NP / CAP), Math.ceil(NT / TRI));
  APP.mstat = { P: NP, stride, E }; stageKey = stages();
  RWS.forEach((k, i) => {
    const md = k && MD['E_' + k]; if (!md || (DM() && DM().p < 0)) return; const c = APP.CROPS[k], sp = spOf(k), ln = lnOf(k), per = Math.max(1, Math.floor(L / sp)), r2 = APP.rng(APP.hash(k + i));
    /* oʻsish bosqichi agro hisobdan: nihol kichik, hosil yaqin boʻlsa mevasi bilan */
    const T0 = stageOf(i), g = T0 ? clamp(T0.p / .7, 0, 1) : 1, dm = f.tn < c.frost || (T0 && (T0.status === 'sovuq' || T0.status === 'tugadi'));
    const md1 = T0 && T0.p > .6 && T0.status !== 'reja' || !T0 ? md : md.yosh, sc0 = (KATTA[k] || 1) * (.42 + .58 * Math.pow(g, .7)) * Math.min(1, ew / .7 + .15);
    /* katta dala: chizilgan tuplar ikki yoʻnalishda teng oraliqda va biroz yirikroq, dala siyrak koʻrinmaydi */
    const eStep = clamp(Math.round(Math.sqrt(stride * sp / ew)), 1, blk[i].c), jStep = Math.max(1, Math.round(stride / eStep)), big = Math.min(2.6, Math.pow(stride, .42));
    for (let e = eStep >> 1; e < blk[i].c; e += eStep) for (let l = 0; l < ln; l++) {
      const z = -D / 2 + (blk[i].a + e + .5) * ew + (ln > 1 ? (l - (ln - 1) / 2) * ew * .3 : 0);
      for (let j = 0; j < per; j += jStep) {
        const pos = new T.Vector3(-L / 2 + sp / 2 + j * sp + (r2() - .5) * .04, .18, z + (r2() - .5) * .04), ry = r2() * 6.28, s = (.9 + r2() * .2) * sc0 * big;
        B.add(md1, pos, ry, s, i, dm ? dmg : null);
      }
    }
  });
  const mn = $('#mnote'); if (mn) mn.textContent = 'Maketda ' + E + ' ta egat, haqiqiy oʻlchamda.' + (NP ? ' Jami ~' + NP.toLocaleString('ru-RU') + ' tup' + (stride > 1 ? '; telefon qotmasligi uchun har ' + stride + '-tupdan biri chizilgan.' : ', hammasi chizilgan.') : '');
  cropIMs = B.build(dyn);
  /* atrof */
  const P = new Batch(), put = (name, x, z, s = 1, ry = 0) => { const md = MD[name]; if (md) P.add(md, new T.Vector3(x, 0, z), ry, s); };
  const fx0 = -L / 2 - 1.45, fx1 = L / 2 + .85, fz0 = -D / 2 - .8, fz1 = D / 2 + .8;
  if (MD.U_Panjara) {
    const seg = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), cnt = Math.min(110, Math.ceil(len / 1.25)), ry = Math.atan2(-(bz - az), bx - ax);
      for (let j = 0; j < cnt; j++) { const t = (j + .5) / cnt; P.add(MD.U_Panjara, new T.Vector3(ax + (bx - ax) * t, 0, az + (bz - az) * t), ry, new T.Vector3(len / cnt / 1.2, 1, 1)); } };
    seg(fx1, fz0, fx0, fz0); seg(fx0, fz1, fx1, fz1); seg(fx0, fz0, fx0, fz1); seg(fx1, fz1, fx1, fz0);
  }
  const hx = L / 2 + 4.3, hz = Z0 + 2.1, sx = L / 2 + 4.6, sz = Z1 - 2.15, qx = X0 + 1.5, qz = Z1 - 1.7, tx = X1 - 1.25, tz = Z0 + 6.3;
  const trees = [[X0 + 1.55, Z0 + 1.75], [L / 2 - 1.4, Z0 + 1.35]];
  put('U_Uy', hx, hz); put('U_Sori', sx, sz); put('U_Ishkom', sx, sz); put('U_Quduq', qx, qz, 1, .5); put('U_Tandir', tx, tz, .95, -.5); put('U_Qoriqchi', L / 2 + .36, -D / 2 + .1, 1, -.25);
  put('U_Orik', trees[0][0], trees[0][1], 1, .6); put('U_Tut', trees[1][0], trees[1][1], 1, 2.2);
  /* ayvondan so'riga yo'lak */
  { const a = hz + 3, b = sz - 1.75; if (b > a) { const n = Math.ceil((b - a) / .55); for (let i = 0; i < n; i++) { const o = box(.72 + rr() * .16, .05, .42, mat.path, hx + (sx - hx) * (i + .5) / n + (rr() - .5) * .14, .012, a + (b - a) * (i + .5) / n); o.rotation.y = (rr() - .5) * .35; o.castShadow = false; } } }
  const free = (x, z, m = 0) => !(x > fx0 - .3 - m && x < fx1 + .3 + m && z > fz0 - .3 - m && z < fz1 + .3 + m) && !(Math.abs(x - hx) < 2.9 + m && z < hz + 3.2 + m) && !(Math.abs(x - sx) < 1.6 + m && Math.abs(z - sz) < 1.6 + m) && !(Math.abs(x - hx) < .7 && z > hz)
    && Math.hypot(x - qx, z - qz) > 1 + m && Math.hypot(x - tx, z - tz) > 1.3 + m && trees.every(t => Math.hypot(x - t[0], z - t[1]) > .5 + m);
  const scatter = (name, cnt, s0, s1, m) => { let k = 0, tries = 0; while (k < cnt && tries++ < cnt * 30) { const x = X0 + .35 + rr() * (SW - .7), z = Z0 + .35 + rr() * (SD - .7); if (free(x, z, m)) { put(name, x, z, s0 + rr() * (s1 - s0), rr() * 6.28); k++; } } };
  put('U_Buta', hx - 2.75, hz + 3.1, 1, 1); put('U_Buta', hx + 2.7, hz + 3.05, .9, 2);
  scatter('U_Buta', 3, .8, 1.05, .45); scatter('U_Tosh', 5, .5, .95, .3);
  scatter('U_Ot', Math.min(mobile ? 320 : 900, Math.round(SW * SD * 1.5)), .7, 1.35, 0); scatter('U_Gul', Math.min(mobile ? 14 : 34, Math.round(SW * SD / 9)), .8, 1.1, 0);
  P.build(dyn);
  dyn.add(lamp, lamp2); lamp.position.set(hx, 2.2, hz + 2.4); lamp2.position.set(sx, 2.2, sz);
  /* bulutlar */
  for (let i = 0; i < 3; i++) { const g = new T.Group(); for (let j = 0; j < 4; j++) { const p = new T.Mesh(gI2, mat.cloud), s = [.55, .85, .7, .45][j] * (.9 + rr() * .25); p.scale.set(s * 1.25, s * .8, s); p.position.set([-1, -.25, .6, 1.25][j], s * .5, (rr() - .5) * .35); g.add(p); }
    g.position.set(X0 + rr() * SW, 6.6 + rr() * 1.4, Z0 - 1 + rr() * SD * .3); dyn.add(g); clouds.push(g); }
  /* yog'in zarrachalari */
  const NS = Math.min(mobile ? 900 : 2400, Math.round(SW * SD * 6)), NR = Math.min(mobile ? 700 : 1800, Math.round(SW * SD * 5)), PH = 9;
  const sp = new Float32Array(NS * 3), rp = new Float32Array(NR * 6);
  for (let i = 0; i < NS; i++) { sp[i * 3] = X0 + Math.random() * SW; sp[i * 3 + 1] = Math.random() * PH; sp[i * 3 + 2] = Z0 + Math.random() * SD; }
  for (let i = 0; i < NR; i++) { const x = X0 + Math.random() * SW, y = Math.random() * PH, z = Z0 + Math.random() * SD; rp.set([x, y, z, x, y + .35, z], i * 6); }
  const sG = new T.BufferGeometry(); sG.setAttribute('position', new T.BufferAttribute(sp, 3));
  const rG = new T.BufferGeometry(); rG.setAttribute('position', new T.BufferAttribute(rp, 3));
  snowP = new T.Points(sG, new T.PointsMaterial({ size: .12, map: flake, transparent: true, depthWrite: false, color: 0xffffff })); snowP.userData.own = true; snowP.frustumCulled = false; dyn.add(snowP);
  rainL = new T.LineSegments(rG, new T.LineBasicMaterial({ color: 0x9fbedc, transparent: true, opacity: .55 })); rainL.userData.own = true; rainL.frustumCulled = false; dyn.add(rainL);
  PA = { sp, rp, NS, NR, PH, sv: Float32Array.from({ length: NS }, () => Math.random()) };
  /* yorug'lik soyasi */
  const sh = sun.shadow.camera, e = Rb * 1.05; Object.assign(sh, { left: -e, right: e, top: e, bottom: -e, near: .5, far: Rb * 5 }); sh.updateProjectionMatrix();
  placeSun(); sun.target.position.set(0, 0, 0);
  /* yorliqlar */
  $('#lbls').innerHTML = S.rows.map((_, i) => '<span class="lbl" data-i="' + i + '"></span>').join('');
  lbls = [...document.querySelectorAll('#lbls .lbl')];
  /* xona yorug'ligi (environment) kamroq: quyosh va soya aniqroq, maket "tekis" ko'rinmaydi */
  dyn.traverse(o => { if (o.material) [o.material].flat().forEach(m => { if (m.isMeshStandardMaterial) m.envMapIntensity = .5; }); });
  built = true; needShadow = true;
}
const fc = document.createElement('canvas'); fc.width = fc.height = 32;
{ const x = fc.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
const flake = new T.CanvasTexture(fc);
let lbls = [], watering = [];

/* ekin bosqichi (agro.js timeline) */
let stageKey = '';
/* taqdimotda (APP.demo) kun ob-havosi va oʻsish bosqichi oʻrniga namoyish qiymati */
const DM = () => APP.demo || null, DF = () => APP.demo ? APP.demo.f : APP.V[APP.day];
/* taqdimotda dalada namoyish ekinlari turadi, foydalanuvchi rejasi oʻzgarmaydi */
const RW = () => { const r = APP.S().rows, d = DM(); return d && d.rows ? r.map((_, i) => d.rows[i % d.rows.length]) : r; };
const stageOf = i => { if (DM()) return { p: DM().p, status: 'osish' }; const p = APP.PL && APP.PL[i] && APP.PL[i][APP.day]; return p && p.T; };
const stages = () => (DM() ? 'T' + DM().p : '') + RW().map((k, i) => { const t = k && stageOf(i); return t ? t.status + Math.round(t.p * 10) : '-'; }).join();
/* fasl: Oʻzbekiston taqvimi, kun = oy * 100 + sana */
const SP = new T.Color();
function season(d) {
  const q = (d.getMonth() + 1) * 100 + d.getDate(), in_ = (a, b) => q >= a && q <= b, set = (m, c, on = true) => { mat[m].visible = on; if (c) mat[m].color.set(c); };
  const kuz = in_(1012, 1125), yozi = in_(601, 930);
  set('orik', in_(310, 412) ? 0xffd3dc : kuz ? 0xf0a02c : yozi ? 0x7fae45 : 0x93c74f, in_(310, 1125)); set('orikM', null, in_(601, 712));
  set('tut', kuz ? 0xf2c230 : yozi ? 0x73a83f : 0x9ccc55, in_(401, 1125)); set('tutM', null, in_(515, 620));
  set('tok', kuz ? 0xe08a2e : yozi ? 0x7cab42 : 0xa2cf58, in_(408, 1125)); set('tokM', null, in_(720, 1010));
  set('atir', kuz ? 0xb0a040 : 0x74a848, in_(320, 1125)); set('atirG', null, in_(501, 1020)); set('gulcha', null, in_(325, 1015)); set('yozgi', null, in_(601, 1015)); set('dast', null, in_(325, 1110)); set('gilam', null, in_(325, 1110));
  const w = in_(301, 324) || in_(1101, 1130) ? .5 : in_(325, 1031) ? 0 : 1; mat.grass.color.set(yozi ? 0xefe6c2 : 0xf4efd8).lerp(SP.set(0xe0b98f), w * .85); mat.ot.color.set(yozi ? 0xf0ecc0 : 0xffffff).lerp(SP.set(0xe6bd84), w * .9);
}
function setDay() {
  if (built && stages() !== stageKey) build();
  const dm = DM(); season(DF().d);
  const f = DF(), p = dm ? null : APP.V[APP.day - 1], k = APP.kind(f), S = APP.S();
  tCover = f.type === 'snow' ? 1 : p && p.type === 'snow' && f.tx < 3 ? .75 : f.tn <= -3 ? .18 : 0;
  tSun = { sun: 2.9, heat: 3.3, cloud: 1.3, rain: .9, snow: 1.1 }[k]; tHemi = { sun: .75, heat: .8, cloud: 1.1, rain: 1.1, snow: 1.3 }[k];
  { const live = APP.mode === 'now' && APP.day === 0, h = dm ? dm.hour : live && APP.hour ? APP.hour() : 13, q = sunAt(h); tAz = q.az; tEl = q.el; }
  tNight = dm ? dm.night || 0 : APP.night ? APP.night() : 0; tSun *= 1 - .62 * tNight; tHemi *= 1 - .15 * tNight;
  tSnow = f.type === 'snow' ? clamp(.35 + f.pr / 10, 0, 1) : 0; tRain = f.type === 'rain' ? clamp(.3 + f.pr / 12, 0, 1) : 0;
  tClouds = f.cloud > .8 ? 3 : f.cloud > .5 ? 2 : f.cloud > .2 ? 1 : 0; wind = f.wind;
  tCloudC.set({ sun: 0xffffff, heat: 0xffffff, cloud: 0xeef1f4, rain: 0x8d98a3, snow: 0xd6dce2 }[k]);
  iceT = f.tx <= 0 ? 1 : 0; tFrost = f.tn <= 0 && f.type !== 'snow' ? 1 : 0;
  watering = RW().map((c, i) => dm ? !!(c && dm.water) : !!(c && APP.PL[i] && APP.PL[i][APP.day].w > 0));
  furrows.forEach((w, i) => w.visible = watering[i]);
  beds.forEach(b => b.material.emissive.setHex(APP.sel.has(b.userData.i) ? 0x1d5fa8 : 0));
  drawSoil(dm ? dm.moist : APP.moist(APP.day), tCover);
  labels(); needShadow = true;
}
function labels() {
  const S = APP.S();
  lbls.forEach(el => { const i = +el.dataset.i, c = S.rows[i]; el.classList.toggle('sel', APP.sel.has(i)); el.innerHTML = (i + 1) + '<span class="c"> ' + (c ? APP.CROPS[c].n.toLowerCase() : 'boʻsh') + '</span>' + (watering[i] ? ' <i>● sugʻorish</i>' : ''); });
}
function growRows(rows, delay = 0) {
  if (RM.matches) return;
  const t = clock + delay; rows.forEach((r, j) => grow.t0.set(r, t + j * Math.max(.03, .09 - j * .008))); grow.on = true;
  if (delay) return; /* yangi ekilgan qatorda yashil uchqunlar */
  const S = APP.S(); rows.slice(0, 12).forEach(r => { if (!S.rows[r] || rowZ[r] === undefined) return; const k = Math.max(2, Math.min(6, Math.round(L / 3)));
    for (let q = 0; q < k; q++) fx.burst('sprout', fxAt(-L / 2 + (q + .5) * L / k, .3, rowZ[r]), { scale: Math.max(.6, Math.min(1.6, L / 14)) }); });
}

/* ---------- kamera: anchor'lar orasida sayohat ---------- */
const allA = [...document.querySelectorAll('.anchor')], toolA = $('#a-tool'); let anchors = allA;
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let user = { th: 0, ph: 0, z: 1 }, cur = null;
function target() {
  anchors = allA.filter(a => a.getClientRects().length); if (!anchors.length) return null;
  const H = innerHeight, vc = H * .5, rs = anchors.map(a => a.getBoundingClientRect());
  let i = 0; for (let j = 0; j < rs.length; j++) if (rs[j].top + rs[j].height / 2 <= vc) i = j;
  const j2 = Math.min(i + 1, rs.length - 1), a = rs[i], b = rs[j2], ca = a.top + a.height / 2, cb = b.top + b.height / 2;
  let t = (j2 === i || ca > vc) ? 0 : clamp((vc - ca) / (cb - ca), 0, 1); t = easeIO(t);
  const A = anchors[i].dataset, Bd = anchors[j2].dataset, lerp = (x, y) => x + (y - x) * t;
  const tw = anchors[j2] === toolA ? (anchors[i] === toolA ? 1 : t) : 0;
  return { cx: lerp(a.left + a.width / 2, b.left + b.width / 2), cy: lerp(ca, cb), s: lerp(Math.min(a.width, a.height * 1.25), Math.min(b.width, b.height * 1.25)),
    th: lerp(+A.th, +Bd.th) + user.th * tw, ph: lerp(+A.ph, +Bd.ph) + user.ph * tw, k: lerp(+A.k, +Bd.k) * (1 + (user.z - 1) * tw), tool: tw, i, t };
}
/* tool bo'limida aylantirish, zoom, tanlash */
const pts = new Map(); let mv = 0, pd = 0;
const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
toolA.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; toolA.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); mv = 0; if (pts.size === 2) pd = dist(); });
toolA.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; mv += Math.abs(dx) + Math.abs(dy);
  if (pts.size === 1) { user.th -= dx * .008; if (e.pointerType !== 'touch') user.ph = clamp(user.ph - dy * .005, -.55, .4); }
  else if (pts.size === 2) { const d = dist(); if (pd) user.z = clamp(user.z * pd / d, .45, 2.2); pd = d; } });
const up = e => { if (pts.has(e.pointerId) && pts.size === 1 && mv < 6 && e.type === 'pointerup') pick(e); pts.delete(e.pointerId); pd = 0; };
toolA.addEventListener('pointerup', up); toolA.addEventListener('pointercancel', up);
toolA.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); user.z = clamp(user.z * (1 + e.deltaY * .0015), .45, 2.2); }, { passive: false });
$('#zin').onclick = () => user.z = clamp(user.z * .8, .45, 2.2); $('#zout').onclick = () => user.z = clamp(user.z * 1.25, .45, 2.2);
$('#zre').onclick = () => { user = { th: 0, ph: 0, z: 1 }; };
const ray = new T.Raycaster(), nv = new T.Vector2();
function pick(e) { nv.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(nv, cam); const h = ray.intersectObjects(beds)[0]; if (h) APP.toggle(h.object.userData.i); }

/* ---------- kadr ---------- */
const nvC = new T.Vector3(), v3 = new T.Vector3(), mtx = new T.Matrix4(), sm = new T.Matrix4();
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
  if (!built) return;
  const tg = target(); if (!tg) { cv.style.visibility = 'hidden'; lbls.forEach(el => el.style.display = 'none'); cur = null; return; }
  if (APP.jump) { APP.jump = false; cur = null; }
  const W = innerWidth, H = innerHeight, a = cur ? 1 - Math.exp(-dt * 9) : 1;
  if (!cur) cur = { ...tg }; for (const k of ['cx', 'cy', 's', 'th', 'ph', 'k', 'tool']) cur[k] += (tg[k] - cur[k]) * a;
  const off = cur.cy + cur.s * .7 < -40 || cur.cy - cur.s * .7 > H + 40;
  cv.style.visibility = off ? 'hidden' : 'visible';
  if (off) { lbls.forEach(el => el.style.display = 'none'); return; }   // maket ekrandan tashqarida: yorliqlar chap tepada qolib ketmasin
  /* kamera */
  const d = Rb * cur.k * H / (Math.tan(cam.fov * Math.PI / 360) * Math.max(160, cur.s) * 1.02);
  cam.aspect = W / H; cam.near = Math.max(.3, d - Rb * 3); cam.far = d + Rb * 4;
  cam.position.set(d * Math.sin(cur.ph) * Math.sin(cur.th), d * Math.cos(cur.ph) + .6, d * Math.sin(cur.ph) * Math.cos(cur.th));
  cam.lookAt(0, .6, 0); cam.setViewOffset(W, H, W / 2 - cur.cx, H / 2 - cur.cy, W, H); cam.updateProjectionMatrix();
  /* ob-havo */
  const b = 1 - Math.exp(-dt * 2.5), mo = !RM.matches;
  sun.intensity += (tSun - sun.intensity) * b; hemi.intensity += (tHemi - hemi.intensity) * b;
  if (Math.abs(tAz - sunAz) + Math.abs(tEl - sunEl) > .002) { sunAz += (tAz - sunAz) * b; sunEl += (tEl - sunEl) * b; placeSun(); needShadow = true; }
  if (Math.abs(tNight - night) > .002) { night += (tNight - night) * b; placeSun(); hemi.color.copy(DAYSKY).lerp(NSKY, night); fill.intensity = .35 * (1 - night * .6);
    mat.shisha.emissive.copy(LAMP).multiplyScalar(night * 2.2); lamp.intensity = night * 22; lamp2.intensity = night * 12; R.toneMappingExposure = 1 - night * .12; }
  const pc = cover; cover += (tCover - cover) * (1 - Math.exp(-dt * (APP.demo ? 3.5 : 1.1))); ice += (iceT - ice) * b;
  uCov.value = cover * .95; needShadow = needShadow || Math.abs(pc - cover) > .01;
  mat.water.color.setHex(0x3b8fd6).lerp(ICE, ice); mat.water.emissive.setHex(ice > .5 ? 0x000000 : 0x0a2440);
  cloudC.lerp(tCloudC, b); mat.cloud.color.copy(cloudC);
  clouds.forEach((g, i) => { g.visible = i < tClouds;
    /* bulut kamera bilan dala orasiga tushsa, kichrayib yoʻqoladi */
    g.getWorldPosition(v3); const near = d - v3.sub(cam.position).dot(cam.getWorldDirection(nvC)); g.scale.setScalar(Math.max(.001, g.scale.x + (clamp(1 - (near - Rb * .25) / (Rb * .3), 0, 1) * Math.max(1, Rb / 14) - g.scale.x) * b)); if (mo) { g.position.x += dt * (.25 + wind * .06); if (g.position.x > X1 + 2) g.position.x = X0 - 2; } });
  if (PA) {
    const ns = Math.round(PA.NS * tSnow), nr = Math.round(PA.NR * tRain), { sp, rp, sv, PH } = PA;
    snowP.geometry.setDrawRange(0, ns); rainL.geometry.setDrawRange(0, nr * 2); snowP.visible = ns > 0; rainL.visible = nr > 0;
    if (mo && ns) { for (let i = 0; i < ns; i++) { const j = i * 3; sp[j + 1] -= dt * (.7 + sv[i] * .8); sp[j] += Math.sin(clock * .8 + i) * dt * .3 + dt * wind * .04; if (sp[j + 1] < 0) { sp[j + 1] = PH; sp[j] = X0 + Math.random() * SW; } if (sp[j] > X1) sp[j] = X0; } snowP.geometry.attributes.position.needsUpdate = true; }
    if (mo && nr) { const sl = wind * .015; for (let i = 0; i < nr; i++) { const j = i * 6; let y = rp[j + 1] - dt * 15; if (y < 0) y += PH; rp[j + 1] = y; rp[j + 4] = y + .35; rp[j + 3] = rp[j] - sl; } rainL.geometry.attributes.position.needsUpdate = true; }
  }
  mat.furrow.opacity = .62 + (mo ? Math.sin(clock * 3) * .15 : 0);
  if (mo) { /* yomgʻir yerga tushib sachraydi; ayozda yer yaltiraydi */
    const fs = Math.max(.6, Math.min(1.6, SW / 22));
    dripAcc += tRain * Math.min(mobile ? 35 : 70, SW * SD * .3) * dt;
    while (dripAcc >= 1) { dripAcc--; const onF = Math.random() < .7; fx.burst('drip', fxAt(onF ? (Math.random() - .5) * L : X0 + Math.random() * SW, onF ? .19 : .01, onF ? (Math.random() - .5) * D : Z0 + Math.random() * SD), { scale: fs }); }
    frostAcc += tFrost * (1 - night * .5) * Math.min(mobile ? 10 : 20, SW * SD * .08) * dt;
    while (frostAcc >= 1) { frostAcc--; fx.burst('frost', fxAt(X0 + Math.random() * SW, .05, Z0 + Math.random() * SD), { scale: fs }); }
  }
  fx.update(dt);
  /* o'sish */
  if (grow.on) {
    let any = false;
    for (const im of cropIMs) { const it = im.userData.it; for (let i = 0; i < it.length; i++) { const o = it[i], t0 = grow.t0.get(o.row); if (t0 === undefined) continue;
      let g = (clock - t0 - (o.x + L / 2) / L * .35) / .6; if (g < 1) any = true; g = clamp(g, 0, 1);
      const s = g <= 0 ? 1e-4 : 1 + 2.2 * Math.pow(g - 1, 3) + 1.2 * Math.pow(g - 1, 2);
      sm.makeScale(s, s, s); mtx.copy(o.P).multiply(sm).multiply(o.pm); im.setMatrixAt(i, mtx); } im.instanceMatrix.needsUpdate = true; }
    if (!any) { grow.on = false; grow.t0.clear(); } needShadow = true;
  }
  if (needShadow) { R.shadowMap.needsUpdate = true; needShadow = false; }
  const tr = toolA.getBoundingClientRect(), clip = cur.tool > .5;
  R.setScissorTest(false); if (clip) { R.clear(); R.setScissorTest(true); R.setScissor(tr.left, H - tr.bottom, tr.width, tr.height); }
  R.render(sc, cam); R.setScissorTest(false);
  /* yorliqlar: faqat tool bo'limida */
  const show = cur.tool > .85; let short = tr.width < 560; const pos = [];
  lbls.forEach(el => { const i = +el.dataset.i; if (!show || rowZ[i] === undefined) { pos[i] = null; return; }
    v3.set(-L / 2 - .15, .38, rowZ[i]); dyn.localToWorld(v3); v3.project(cam);
    const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H;
    pos[i] = (v3.z > 1 || x < tr.left + 60 || x > tr.right || y < tr.top + 50 || y > tr.bottom - 10) ? null : [x, y]; });
  const ys = pos.filter(Boolean).map(p => p[1]).sort((a, b) => a - b);
  let gap = 1e9; for (let k = 1; k < ys.length; k++) gap = Math.min(gap, ys[k] - ys[k - 1]);
  if (gap < 25 || pos.some(p => p && p[0] < tr.left + 170)) short = true; const none = gap < 17;
  $('#lbls').style.clipPath = show ? 'inset(' + Math.max(0, tr.top) + 'px ' + Math.max(0, W - tr.right) + 'px ' + Math.max(0, H - tr.bottom) + 'px ' + Math.max(0, tr.left) + 'px)' : '';
  lbls.forEach(el => { const p = pos[+el.dataset.i]; if (!p || none) { el.style.display = 'none'; return; }
    el.classList.toggle('short', short); el.style.display = ''; el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px) translate(-100%,-50%)'; });
}

/* ---------- yuklash ---------- */
const loader = new GLTFLoader(); let done = 0;
APP.loadProgress(0);
await new Promise(res => { if (window.MODELS) return res(); const sc = document.createElement('script'); sc.src = (window.BOGBON_CDN || '') + 'js/models.js'; sc.onload = sc.onerror = res; document.head.appendChild(sc); });
const b64 = nm => { const s = atob(window.MODELS[nm]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
await Promise.all(NAMES.map(nm => (window.MODELS && window.MODELS[nm] ? loader.parseAsync(b64(nm), '') : loader.loadAsync('models/' + nm + '.glb')).then(g => { MD[nm] = prep(g.scene, nm); }).catch(() => {}).finally(() => APP.loadProgress(++done / NAMES.length))));
fx.fitCamera(cam, R); addEventListener('resize', () => fx.fitCamera(cam, R));
APP.G = { build, setDay, grow: rows => growRows(rows), fx: () => fx.count };
build(); setDay();
const S0 = APP.S();
growRows(S0.rows.map((_, i) => i), (APP.introDelay || 0) + .35);
if (window.gsap && !RM.matches) gsap.from(world.position, { y: -1.4, duration: 1.3, delay: APP.introDelay || 0, ease: 'power3.out' });
if (window.gsap && !RM.matches) gsap.from(world.scale, { x: .9, y: .9, z: .9, duration: 1.3, delay: APP.introDelay || 0, ease: 'power3.out' });
APP.G.info = () => ({ calls: R.info.render.calls, tri: R.info.render.triangles, geo: R.info.memory.geometries, tex: R.info.memory.textures });
R.setAnimationLoop(frame);
