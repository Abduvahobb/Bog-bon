/* vfx.js - particle effects for three.js games (classic script, works over file://, no textures needed).
 * Sets window.VFX. Needs the global THREE (r149 UMD or newer).
 *
 *   const vfx = new VFX(scene, { max: 4000 });
 *   vfx.burst('explosion', pos)          // one-shot presets: explosion, sparks, hit, dust, smoke, magic, coins, heal, splash
 *   const orb = vfx.orb(pos, { color: 0x88aaff })   // looping glowing energy orb (Effekseer-style), orb.stop()
 *   const fire = vfx.emitter('fire', pos)           // looping: fire, smoke, magic, trail; .follow(object), .stop()
 *   vfx.ring(pos, { color, radius })     // shockwave ring on the ground
 *   vfx.flash(pos, { color, intensity }) // short point-light flash (pooled, max 4)
 *   vfx.shake(camera, .4)                // camera shake, call vfx.update(dt, camera) each frame
 *   vfx.update(dt)                       // every frame
 *
 * Two particle pools: additive (fire, sparks, glow) and normal (smoke, dust). One draw call each.
 */
// game-vfx skill asosida: THREE bundle'dan uzatiladi
export function makeVFX(THREE) {
  'use strict';

  const VERT = `
    attribute float aSize; attribute vec4 aColor; attribute float aSoft;
    varying vec4 vColor; varying float vSoft;
    uniform float uScale;
    void main() {
      vColor = aColor; vSoft = aSoft;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = aSize * uScale / max(0.1, -mv.z);
      gl_Position = projectionMatrix * mv;
    }`;
  const FRAG = `
    varying vec4 vColor; varying float vSoft;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      if (d > 1.0) discard;
      float a = 1.0 - smoothstep(1.0 - vSoft, 1.0, d);   // soft = 1: glow blob, soft = .2: hard dot (sparks)
      a *= a;
      gl_FragColor = vec4(vColor.rgb, vColor.a * a);
    }`;

  class Pool {
    constructor(scene, max, blending) {
      this.max = max; this.n = 0;
      this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
      this.col = new Float32Array(max * 4); this.size = new Float32Array(max); this.soft = new Float32Array(max);
      this.life = new Float32Array(max); this.age = new Float32Array(max);
      this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
      this.c0 = new Float32Array(max * 3); this.c1 = new Float32Array(max * 3); this.a0 = new Float32Array(max);
      this.grav = new Float32Array(max); this.drag = new Float32Array(max);
      const g = new THREE.BufferGeometry();
      this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
      this.aCol = new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage);
      this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
      this.aSoft = new THREE.BufferAttribute(this.soft, 1).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('position', this.aPos); g.setAttribute('aColor', this.aCol);
      g.setAttribute('aSize', this.aSize); g.setAttribute('aSoft', this.aSoft);
      g.setDrawRange(0, 0);
      this.mat = new THREE.ShaderMaterial({
        uniforms: { uScale: { value: 300 } }, vertexShader: VERT, fragmentShader: FRAG,
        transparent: true, depthWrite: false, blending,
      });
      this.points = new THREE.Points(g, this.mat);
      this.points.frustumCulled = false;
      this.points.renderOrder = blending === THREE.AdditiveBlending ? 11 : 10;
      scene.add(this.points);
    }

    spawn(p) {
      if (this.n >= this.max) return; // full: drop (never stall the frame)
      const i = this.n++, i3 = i * 3;
      this.pos[i3] = p.x; this.pos[i3 + 1] = p.y; this.pos[i3 + 2] = p.z;
      this.vel[i3] = p.vx; this.vel[i3 + 1] = p.vy; this.vel[i3 + 2] = p.vz;
      this.life[i] = p.life; this.age[i] = 0; this.s0[i] = p.s0; this.s1[i] = p.s1; this.a0[i] = p.a;
      this.c0[i3] = p.c0.r; this.c0[i3 + 1] = p.c0.g; this.c0[i3 + 2] = p.c0.b;
      this.c1[i3] = p.c1.r; this.c1[i3 + 1] = p.c1.g; this.c1[i3 + 2] = p.c1.b;
      this.grav[i] = p.grav; this.drag[i] = p.drag; this.soft[i] = p.soft;
    }

    _kill(i) { // swap with last
      const j = --this.n; if (i === j) return;
      const cp3 = a => { a[i * 3] = a[j * 3]; a[i * 3 + 1] = a[j * 3 + 1]; a[i * 3 + 2] = a[j * 3 + 2]; };
      cp3(this.pos); cp3(this.vel); cp3(this.c0); cp3(this.c1);
      for (const a of [this.life, this.age, this.s0, this.s1, this.a0, this.grav, this.drag, this.soft]) a[i] = a[j];
    }

    update(dt) {
      for (let i = 0; i < this.n; i++) {
        const t = (this.age[i] += dt) / this.life[i];
        if (t >= 1) { this._kill(i); i--; continue; }
        const i3 = i * 3, i4 = i * 4, dr = Math.exp(-this.drag[i] * dt);
        this.vel[i3] *= dr; this.vel[i3 + 1] = this.vel[i3 + 1] * dr - this.grav[i] * dt; this.vel[i3 + 2] *= dr;
        this.pos[i3] += this.vel[i3] * dt; this.pos[i3 + 1] += this.vel[i3 + 1] * dt; this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
        this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * t;
        this.col[i4] = this.c0[i3] + (this.c1[i3] - this.c0[i3]) * t;
        this.col[i4 + 1] = this.c0[i3 + 1] + (this.c1[i3 + 1] - this.c0[i3 + 1]) * t;
        this.col[i4 + 2] = this.c0[i3 + 2] + (this.c1[i3 + 2] - this.c0[i3 + 2]) * t;
        const fadeIn = Math.min(1, t * 12);            // quick fade in, smooth fade out
        this.col[i4 + 3] = this.a0[i] * fadeIn * (1 - t) * (1 - t * 0.3);
      }
      this.points.geometry.setDrawRange(0, this.n);
      for (const a of [this.aPos, this.aCol, this.aSize, this.aSoft]) { a.needsUpdate = true; }
    }
  }

  // The particle shader writes colours straight to the screen (sRGB). If colour management converted a hex
  // colour to linear, convert it back so 0xff8000 looks like 0xff8000.
  const CM = THREE.ColorManagement, MANAGED = CM && (CM.enabled === true || CM.legacyMode === false);
  const C = c => { if (c instanceof THREE.Color) return c; const k = new THREE.Color(c); return MANAGED ? k.convertLinearToSRGB() : k; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function sphereDir(out) { // random unit vector
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    out.x = r * Math.cos(th); out.y = u; out.z = r * Math.sin(th); return out;
  }

  /* Preset = list of layers. Each layer: count, pool ('add'|'norm'), speed [min,max], up (extra upward speed),
     spread ('sphere'|'hemi'|'cone'|'ring'), life [min,max], size [start,end] (world-ish units), color [start,end],
     alpha, grav, drag, soft (1 glow .. .2 hard), jitter (spawn radius). */
  const PRESETS = {
    explosion: [
      { count: 1, pool: 'add', speed: [0, 0], life: [0.18, 0.22], size: [4, 7], color: [0xffffff, 0xffc060], alpha: 1, soft: 1 },     // flash core
      { count: 40, pool: 'add', speed: [2, 7], spread: 'sphere', life: [0.35, 0.8], size: [5, 1.5], color: [0xfff0a0, 0xff3a00], alpha: 1, drag: 3, soft: 1, jitter: 0.4 }, // fireball
      { count: 50, pool: 'add', speed: [8, 18], spread: 'sphere', up: 3, life: [0.4, 1.0], size: [0.5, 0.15], color: [0xffffc0, 0xff6000], alpha: 1, grav: 14, drag: 1.2, soft: 0.25 }, // sparks
      { count: 26, pool: 'norm', speed: [1, 3.5], spread: 'hemi', up: 1.5, life: [1.2, 2.4], size: [2, 6], color: [0x3a3330, 0x8a8580], alpha: 0.55, grav: -0.6, drag: 1.5, soft: 1, jitter: 0.8 }, // smoke
      { count: 16, pool: 'norm', speed: [4, 9], spread: 'hemi', up: 5, life: [0.6, 1.1], size: [0.35, 0.3], color: [0x3b2a1c, 0x3b2a1c], alpha: 1, grav: 18, drag: 0.5, soft: 0.3 }, // debris
    ],
    sparks: [{ count: 30, pool: 'add', speed: [4, 10], spread: 'hemi', up: 2, life: [0.25, 0.6], size: [0.35, 0.1], color: [0xffffd0, 0xff8000], alpha: 1, grav: 12, drag: 1.5, soft: 0.25 }],
    hit: [
      { count: 1, pool: 'add', speed: [0, 0], life: [0.12, 0.14], size: [1, 1.8], color: [0xffffff, 0xffe0a0], alpha: 1, soft: 1 },
      { count: 14, pool: 'add', speed: [5, 9], spread: 'sphere', life: [0.15, 0.3], size: [0.3, 0.1], color: [0xffffff, 0xffc040], alpha: 1, drag: 4, soft: 0.25 },
    ],
    dust: [{ count: 22, pool: 'norm', speed: [1.5, 4], spread: 'hemi', up: 1.2, life: [0.8, 1.6], size: [1.2, 4], color: [0x8a6a48, 0xb8a080], alpha: 0.7, grav: 1.5, drag: 2.5, soft: 1, jitter: 0.6 }],
    smoke: [{ count: 10, pool: 'norm', speed: [0.3, 1], spread: 'hemi', up: 1.2, life: [1.5, 3], size: [1.5, 5], color: [0x555555, 0x9a9a9a], alpha: 0.45, grav: -0.3, drag: 1, soft: 1, jitter: 0.3 }],
    magic: [
      { count: 30, pool: 'add', speed: [1, 3], spread: 'sphere', life: [0.5, 1.1], size: [0.6, 0.05], color: [0xd0b0ff, 0x6040ff], alpha: 1, grav: -1.5, drag: 2, soft: 0.6 },
      { count: 1, pool: 'add', speed: [0, 0], life: [0.3, 0.35], size: [2, 3.5], color: [0xb090ff, 0x4020a0], alpha: 0.8, soft: 1 },
    ],
    heal: [{ count: 24, pool: 'add', speed: [0.2, 0.8], spread: 'ring', up: 2.2, life: [0.8, 1.4], size: [0.5, 0.1], color: [0xb0ffb0, 0x20c040], alpha: 1, grav: -0.5, drag: 0.5, soft: 0.6, jitter: 0.7 }],
    coins: [{ count: 16, pool: 'add', speed: [2, 4], spread: 'cone', up: 5, life: [0.6, 1], size: [0.45, 0.3], color: [0xfff080, 0xffb000], alpha: 1, grav: 14, drag: 0.5, soft: 0.35 }],
    splash: [
      { count: 30, pool: 'norm', speed: [1.5, 4], spread: 'cone', up: 5, life: [0.5, 0.9], size: [0.35, 0.15], color: [0xe0f4ff, 0x80c0e0], alpha: 0.9, grav: 14, drag: 0.5, soft: 0.5 },
      { count: 8, pool: 'norm', speed: [0.5, 1.5], spread: 'ring', life: [0.6, 1], size: [1, 3], color: [0xffffff, 0xa0d8f0], alpha: 0.5, drag: 2, soft: 1 },
    ],
    // looping emitters (rate per second)
    fire: [
      { rate: 60, pool: 'add', speed: [0.3, 1], spread: 'cone', up: 2.2, life: [0.4, 0.9], size: [1.6, 0.3], color: [0xffe080, 0xff2a00], alpha: 0.9, grav: -1, drag: 1, soft: 1, jitter: 0.25 },
      { rate: 8, pool: 'norm', speed: [0.2, 0.6], spread: 'cone', up: 1.5, life: [1.5, 2.5], size: [1, 3.5], color: [0x333333, 0x777777], alpha: 0.35, grav: -0.4, drag: 0.6, soft: 1, offsetY: 0.8 },
      { rate: 6, pool: 'add', speed: [0.5, 1.5], spread: 'cone', up: 3, life: [0.6, 1.2], size: [0.15, 0.05], color: [0xffd080, 0xff6000], alpha: 1, grav: -0.5, drag: 0.4, soft: 0.25 },
    ],
    trail: [{ rate: 80, pool: 'add', speed: [0, 0.3], spread: 'sphere', life: [0.25, 0.45], size: [0.9, 0.1], color: [0xa0d0ff, 0x2050ff], alpha: 0.9, drag: 2, soft: 1 }],
  };

  class VFX {
    constructor(scene, o = {}) {
      this.scene = scene;
      const max = o.max ?? 4000;
      this.add = new Pool(scene, Math.ceil(max * 0.6), THREE.AdditiveBlending);
      this.norm = new Pool(scene, Math.floor(max * 0.4), THREE.NormalBlending);
      this.emitters = []; this.rings = []; this._shake = 0; this._shakeOff = new THREE.Vector3();
      this.lights = [];
      for (let i = 0; i < (o.lights ?? 4); i++) {
        const l = new THREE.PointLight(0xffaa55, 0, 12, 2); l.visible = false; scene.add(l); this.lights.push({ l, t: 0, dur: 0, peak: 0 });
      }
      this._d = new THREE.Vector3(); this._c0 = new THREE.Color(); this._c1 = new THREE.Color();
      this.setPixelScale(o.pixelScale ?? (window.innerHeight || 720) * 0.87); // fov 60; call fitCamera() for exact
    }

    /** Particle sizes are in world units. Call fitCamera on start and on resize (pixel ratio and fov matter). */
    setPixelScale(s) { this.add.mat.uniforms.uScale.value = s; this.norm.mat.uniforms.uScale.value = s; }
    fitCamera(camera, renderer) {
      const h = renderer.domElement.height; this.setPixelScale(h / (2 * Math.tan((camera.fov * Math.PI / 180) / 2)));
    }

    _layer(L, pos, o, n) {
      const pool = L.pool === 'norm' ? this.norm : this.add, d = this._d, scale = o.scale ?? 1;
      const c0 = this._c0.copy(C(o.color ? o.color : L.color[0])), c1 = this._c1.copy(C(o.color2 ? o.color2 : L.color[1]));
      if (o.color && !o.color2) c1.copy(C(o.color)).multiplyScalar(0.35); // custom colour: fade to a darker tone
      for (let k = 0; k < n; k++) {
        switch (L.spread) {
          case 'hemi': sphereDir(d); d.y = Math.abs(d.y); break;
          case 'cone': d.set(rnd(-0.35, 0.35), 1, rnd(-0.35, 0.35)).normalize(); break;
          case 'ring': { const a = Math.random() * Math.PI * 2; d.set(Math.cos(a), 0, Math.sin(a)); break; }
          case 'sphere': sphereDir(d); break;
          default: d.set(0, 0, 0);
        }
        const sp = rnd(L.speed[0], L.speed[1]) * scale, j = (L.jitter || 0) * scale;
        const jx = j ? rnd(-j, j) : 0, jy = j ? rnd(-j, j) * 0.5 : 0, jz = j ? rnd(-j, j) : 0;
        pool.spawn({
          x: pos.x + jx + (L.spread === 'ring' ? d.x * j : 0), y: pos.y + jy + (L.offsetY || 0) * scale, z: pos.z + jz + (L.spread === 'ring' ? d.z * j : 0),
          vx: d.x * sp, vy: d.y * sp + (L.up || 0) * scale * rnd(0.6, 1.2), vz: d.z * sp,
          life: rnd(L.life[0], L.life[1]), s0: L.size[0] * scale * rnd(0.8, 1.2), s1: L.size[1] * scale * rnd(0.8, 1.2),
          c0, c1, a: L.alpha ?? 1, grav: (L.grav || 0) * scale, drag: L.drag || 0, soft: L.soft ?? 1,
        });
      }
    }

    /** One-shot effect. o: { scale, color, color2, count (multiplier), light: false, shake: false } */
    burst(name, pos, o = {}) {
      const P = PRESETS[name]; if (!P) throw new Error('VFX: unknown preset ' + name);
      for (const L of P) if (L.count) this._layer(L, pos, o, Math.max(1, Math.round(L.count * (o.count ?? 1))));
      if (name === 'explosion' && o.light !== false) this.flash(pos, { color: 0xff9040, intensity: 40 * (o.scale ?? 1), dur: 0.35 });
      if (name === 'explosion' && o.ring !== false) this.ring(pos, { color: 0xffb070, radius: 6 * (o.scale ?? 1) });
      if (name === 'magic' && o.light !== false) this.flash(pos, { color: o.color ?? 0x9070ff, intensity: 12, dur: 0.3 });
      if (o.shake && this.camera) this.shake(this.camera, o.shake);
      return this;
    }

    /** Looping effect. Returns { position, follow(obj, offset), stop(), rate } */
    emitter(name, pos, o = {}) {
      const P = PRESETS[name]; if (!P) throw new Error('VFX: unknown preset ' + name);
      const e = { name, layers: P, o, acc: P.map(() => 0), position: new THREE.Vector3().copy(pos), alive: true, rate: o.rate ?? 1, target: null, offset: new THREE.Vector3() };
      e.follow = (obj, off) => { e.target = obj; if (off) e.offset.copy(off); return e; };
      e.stop = () => { e.alive = false; };
      this.emitters.push(e);
      return e;
    }

    /** Glowing energy orb: pulsing core + swirling sparks + light. Returns emitter-like { position, stop() }. */
    orb(pos, o = {}) {
      const color = C(o.color ?? 0x7fb0ff), r = o.radius ?? 1;
      const core = [
        { rate: 40, pool: 'add', speed: [0, 0.2], spread: 'sphere', life: [0.15, 0.3], size: [1.6 * r, 2.2 * r], color: [color.clone().lerp(new THREE.Color(1, 1, 1), 0.7), color], alpha: 0.6, soft: 1 },
        { rate: 70, pool: 'add', speed: [2.5 * r, 4 * r], spread: 'sphere', life: [0.2, 0.45], size: [0.35 * r, 0.05], color: [0xffffff, color], alpha: 1, drag: 3, soft: 0.3, jitter: 0.3 * r },
        { rate: 25, pool: 'add', speed: [0.2, 0.6], spread: 'sphere', life: [0.6, 1.2], size: [0.25 * r, 0.05], color: [color, color.clone().multiplyScalar(0.3)], alpha: 0.9, grav: -0.8, drag: 0.5, soft: 0.5, jitter: 1.2 * r },
      ];
      const e = this.emitter('trail', pos); e.layers = core; e.acc = core.map(() => 0); e.o = {};
      const L = this.lights.find(x => x.dur === 0 && !x.loop) || this.lights[0];
      L.loop = true; L.l.color.copy(color); L.l.visible = true; L.l.distance = 10 * r;
      e.light = L; e.pulse = o.pulse ?? true;
      const stop = e.stop; e.stop = () => { stop(); L.loop = false; L.l.visible = false; L.l.intensity = 0; };
      return e;
    }

    ring(pos, o = {}) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48),
        new THREE.MeshBasicMaterial({ color: o.color ?? 0xffffff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.position.set(pos.x, pos.y + 0.1, pos.z); m.scale.setScalar(0.1);
      this.scene.add(m); this.rings.push({ m, t: 0, dur: o.dur ?? 0.5, r: o.radius ?? 5 });
    }

    flash(pos, o = {}) {
      const L = this.lights.find(x => !x.loop && x.dur === 0) || this.lights.filter(x => !x.loop).sort((a, b) => a.t - b.t)[0];
      if (!L) return;
      L.l.position.copy(pos); L.l.position.y += 1; L.l.color.set(o.color ?? 0xffaa55); L.l.visible = true;
      L.t = 0; L.dur = o.dur ?? 0.3; L.peak = o.intensity ?? 20;
    }

    shake(camera, amount = 0.4) { this.camera = camera; this._shake = Math.max(this._shake, amount); }

    update(dt, camera) {
      dt = Math.min(dt, 0.05);
      for (let i = this.emitters.length - 1; i >= 0; i--) {
        const e = this.emitters[i];
        if (!e.alive) { this.emitters.splice(i, 1); continue; }
        if (e.target) e.target.getWorldPosition(e.position).add(e.offset);
        e.layers.forEach((L, k) => {
          e.acc[k] += (L.rate || 0) * e.rate * dt;
          const n = Math.floor(e.acc[k]); if (n > 0) { e.acc[k] -= n; this._layer(L, e.position, e.o, n); }
        });
        if (e.light) { e.light.l.position.copy(e.position); e.light.l.intensity = (e.pulse ? 6 + Math.sin(performance.now() * 0.012) * 2 : 6); }
      }
      this.add.update(dt); this.norm.update(dt);
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const R = this.rings[i], t = (R.t += dt) / R.dur;
        if (t >= 1) { this.scene.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); this.rings.splice(i, 1); continue; }
        const e = 1 - (1 - t) ** 3; R.m.scale.setScalar(0.1 + e * R.r); R.m.material.opacity = 0.8 * (1 - t);
      }
      for (const L of this.lights) {
        if (L.loop || L.dur === 0) continue;
        const t = (L.t += dt) / L.dur;
        if (t >= 1) { L.dur = 0; L.l.intensity = 0; L.l.visible = false; } else L.l.intensity = L.peak * (1 - t) ** 2;
      }
      const cam = camera || this.camera;
      if (cam) { // shake: undo last offset, apply a new one
        cam.position.sub(this._shakeOff);
        if (this._shake > 0.001) {
          this._shakeOff.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(this._shake * 0.5);
          this._shake *= Math.exp(-8 * dt);
        } else this._shakeOff.set(0, 0, 0);
        cam.position.add(this._shakeOff);
      }
    }

    get count() { return this.add.n + this.norm.n; }
  }

  VFX.PRESETS = PRESETS;
  return VFX;
}
