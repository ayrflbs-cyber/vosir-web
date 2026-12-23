// Telepon suara langsung antar HP (WebRTC). Suaranya terenkripsi (DTLS-SRTP) dan tidak lewat server Vosir.
// Data penyambungan dikirim dalam bentuk sandi memakai kunci obrolan, jadi server tidak bisa menukar kunci suaranya.
// Keterbatasan: tanpa server penerus (TURN), sebagian jaringan seluler tidak bisa saling tersambung.
const ES = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const HP = () => window.VosirHP; // hanya ada di aplikasi Android
const suara = new Audio(); suara.autoplay = true; suara.setAttribute('playsinline', '');
let ctx, dering, layarNyala;

export const mikrofon = () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
export const matikan = s => s?.getTracks().forEach(t => t.stop());
export function sambungan(mik, kabar) {
  const pc = new RTCPeerConnection({ iceServers: ES });
  for (const t of mik.getTracks()) pc.addTrack(t, mik);
  pc.ontrack = e => { suara.srcObject = e.streams[0] || new MediaStream([e.track]); suara.play().catch(() => {}); };
  pc.onconnectionstatechange = () => kabar(pc.connectionState);
  return pc;
}
// Tunggu daftar jalur jaringan selesai dikumpulkan, paling lama 3 detik, lalu kirim sekali saja.
const lengkap = pc => new Promise(ok => {
  if (pc.iceGatheringState === 'complete') return ok();
  const w = setTimeout(ok, 3000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(w); ok(); } });
});
export async function tawaran(pc) { await pc.setLocalDescription(await pc.createOffer()); await lengkap(pc); return pc.localDescription.sdp; }
export async function jawaban(pc, sdp) { await pc.setRemoteDescription({ type: 'offer', sdp }); await pc.setLocalDescription(await pc.createAnswer()); await lengkap(pc); return pc.localDescription.sdp; }
export const terimaJawaban = (pc, sdp) => pc.setRemoteDescription({ type: 'answer', sdp });

export const adaSpeaker = () => !!HP();
export const speaker = on => HP()?.speaker(!!on);
export async function mulaiMode() { HP()?.telepon(true); try { layarNyala = await navigator.wakeLock?.request('screen'); } catch { /* tidak didukung */ } }
export function tutupMode() { suara.srcObject = null; HP()?.telepon(false); layarNyala?.release().catch(() => {}); layarNyala = null; }

// Nada dering dibuat di tempat, tanpa berkas suara. Browser baru mengizinkan bunyi setelah layar pernah disentuh.
export function siapBunyi() { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* tanpa bunyi */ } }
function nada(f, mulai, lama, keras) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + mulai; o.frequency.value = f; o.connect(g).connect(ctx.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(keras, t + .03); g.gain.setValueAtTime(keras, t + lama - .05); g.gain.linearRampToValueAtTime(0, t + lama); o.start(t); o.stop(t + lama);
}
export function bunyikan(masuk) {
  diam(); const f = () => { if (ctx?.state !== 'running') return; if (masuk) { nada(660, 0, .35, .22); nada(880, .4, .5, .22); } else nada(425, 0, 1, .05); };
  f(); dering = setInterval(f, masuk ? 2000 : 4000);
}
export function diam() { clearInterval(dering); dering = null; }
