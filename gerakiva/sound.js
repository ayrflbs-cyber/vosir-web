/* Suara Kantorku: semuanya disintesis di perangkat, tanpa berkas audio.
   makeSound(world) -> {start(), stop(), on, level(musik, efek), ting(jenis), peak()} */
window.makeSound = function (world) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1 || window.__ios; let trk = '', made = '', mk = 0;
  let ac, mus, fx, out, an, nb, timer = 0, on = false, lm = .5, le = .8, next = 0, beat = 0, bird = 0; const mem = new Map(), R = Math.random;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  function boot() {
    ac = new AC(); out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; an = ac.createAnalyser(); an.fftSize = 2048; out.connect(an); an.connect(ac.destination);
    mus = ac.createGain(); fx = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2300; mus.connect(lp); lp.connect(out); fx.connect(out); set();
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1
  }
  // iPhone membisukan Web Audio saat mode senyap; sesi 'playback' dan trek hening membuatnya diperlakukan seperti pemutar musik
  let keep = null;
  function unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch { }
    if (!keep) { const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i) }; w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); let t = ''; for (const x of b) t += String.fromCharCode(x); keep = new Audio('data:audio/wav;base64,' + btoa(t)); keep.loop = true; keep.setAttribute('playsinline', '') }
    keep.play().then(() => { if (IOS) track() }, e => { trk = 'ditolak: ' + e.name }); const q = ac.createBufferSource(); q.buffer = ac.createBuffer(1, 1, ac.sampleRate); q.connect(ac.destination); q.start(0); return ac.resume().catch(() => { })
  }
  // iPhone: musik dan suasana direkam dulu jadi satu trek, lalu diputar lewat pemutar media biasa
  async function track() {
    const key = lm + '|' + le; if (made === key) return; const id = ++mk; trk = trk === 'main' ? 'main' : 'menyiapkan';
    try {
      const T0 = 128 * S8, SR = 24000, live = ac, lb = beat, ln = next, O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let off; try { off = new O(1, Math.ceil(T0 * SR), SR) } catch { off = new O(1, Math.ceil(T0 * 44100), 44100) }
      const g = off.createGain(), f = off.createBiquadFilter(), k = off.createDynamicsCompressor(), e = off.createGain(); f.type = 'lowpass'; f.frequency.value = 2300; k.threshold.value = -16; k.ratio.value = 5; g.gain.value = lm * 5; e.gain.value = le * 6; g.connect(f); f.connect(k); e.connect(k); k.connect(off.destination);
      ac = off; try { beat = 64; next = 0; if (lm > 0) music(T0 - 1.5, g); if (le > 0) room(T0 - 1, e) } finally { ac = live; beat = lb; next = ln }
      const buf = await new Promise((y, n) => { off.oncomplete = v => y(v.renderedBuffer); const p = off.startRendering(); p?.then?.(y, n) }); if (id !== mk) return;
      const d = buf.getChannelData(0), n = d.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)) }; w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true); let pk = .01; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const q = Math.min(1.6, .9 / pk) * 32767; for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, d[i] * q, true);
      const old = keep.src; keep.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); keep.loop = true; made = key; if (old.startsWith('blob:')) URL.revokeObjectURL(old); if (on) await keep.play(); trk = 'main'
    } catch (e) { trk = 'gagal: ' + (e.name || e) }
  }
  function room(end, bus) { // suara kantor umum untuk trek iPhone
    for (let t = .2; t < end;) { const n = 3 + R() * 9 | 0, v = .4 + R() * .6; for (let i = 0; i < n; i++) hiss(t + i * (.09 + R() * .05), .03, 1900 + R() * 1400, v * .1, { q: 2, bus }); t += n * .13 + .4 + R() * 1.8 }
    for (let t = 3; t < end; t += 5 + R() * 6) for (let i = 0, n = 5 + R() * 5 | 0; i < n; i++) hiss(t + i * .33, .07, 230, .13, { type: 'lowpass', bus });
    for (let t = 2; t < end; t += night() ? 1.8 : 4 + R() * 4) for (let i = 0; i < 4; i++) night() ? tone(4300, t + i * .06, .04, .006, 'sine', 0, bus) : tone(2300 + R() * 1200, t + i * .13, .1, .012, 'sine', 3000, bus)
  }
  const set = () => { if (ac) { mus.gain.setTargetAtTime(lm * 3, ac.currentTime, .05); fx.gain.setTargetAtTime(le * 9, ac.currentTime, .05) } };
  function env(g, t, d, v, a = .005) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, a + .02)) }
  function tone(f, t, d, v, type = 'sine', to, bus = fx, a) { if (v < .0008) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, d, v, a); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05) }
  function hiss(t, d, f, v, o = {}) { if (v < .0008) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = o.q || 1; if (o.flat) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .2); g.gain.setValueAtTime(v, t + d - .3); g.gain.linearRampToValueAtTime(.0001, t + d) } else env(g, t, d, v, o.a); s.connect(b); b.connect(g); g.connect(o.bus || fx); s.start(t, R()); s.stop(t + d + .05) }
  // makin dekat kamera, makin jelas
  const ear = c => { const m = world.cam, d = Math.hypot(c.x - m.x, c.z - m.z); return 1 / (1 + (d / 8) ** 2) * Math.min(1, Math.max(.35, 30 / m.d)) };
  const BEGIN = {
    kopi: (t, v) => { hiss(t, .5, 240, v * .12, { q: 3 }); hiss(t + .5, 4, 900, v * .06, { flat: 1, q: .7 }); for (let i = 0; i < 9; i++) tone(170 + R() * 120, t + 1 + i * .36, .14, v * .06, 'sine', 90); tone(1320, t + 4.9, .3, v * .05) },
    wash: (t, v) => hiss(t, 2.8, 2600, v * .07, { flat: 1, q: .5 }), gelas: (t, v) => { hiss(t, 4, 2400, v * .05, { flat: 1, q: .5 }); [1, 2.1, 3.2].forEach(k => tone(1900 + R() * 500, t + k, .22, v * .04)) },
    siram: (t, v) => { for (let i = 0; i < 40; i++) hiss(t + i * .1, .05, 3000 + R() * 2500, v * .05, { q: 5 }) },
    kulkas: (t, v) => { hiss(t, .16, 180, v * .3, { type: 'lowpass' }); tone(98, t + .3, 2.4, v * .03, 'triangle'); hiss(t + 3, .14, 150, v * .35, { type: 'lowpass' }) },
    print: (t, v) => { for (let i = 0; i < 6; i++) { hiss(t + i * .5, .32, 1100 + (i % 2) * 500, v * .06, { q: 4 }); tone(i % 2 ? 210 : 260, t + i * .5, .3, v * .02, 'sawtooth') } },
    buku: (t, v) => [.3, 1.2, 2.2].forEach(k => hiss(t + k, .22, 1800, v * .08, { to: 4200 })), rapat: (t, v) => hiss(t, .2, 300, v * .12), sofa: (t, v) => hiss(t, .4, 260, v * .2, { type: 'lowpass', a: .05 }), makan: () => { }, wc: (t, v) => tone(420, t, .07, v * .06, 'square', 260)
  };
  const END = { wc: (t, v) => { hiss(t, 2.6, 1500, v * .22, { to: 320, q: .6, a: .15 }); tone(210, t + .9, 1.3, v * .04, 'sine', 80) } };
  const babble = (c, t, v) => { const b = 190 + (c.ph * 47 % 170); for (let i = 0, n = 3 + R() * 5 | 0; i < n; i++) tone(b * (1 + (R() - .4) * .5), t + i * .11, .09, v * .055, 'triangle', b * (1 + (R() - .5) * .4)) };
  const night = () => { const h = new Date().getHours(); return h < 5 || h >= 18 };
  function office(t) {
    for (const c of world.chars) {
      const v = ear(c), k = c.path.length ? 'jalan' : c.go?.k, m = mem.get(c.id) || { k, st: c.state, f: 0 }; mem.set(c.id, m);
      if (k !== m.k) { if (k !== 'jalan') BEGIN[k]?.(t, v); else END[m.k]?.(t, v); m.k = k }
      if (c.state !== m.st) { if (c.state === 'butuh') ting('butuh'); m.st = c.state }
      if (k === 'jalan') { if (t > m.f) { m.f = t + .33; hiss(t, .07, 210 + R() * 90, v * .3, { type: 'lowpass' }); tone(130, t, .05, v * .05, 'sine', 70) } }
      else if (k === 'meja' && c.state !== 'butuh') { if (!(c.p && c.p[4] > .45) && R() < (c.state === 'kerja' ? .75 : .22)) { hiss(t + R() * .1, .025, 1900 + R() * 1400, v * .16, { q: 2 }); if (R() < .07) hiss(t + .05, .05, 700, v * .2) } if (c.guest?.sit && R() < .03) babble(c, t, v) }
      else if ((k === 'ngobrol' || k === 'rapat') && R() < .035) babble(c, t, v);
      else if (k === 'game' && R() < .16) tone([523, 659, 784, 988, 1175][R() * 5 | 0], t, .09, v * .035, 'square');
      else if (k === 'papan' && R() < .12) hiss(t, .1, 2900 + R() * 900, v * .05, { q: 9 });
      else if (k === 'makan' && R() < .07) hiss(t, .06, 1300, v * .1, { q: 2 })
    }
    if (t > bird) { if (night()) { bird = t + .9 + R() * 1.6; for (let i = 0; i < 4; i++) tone(4300, t + i * .06, .04, .007, 'sine') } else { bird = t + 2.5 + R() * 6; const b = 2300 + R() * 1400; for (let i = 0, n = 2 + R() * 4 | 0; i < n; i++) tone(b * (1 + R() * .2), t + i * .13, .1, .013, 'sine', b * (1.25 - R() * .5)) } }
    const q = world.cat; if (q && q.path.length && R() < .004) { const v = ear(q); tone(620, t, .42, v * .07, 'triangle', 480, fx, .08); tone(1240, t, .36, v * .02, 'triangle', 900, fx, .08) }
  }
  // musik generatif: akor hangat, bas, dan petikan acak dari tangga nada yang sama
  const CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 58, 62, 65], [53, 57, 60, 64], [57, 60, 64, 67], [58, 62, 65, 69], [48, 55, 58, 64]], PEN = [65, 67, 69, 72, 74, 77, 79], S8 = 60 / 76 / 2; let last = 3;
  function music(end, m) {
    const mus2 = m || mus; while (next < (end || ac.currentTime + .35)) {
      const s = beat % 8, c = CH[(beat / 8 | 0) % 8], t = next + (s % 2 ? S8 * .14 : 0), sec = (beat / 64 | 0) % 4;
      if (s === 0 || s === 5) c.forEach((n, i) => { tone(hz(n), t + i * .018, s ? 1 : 1.9, .05, 'triangle', 0, mus2, .02); tone(hz(n + 12), t + i * .018, .7, .012, 'sine', 0, mus2) });
      if (s === 0 || s === 3 || s === 6) tone(hz(c[0] - (c[0] > 52 ? 12 : 0) + (s === 6 ? 7 : 0)), t, .5, .12, 'sine', 0, mus2, .012);
      if (sec) { if (s === 0 || s === 5) tone(110, t, .16, .16, 'sine', 45, mus2); if (s === 2 || s === 6) hiss(t, .12, 1500, .05, { bus: mus2 }); if (s % 2) hiss(t, .035, 6500, .025, { bus: mus2, type: 'highpass' }) }
      if (R() < (sec === 3 ? .2 : .42)) { last = Math.max(0, Math.min(6, last + (R() * 5 | 0) - 2)); tone(hz(PEN[last]), t, .8, .045, 'sine', 0, mus2, .008); tone(hz(PEN[last] + 12), t, .25, .01, 'sine', 0, mus2) }
      next += S8; beat++
    }
  }
  function ting(k) { if (!on) return; const t = ac.currentTime; (k === 'butuh' ? [784, 988, 784] : [659, 784, 988, 1319]).forEach((f, i) => { tone(f, t + i * .13, .6, .1, 'sine'); tone(f * 2, t + i * .13, .3, .025, 'sine') }) }
  const tick = () => { if (ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .06; if (lm > 0 && trk !== 'main') music(); if (le > 0) office(ac.currentTime + .02) };
  const api = {
    get on() { return on }, async start() { if (ac && ac.state === 'closed') ac = null; if (!ac) boot(); on = true; mem.clear(); clearInterval(timer); timer = setInterval(tick, 110); await Promise.race([unlock(), new Promise(r => setTimeout(r, 900))]); return ac.state === 'running' },
    stop() { on = false; clearInterval(timer); keep?.pause(); ac?.suspend() }, get state() { return ac ? ac.state : 'none' }, wake() { if (on && !document.hidden && ac.state !== 'running') unlock() }, test() { const t = ac.currentTime + .05; [523, 659, 784, 1047].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; env(g, t + i * .22, .5, .6); o.connect(g); g.connect(out); o.start(t + i * .22); o.stop(t + i * .22 + .6) }) }, level(m, e) { lm = m; le = e; set(); if (IOS && on) { clearTimeout(api.lt); api.lt = setTimeout(track, 700) } }, get track() { return IOS ? trk : null }, ting, peak() { const b = new Float32Array(2048); an.getFloatTimeDomainData(b); return b.reduce((a, v) => Math.max(a, Math.abs(v)), 0) }
  };
  document.addEventListener('visibilitychange', () => { if (on) { if (document.hidden) { keep?.pause(); ac.suspend() } else api.wake() } }); return api
};
