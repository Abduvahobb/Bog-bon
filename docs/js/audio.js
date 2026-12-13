// Game audio manager for classic <script> games: buses, mobile unlock, procedural SFX (no files),
// sample loading, pitch/volume variation, voice limits, 3D positional sound tied to a three.js camera,
// music crossfade and ducking.  window.GameAudio = new GameAudio({ volume: { master:.9, music:.5, sfx:.8, ui:.7 } })
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  class GameAudio {
    constructor(opt = {}) {
      this.ctx = opt.context || new AC();
      const v = Object.assign({ master: 0.9, music: 0.5, sfx: 0.8, ui: 0.7 }, opt.volume);
      this.master = this.ctx.createGain(); this.master.gain.value = v.master;
      // gentle limiter so many sounds at once never clip
      this.comp = this.ctx.createDynamicsCompressor(); this.comp.threshold.value = -10; this.comp.ratio.value = 8;
      this.master.connect(this.comp).connect(this.ctx.destination);
      this.bus = {};
      for (const k of ['music', 'sfx', 'ui']) { const g = this.ctx.createGain(); g.gain.value = v[k]; g.connect(this.master); this.bus[k] = g; }
      this.buffers = new Map(); this.voices = new Map(); this.maxVoices = opt.maxVoices || 6;
      this.music = null; this.muted = false;
      this.offline = typeof OfflineAudioContext !== 'undefined' && this.ctx instanceof OfflineAudioContext;
      this._unlock = () => { if (!this.offline && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); };
      for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, this._unlock, { capture: true });
      document.addEventListener('visibilitychange', () => { if (this.offline) return; (document.hidden ? this.ctx.suspend() : (!this.muted ? this.ctx.resume() : Promise.resolve())).catch(() => {}); });
    }
    setVolume(bus, v) { (bus === 'master' ? this.master : this.bus[bus]).gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
    mute(m = !this.muted) { this.muted = m; if (!this.offline) (m ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); return m; }

    async load(name, url) {                       // mp3/m4a everywhere; ogg is not supported on old iOS Safari
      const r = await fetch(url); const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
      this.buffers.set(name, b); return b;
    }
    // Play a loaded sample or a procedural one ("synth:coin"). opts: bus, volume, pitch (semitone rand range), rate, pos (THREE.Vector3), loop
    play(name, o = {}) {
      if (this.ctx.state !== 'running') this._unlock();
      const buf = this.buffers.get(name) || (name.startsWith('synth:') && this._synthBuffer(name.slice(6)));
      if (!buf) return null;
      const list = this.voices.get(name) || []; this.voices.set(name, list);
      while (list.length >= (o.maxVoices || this.maxVoices)) { try { list.shift().stop(); } catch (e) {} }
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = !!o.loop;
      const semis = (o.pitch ?? 1) * (Math.random() * 2 - 1);          // ±1 semitone by default: no machine-gun repeats
      src.playbackRate.value = (o.rate || 1) * Math.pow(2, semis / 12);
      const g = this.ctx.createGain(); g.gain.value = (o.volume ?? 1) * (0.9 + Math.random() * 0.1);
      let out = g;
      if (o.pos) {
        const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse';
        p.refDistance = o.refDistance || 2; p.rolloffFactor = o.rolloff || 1.2; p.maxDistance = 60;
        p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z;
        g.connect(p); out = p; src.panner = p;
      }
      src.connect(g); out.connect(this.bus[o.bus || 'sfx']);
      src.start(); list.push(src);
      src.onended = () => { const i = list.indexOf(src); if (i >= 0) list.splice(i, 1); };
      return src;
    }
    // Call once per frame with the three.js camera for 3D sound.
    updateListener(cam) {
      const L = this.ctx.listener, p = cam.getWorldPosition(this._v || (this._v = new THREE.Vector3()));
      const f = cam.getWorldDirection(this._f || (this._f = new THREE.Vector3())), u = cam.up, t = this.ctx.currentTime;
      if (L.positionX) {
        L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
        L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z;
      } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
    }
    // Music: crossfade between tracks (loaded names or synth:music).
    playMusic(name, fade = 1.5) {
      const t = this.ctx.currentTime;
      if (this.music) { const old = this.music; old.g.gain.setTargetAtTime(0, t, fade / 4); setTimeout(() => { try { old.src.stop(); } catch (e) {} }, fade * 1000 + 200); }
      const buf = this.buffers.get(name) || (name.startsWith('synth:') && this._synthBuffer(name.slice(6)));
      if (!buf) return;
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const g = this.ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, t, fade / 4);
      src.connect(g).connect(this.bus.music); src.start(); this.music = { src, g };
    }
    duck(amount = 0.35, time = 0.6) {               // lower music under an important sound / voice line
      const g = this.bus.music.gain, t = this.ctx.currentTime, v = g.value;
      g.cancelScheduledValues(t); g.setTargetAtTime(v * amount, t, 0.05); g.setTargetAtTime(v, t + time, 0.25);
    }

    // ---------- procedural SFX (rendered once, cached as buffers) ----------
    _synthBuffer(kind) {
      const key = 'synth:' + kind; if (this.buffers.has(key)) return this.buffers.get(key);
      const R = GameAudio.RECIPES[kind]; if (!R) return null;
      const sr = this.ctx.sampleRate, n = Math.ceil(R.dur * sr), buf = this.ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
      R.fn(d, sr); GameAudio.normalize(d, R.gain ?? 0.8);
      this.buffers.set(key, buf); return buf;
    }
    static normalize(d, peak) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m; }
  }
  const TAU = Math.PI * 2, env = (t, a, dcy) => t < a ? t / a : Math.exp(-(t - a) / dcy);
  const sq = p => (p % 1) < 0.5 ? 1 : -1, tri = p => 1 - 4 * Math.abs((p % 1) - 0.5), noise = () => Math.random() * 2 - 1;
  function tone(d, sr, f0, f1, wave, a, dcy, start = 0, vol = 1) {
    let ph = 0; for (let i = Math.floor(start * sr); i < d.length; i++) {
      const t = i / sr - start, k = Math.min(t / (dcy * 3), 1), f = f0 + (f1 - f0) * k; ph += f / sr;
      d[i] += vol * env(t, a, dcy) * (wave === 'sq' ? sq(ph) * 0.5 : wave === 'tri' ? tri(ph) : Math.sin(TAU * ph));
    }
  }
  GameAudio.RECIPES = {
    click:  { dur: .06, fn: (d, sr) => tone(d, sr, 1800, 900, 'sin', .001, .012) },
    coin:   { dur: .35, fn: (d, sr) => { tone(d, sr, 988, 988, 'sq', .002, .05); tone(d, sr, 1319, 1319, 'sq', .002, .12, .07); } },
    cash:   { dur: .7, fn: (d, sr) => { tone(d, sr, 2093, 2093, 'sin', .002, .25); tone(d, sr, 2637, 2637, 'sin', .002, .3, .09);
                for (let i = 0; i < sr * .05; i++) d[i] += noise() * .4 * (1 - i / (sr * .05)); } },
    beep:   { dur: .12, fn: (d, sr) => tone(d, sr, 1250, 1250, 'sq', .002, .06) },        // barcode scanner
    jump:   { dur: .3, fn: (d, sr) => tone(d, sr, 260, 720, 'sq', .005, .08) },
    hit:    { dur: .25, fn: (d, sr) => { tone(d, sr, 180, 60, 'sin', .001, .06); for (let i = 0; i < d.length; i++) d[i] += noise() * .6 * Math.exp(-i / sr / .03); } },
    thud:   { dur: .3, fn: (d, sr) => tone(d, sr, 120, 45, 'sin', .002, .08) },          // box dropped
    whoosh: { dur: .45, fn: (d, sr) => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (noise() - lp) * (.02 + .2 * Math.sin(Math.PI * t / .45)); d[i] = lp * Math.sin(Math.PI * t / .45); } } },
    explosion: { dur: 1.2, fn: (d, sr) => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (noise() - lp) * (.08 * Math.exp(-t * 2) + .01); d[i] = lp * env(t, .005, .35); } tone(d, sr, 70, 30, 'sin', .005, .3, 0, .8); } },
    powerup: { dur: .6, fn: (d, sr) => [523, 659, 784, 1047].forEach((f, i) => tone(d, sr, f, f, 'tri', .003, .12, i * .08)) },
    error:  { dur: .35, fn: (d, sr) => { tone(d, sr, 220, 220, 'sq', .003, .08); tone(d, sr, 165, 165, 'sq', .003, .12, .12); } },
    door:   { dur: .8, fn: (d, sr) => { let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (noise() - lp) * .03; d[i] = lp * Math.sin(Math.PI * Math.min(t / .8, 1)); } } },
    step:   { dur: .09, fn: (d, sr) => { let lp = 0; for (let i = 0; i < d.length; i++) { lp += (noise() - lp) * .25; d[i] = lp * Math.exp(-i / sr / .02); } } },
    // 8-bar calm loop (C–Am–F–G), 100 bpm: background music with zero assets
    music:  { dur: 9.6, gain: .5, fn: (d, sr) => { const ch = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], beat = .6;
                for (let bar = 0; bar < 4; bar++) { const c = ch[bar], t0 = bar * 2.4;
                  tone(d, sr, c[0] / 2, c[0] / 2, 'tri', .01, .9, t0, .7); tone(d, sr, c[0] / 2, c[0] / 2, 'tri', .01, .9, t0 + 1.2, .6);
                  for (let s = 0; s < 4; s++) tone(d, sr, c[s % 3] * 2, c[s % 3] * 2, 'sin', .005, .18, t0 + s * beat, .35); } } },
  };
  window.GameAudio = GameAudio;
})();
