import * as Z from './sandi.js';
import { sambung } from './server.js';
import * as T from './telepon.js';

const J = 36e5, HARI = 24 * J, $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const I={orang:'<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/>',mata:'<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>',tutup:'<path d="M3 9.500c2 3 5 4.800 9 4.800s7-1.800 9-4.800M5.500 12.500L4 15M18.500 12.500L20 15M9.800 14.200L9.200 17M14.200 14.200l.6 2.800"/>',plus:'<path d="M12 5v14M5 12h14"/>',back:'<path d="M15 5l-7 7 7 7"/>',tel:'<path d="M21 16.5v3a1.5 1.5 0 0 1-1.7 1.5C10.600 20.200 3.800 13.400 3 4.700A1.500 1.500 0 0 1 4.500 3h3a1.500 1.500 0 0 1 1.500 1.300l.6 3a1.500 1.500 0 0 1-.5 1.400L7.800 10a14 14 0 0 0 6.200 6.200l1.300-1.300a1.500 1.500 0 0 1 1.400-.5l3 .6a1.500 1.500 0 0 1 1.300 1.500z"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',mic:'<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>',spk:'<path d="M11 5L6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',pagi:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M19 5l-1.400 1.400M6.400 17.600L5 19"/>',malam:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>'};
const MARK = `<svg viewBox="196 216 632 608" aria-hidden="true"><path d="M252 232H380Q412 232 423 260L462 357A102 102 0 1 0 562 357L601 260Q612 232 644 232H772Q826 232 808 283L652 716Q619 808 512 808T372 716L216 283Q198 232 252 232Z" fill="currentColor"/></svg>`;
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const ib = (d, k, l, c = '') => `<button class="ic ${c}" data-do="${d}" aria-label="${l}">${ic(k)}</button>`;
const LOGO = `<span class="av" aria-hidden="true">${MARK.replace('<svg', '<svg style="width:28px;height:28px"')}</span>`;
// Teks buram ini tiruan. Isi pesan yang belum dibuka tidak pernah ditaruh di layar.
const BLUR = '<span class="blur" aria-hidden="true">ada pesan baru</span>';

// ---------- Keadaan ----------
// Yang disimpan di perangkat hanya pengaturan dan daftar teman. Isi pesan tidak pernah disimpan.
const awal = { mode: 'malam', nama: '', sembunyi: false, auto: true, fs: 1, hour: 3, kenal: 0, siaga: false, tanya: 0, hapus: [], people: [] };
let P = { ...awal };
try { P = { ...awal, ...JSON.parse(localStorage.getItem('vosir') || '{}') }; } catch { /* penyimpanan rusak: mulai baru */ }
const simpan = () => { try { localStorage.setItem('vosir', JSON.stringify(P)); } catch { /* penuh atau diblokir */ } };
const S = { at: 'list', id: null, sheet: null, drafts: {}, tutup: P.auto, pick: P.hour, code: null, join: '', once: false, online: false, err: '' };
const R = new Map(); // rid -> { kunci, m, mati, lepas }
let B, aku;

const HP = () => window.VosirHP; // jembatan ke aplikasi Android, tidak ada di iPhone
const gelap = () => HP()?.terlihat ? !HP().terlihat() : document.hidden; // layar Vosir sedang tidak dilihat
const now = () => B ? B.now() : Date.now();
const who = () => P.people.find(p => p.id === S.id);
const pesan = p => R.get(p.id)?.m || [];
const last = p => { const m = pesan(p); return m[m.length - 1]; };
const nm = p => p.alias || p.n || 'Teman baru';
const habisPada = m => m.g ? m.s + m.d * J : m.o ? m.o + m.d * J : m.s + HARI;
const baru = m => !m.me && !m.o && !m.g;
const mulai = m => m.o || m.g;
const frac = d => Math.max(0, Math.min(1, (d.h - now()) / (d.d * J)));
const sisa = h => { const m = Math.max(1, Math.ceil((h - now()) / 6e4)), j = Math.floor(m / 60); return j ? j + ' jam ' + (m % 60 ? m % 60 + ' mnt' : '') : m + ' mnt'; };
const garis = m => m.g;
const isi = (m, p) => m.g === 1 ? 'Kita hapus dulu yang ini' : m.g === 2 ? (m.me ? nm(p) + ' sudah membaca, pesan hilang' : 'Sudah kamu baca, pesan hilang') : m.rusak ? 'Pesan ini tidak bisa dibuka' : m.x;
const left = m => mulai(m) ? `<span class="left" data-h="${habisPada(m)}" data-d="${m.d}"><i class="dial" style="--p:${frac({ h: habisPada(m), d: m.d }) * 100}%"></i><span>${sisa(habisPada(m))}</span></span>` : `<span class="left">${m.me ? 'Belum dibuka' : ''}</span>`;
const terikat = (rid, id, f, d, k) => [rid, id, f, d, k ? 1 : 0].join('|');

// ---------- Obrolan ----------
async function pasang(p) {
  if (R.has(p.id)) return;
  const r = { m: [], cache: new Map(), nomor: 0 }; R.set(p.id, r);
  r.kunci = await Z.kunciObrolan(aku.priv, p.pub, p.id);
  if (P.nama) kirimNama(p);
  const tamat = () => { if (r.mati) return; r.mati = true; r.m = []; r.cache.clear(); if (S.tel?.p === p) akhiri(S.tel); gambarAman(); satukan(); };
  const l4 = B.on(`ruang/${p.id}/anggota`, v => { if (v) r.hidup = true; else if (r.hidup) tamat(); }, tamat);
  const l1 = B.on(`ruang/${p.id}/nama/${p.uid}`, async v => {
    if (!v) return;
    try { p.n = String(await Z.buka(r.kunci, v, p.id + '|nama|' + p.uid)).slice(0, 20); simpan(); gambarAman(); } catch { /* nama tidak sah diabaikan */ }
  });
  const l2 = B.on(`ruang/${p.id}/pesan`, v => terima(p, r, v), tamat);
  const l3 = B.on(`ruang/${p.id}/telepon`, v => adaTelepon(p, r, v).catch(() => {}));
  r.lepas = () => { l1(); l2(); l3(); l4(); };
}
async function terima(p, r, v) {
  const no = ++r.nomor, out = [], tua = {};
  for (const [id, q] of Object.entries(v || {})) {
    const m = { id, me: q.f === B.uid, s: q.s, o: q.o, g: q.g, d: q.d, k: q.k };
    if (habisPada(m) <= now()) { tua[`ruang/${p.id}/pesan/${id}`] = null; continue; }
    // Pesan sekali baca yang terputus di tengah jalan (aplikasi tertutup paksa) langsung dihabiskan.
    if (m.k && m.o && !m.g && !m.me && S.buka !== id) { habiskan(p, m); continue; }
    if (!m.g && q.c) {
      if (!r.cache.has(id)) {
        try { r.cache.set(id, String(await Z.buka(r.kunci, q.c, terikat(p.id, id, q.f, q.d, q.k)))); } catch { r.cache.set(id, null); }
      }
      m.x = r.cache.get(id); if (m.x === null) { m.x = ''; m.rusak = true; }
    } else r.cache.delete(id);
    out.push(m);
  }
  if (no !== r.nomor) return;
  for (const id of r.cache.keys()) if (!v?.[id]) r.cache.delete(id);
  const lama = new Set(r.m.map(m => m.id)), muncul = r.siap && out.some(m => baru(m) && !lama.has(m.id));
  r.m = out.sort((a, b) => a.s - b.s); r.siap = true;
  if (Object.keys(tua).length) B.update(tua).catch(() => {});
  const akhir = Math.max(0, ...r.m.filter(baru).map(m => m.s));
  if (akhir > (p.tahu || 0)) { p.tahu = akhir; simpan(); if (gelap()) HP()?.pesan(P.sembunyi || p.sem ? '' : nm(p)); }
  if (S.at === 'chat' && S.id === p.id) { log(); tandai(); } else if (muncul) notif(p); else gambarAman();
}
// Gambar ulang hanya di layar yang tidak sedang diketik.
function gambarAman() { if (!S.sheet && ['list', 'tersem'].includes(S.at)) draw(); else if (S.at === 'chat' && !S.sheet) { const h = $('.bar h2'); if (h && who()) h.textContent = nm(who()); if (R.get(S.id)?.mati) draw(); } }
function tandai() {
  if (gelap()) return;
  const u = {}; for (const m of pesan(who())) if (baru(m) && !m.k) u[`ruang/${S.id}/pesan/${m.id}/o`] = B.cap;
  if (Object.keys(u).length) B.update(u).catch(() => {});
}
const bekas = (m, g) => ({ f: m.me ? B.uid : m.f, s: m.s, d: m.d, g, ...(m.o ? { o: m.o } : {}) });
function habiskan(p, m) { return B.set(`ruang/${p.id}/pesan/${m.id}`, { ...bekas(m, 2), f: m.me ? B.uid : p.uid }).catch(() => {}); }
function tutupSekali() { if (!S.buka) return; const p = P.people.find(p => p.id === S.bukaDi), m = p && pesan(p).find(m => m.id === S.buka); S.buka = null; if (m) habiskan(p, m); }
async function kirim(x) {
  const p = who(), r = R.get(p.id), id = Z.acak(10), k = S.once;
  const q = { f: B.uid, s: B.cap, d: P.hour, c: await Z.tutup(r.kunci, x, terikat(p.id, id, B.uid, P.hour, k)) }; if (k) q.k = true;
  await B.set(`ruang/${p.id}/pesan/${id}`, q);
}
async function kirimNama(p) { const r = R.get(p.id); if (r?.kunci) B.set(`ruang/${p.id}/nama/${B.uid}`, await Z.tutup(r.kunci, P.nama.trim(), p.id + '|nama|' + B.uid)).catch(() => {}); }

// ---------- Telepon ----------
const BATAS = 15 * 60, DERING = 45e3;
const jam = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const jalur = p => `ruang/${p.id}/telepon`;
const ikatT = (p, id, siapa) => [p.id, 'telepon', id, siapa].join('|');
const lama = t => t.mulai ? (Date.now() - t.mulai) / 1000 : 0;
function kabar(t) {
  return k => {
    if (S.tel !== t) return; clearTimeout(t.putus);
    if (k === 'connected') { if (!t.mulai) { t.mulai = Date.now(); t.st = 'bicara'; T.diam(); T.speaker(t.spk); if (S.at === 'telp') draw(); } }
    else if (k === 'failed') gagalSambung(t); else if (k === 'disconnected') t.putus = setTimeout(() => gagalSambung(t), 10000);
  };
}
const gagalSambung = t => t.mulai ? akhiri(t, 'Panggilan terputus', 'Sambungan internetnya hilang. Coba telepon lagi.') : akhiri(t, 'Belum bisa tersambung', 'Jaringan kalian tidak bisa saling terhubung langsung. Coba salah satu pindah ke Wi-Fi, lalu telepon lagi.');
async function ambilMik(t) {
  try { t.mik = await T.mikrofon(); } catch { akhiri(t, 'Mikrofon belum diizinkan', 'Izinkan mikrofon untuk Vosir di pengaturan HP, lalu coba lagi.'); return false; }
  if (S.tel !== t) { T.matikan(t.mik); return false; } return true;
}
async function telepon(p) {
  if (S.tel) return; const r = R.get(p.id), t = S.tel = { p, arah: 'keluar', st: 'siap', id: Z.acak(8) }; S.at = 'telp'; S.sheet = null; draw();
  if (!await ambilMik(t)) return;
  try {
    T.mulaiMode(); t.pc = T.sambungan(t.mik, kabar(t)); const o = await Z.tutup(r.kunci, await T.tawaran(t.pc), ikatT(p, t.id, B.uid)); if (S.tel !== t) return;
    if (r.tel) await B.set(jalur(p), null); if (S.tel !== t) return;
    t.st = 'panggil'; t.sejak = Date.now(); t.ada = true; T.bunyikan(false); draw();
    await B.set(jalur(p), { i: t.id, f: B.uid, s: B.cap, o });
  } catch (e) { akhiri(t, 'Belum bisa menelepon', /denied/i.test(e?.message + e?.code) ? 'Server belum mengizinkan telepon. Aturan di Firebase perlu diperbarui.' : 'Periksa internet, lalu coba lagi.'); }
}
async function jawab() {
  const t = S.tel; if (t?.st !== 'dering') return; T.diam(); HP()?.diam?.(); t.st = 'sambung'; t.sejak = Date.now(); draw();
  if (!await ambilMik(t)) return;
  try {
    T.mulaiMode(); t.pc = T.sambungan(t.mik, kabar(t)); const j = await Z.tutup(R.get(t.p.id).kunci, await T.jawaban(t.pc, t.o), ikatT(t.p, t.id, B.uid));
    if (S.tel === t) await B.set(jalur(t.p) + '/j', j);
  } catch { akhiri(t, 'Belum bisa tersambung', 'Periksa internet, lalu coba lagi.'); }
}
// Setiap perubahan data penyambungan di server lewat sini, dari dua arah.
async function adaTelepon(p, r, v) {
  r.tel = v; let t = S.tel; const buang = () => B.set(jalur(p), null).catch(() => {});
  if (!v) { if (t?.p === p && t.ada) t.mulai ? akhiri(t, 'Panggilan selesai', `Kalian bicara selama ${jam(lama(t))}.`) : t.arah === 'keluar' ? akhiri(t, 'Tidak dijawab', `${nm(p)} belum bisa menerima telepon.`) : akhiri(t); return; }
  if (v.f === B.uid) {
    if (t?.id !== v.i) return buang(); // sisa panggilan lama dari HP ini
    if (v.j && !t.dijawab) {
      t.dijawab = true; T.diam(); t.st = 'sambung'; t.sejak = Date.now(); draw();
      try { await T.terimaJawaban(t.pc, String(await Z.buka(r.kunci, v.j, ikatT(p, t.id, p.uid)))); } catch { akhiri(t, 'Panggilan dihentikan', 'Data penyambungannya tidak bisa dipastikan aman.'); }
    }
    return;
  }
  if (t?.id === v.i) return;
  if (v.j || now() - v.s > DERING) { if (t?.p !== p) buang(); return; }
  let o; try { o = String(await Z.buka(r.kunci, v.o, ikatT(p, v.i, p.uid))); } catch { return buang(); }
  if (r.tel?.i !== v.i) return; t = S.tel;
  if (t) { if (t.p === p && t.arah === 'keluar' && !t.dijawab) { t.ada = false; akhiri(t); } else return buang(); } // sama-sama menelepon, atau sedang sibuk
  S.tel = { p, id: v.i, o, arah: 'masuk', st: 'dering', sejak: Date.now(), ada: true, dari: [S.at, S.id] }; S.at = 'telp'; S.sheet = null; $('#notif').hidden = true; draw();
  if (HP()?.dering && gelap()) HP().dering(P.sembunyi || p.sem ? '' : nm(p)); else T.bunyikan(true);
}
function akhiri(t, judul, x) {
  if (!t || S.tel !== t) return; S.tel = null; clearTimeout(t.putus); T.diam(); HP()?.selesai?.(); T.matikan(t.mik); if (t.pc) { t.pc.onconnectionstatechange = null; t.pc.close(); } T.tutupMode();
  if (t.ada && R.get(t.p.id)?.tel) B.set(jalur(t.p), null).catch(() => {});
  if (S.at === 'telp') { if (t.arah === 'masuk' && !t.mulai) [S.at, S.id] = t.dari; else { S.at = 'chat'; S.id = t.p.id; } }
  if (judul) gagal(x, judul); draw(); if (S.at === 'chat') tandai();
}
function detikTelepon() {
  const t = S.tel; if (!t) return; const d = Date.now() - t.sejak;
  if (t.st === 'panggil' && d > DERING) return akhiri(t, 'Tidak dijawab', `Untuk sekarang telepon hanya berdering kalau Vosir di HP ${nm(t.p)} sedang dibuka atau pemberitahuannya menyala.`);
  if (t.st === 'dering' && d > DERING + 5000) return akhiri(t);
  if (t.st === 'sambung' && d > 25e3) return gagalSambung(t);
  if (t.mulai && lama(t) >= BATAS) return akhiri(t, 'Waktu telepon habis', 'Satu panggilan paling lama 15 menit. Kalian bisa langsung menelepon lagi.');
  tulisJam();
}
function tulisJam() { const t = S.tel, c = $('#clock'); if (!t || !c) return; c.textContent = { siap: 'Menyiapkan...', panggil: 'Memanggil', dering: 'Meneleponmu', sambung: 'Menyambungkan...', bicara: jam(lama(t)) }[t.st]; $('#batas').textContent = t.mulai ? 'Sisa ' + jam(Math.max(0, BATAS - lama(t))) : t.arah === 'keluar' ? 'Maksimal 15 menit' : ''; }

// ---------- Undangan ----------
async function buatKode() {
  S.code = null; S.kodeErr = ''; if (S.at === 'invite') draw();
  try {
    if (S.kodeLama) await B.set('undangan/' + S.kodeLama, null).catch(() => {});
    const k = Z.kode(); await B.set('undangan/' + k, { uid: B.uid, pub: aku.pub, exp: Math.floor(now() + J) });
    S.code = S.kodeLama = k; S.kodeExp = now() + J;
  } catch { S.kodeErr = 'Kode belum bisa dibuat. Periksa internet.'; }
  if (S.at === 'invite') draw();
}
async function gabung(k) {
  let u; try { u = await B.get('undangan/' + k); } catch { u = null; }
  if (!u) throw 'Kode tidak ditemukan atau sudah kedaluwarsa.';
  if (u.uid === B.uid) throw 'Ini kodemu sendiri. Berikan ke temanmu.';
  // Orang yang sama tidak dibuatkan obrolan kedua selama obrolan lamanya masih hidup.
  const q = P.people.find(q => q.uid === u.uid && q.pub === u.pub);
  if (q && await hidup(q)) { B.set('undangan/' + k, null).catch(() => {}); return { id: q.id, lama: true }; }
  const id = Z.acak(16);
  await B.update({ [`ruang/${id}/anggota`]: { [B.uid]: true, [u.uid]: true }, [`kotak/${u.uid}/${id}`]: { uid: B.uid, pub: aku.pub }, ['undangan/' + k]: null });
  await tambah({ id, uid: u.uid, pub: u.pub, n: '' }); return { id };
}
const ditolak = e => /denied/i.test(e?.message + ' ' + e?.code);
const hidup = p => B.get(`ruang/${p.id}/anggota`).then(v => !!v, e => { if (ditolak(e)) return false; throw e; });
const wariskan = (ke, dari) => { ke.alias ||= dari.alias; ke.n ||= dari.n; ke.sem ||= dari.sem; };
// Merapikan kotak dobel untuk orang yang sama. Kedua HP memilih obrolan yang sama (ID terkecil), dan yang masih berisi pesan dibiarkan dulu.
let merapikan;
async function satukan() {
  if (merapikan) return; merapikan = true;
  try {
    for (const uid of new Set(P.people.map(p => p.uid))) {
      const a = P.people.filter(p => p.uid === uid); if (a.length < 2) continue;
      const h = []; for (const p of a) if (await hidup(p)) h.push(p);
      const jaga = h.sort((x, y) => x.id < y.id ? -1 : 1)[0] || a[0];
      for (const p of a) if (p !== jaga && !(S.id === p.id && ['chat', 'telp'].includes(S.at)) && (!h.includes(p) || R.get(p.id)?.siap && !pesan(p).length)) { wariskan(jaga, p); lepasObrolan(p).catch(() => {}); }
    }
  } catch { /* sedang tanpa internet: dicoba lagi nanti */ } finally { merapikan = false; }
  gambarAman();
}
async function tambah(p) { if (P.people.some(q => q.id === p.id)) return; for (const q of P.people.filter(q => q.uid === p.uid)) { wariskan(p, q); if (S.id === q.id) S.id = p.id; lepasObrolan(q).catch(() => {}); } P.people.push(p); simpan(); await pasang(p); }

// ---------- Tampilan ----------
const sak = (d, on, l, k) => `<button data-do="${d}" role="switch" aria-checked="${!!on}"><span>${l}<small>${k}</small></span><i class="sw"></i></button>`;
const V = {
  list() {
    const s = P.people.filter(p => !p.sem).sort((a, b) => (last(b)?.s || 0) - (last(a)?.s || 0)), n = Math.floor(s.length / 12) + 1;
    const box = (p, i) => {
      if (!p) return i === s.length ? `<button class="box slot" data-do="invite">${ic('plus')}<small>Undang</small></button>` : '<span class="box slot" aria-hidden="true"></span>';
      const m = last(p), u = pesan(p).some(baru), h = m && habisPada(m);
      const cup = u ? BLUR + '<i class="dot"></i>' : m ? S.tutup ? BLUR : `<span class="pv">${esc((m.me && !garis(m) ? 'Kamu: ' : '') + (m.k && !m.g ? 'Pesan sekali baca' : isi(m, p)))}</span>` : '';
      const kaki = u ? '<i class="dim" style="--p:100%"></i><small>Baru</small>' : !m ? `<small style="margin-top:auto">${R.get(p.id)?.mati ? 'Ditutup' : 'Kosong'}</small>` : mulai(m) ? `<i class="dim" style="--p:${frac({ h, d: m.d }) * 100}%"></i><small data-box data-h="${h}" data-d="${m.d}">${sisa(h)}</small>` : '<i class="dim" style="--p:100%"></i><small>Terkirim</small>';
      return `<button class="box ${u ? 'new' : ''}" data-open="${p.id}" aria-label="${esc(nm(p))}${u ? ', belum dibaca' : ''}"><b>${esc(nm(p))}</b>${cup}${kaki}</button>`;
    };
    return `<header class="top pad"><h1>${MARK}Vosir</h1><button class="dur" data-do="timer" aria-label="Atur hapus otomatis, sekarang ${P.hour} jam">${P.hour} jam</button><button class="ic f" data-do="tutup" aria-pressed="${!!S.tutup}" aria-label="Tutup semua cuplikan">${ic(S.tutup ? 'tutup' : 'mata')}</button>${ib('setel', 'orang', 'Profil dan pengaturan', 'f')}</header>
    <div id="pager">${Array.from({ length: n }, (_, k) => `<div class="page">${Array.from({ length: 12 }, (_, j) => box(s[k * 12 + j], k * 12 + j)).join('')}</div>`).join('')}</div>${n > 1 ? `<div class="dots" aria-hidden="true">${'<i></i>'.repeat(n)}</div>` : ''}`;
  },
  setel() {
    return `<header class="bar">${ib('list', 'back', 'Kembali')}<h2>Profil dan pengaturan</h2></header><div class="grow pad invite">
    <div class="card prof"><span class="av" aria-hidden="true">${P.nama.trim() ? esc([...P.nama.trim()][0].toUpperCase()) : MARK}</span><div><label for="nama">Nama yang dilihat temanmu</label><input id="nama" maxlength="20" autocomplete="off" placeholder="Nama samaran" value="${esc(P.nama)}"></div></div>
    <div class="rows"><button data-do="invite"><span>Undang orang<small>Lewat kode, tanpa nomor HP</small></span></button><button data-do="timer"><span>Hapus otomatis<small>Untuk pesan yang kamu kirim</small></span><em>${P.hour} jam</em></button></div>
    <h3 class="sec">Privasi</h3><div class="rows">${HP()?.siaga ? sak('siaga', P.siaga, 'Pemberitahuan', 'Pesan dan telepon tetap masuk saat Vosir ditutup') : ''}${sak('sembunyi', P.sembunyi, 'Sembunyikan nama', 'Pemberitahuan hanya bertuliskan "Pesan baru"')}${sak('auto', P.auto, 'Tutup cuplikan otomatis', 'Isi kotak buram sampai kamu mengetuk ikon mata')}<button data-do="tersem"><span>Obrolan tersembunyi<small>Tidak muncul di halaman depan</small></span><em>${P.people.filter(p => p.sem).length}</em></button></div>
    <h3 class="sec">Tampilan</h3><div class="rows">${sak('mode', P.mode === 'malam', 'Mode gelap', 'Hitam lembut, tidak menyilaukan')}<div><span>Ukuran huruf chat</span><span class="seg">${[15, 19, 24].map((z, i) => `<button data-fs="${i}" aria-pressed="${P.fs === i}" aria-label="Huruf ${['kecil', 'sedang', 'besar'][i]}" style="font-size:${z}px;text-align:center">A</button>`).join('')}</span></div></div>
    <h3 class="sec">Lainnya</h3><div class="rows"><button data-do="panduan"><span>Panduan singkat<small>Arti garis, mata, dan tombol 1x</small></span></button><button data-do="privasi"><span>Kebijakan privasi<small>Apa yang disimpan dan siapa yang bisa melihat</small></span></button><button data-do="ask-bersih"><span>Hapus semua data<small>Semua obrolan, untuk kamu dan temanmu</small></span></button></div><p class="note">Versi uji. Jangan dipakai dulu untuk rahasia sungguhan.</p></div>`;
  },
  tersem() {
    const h = P.people.filter(p => p.sem);
    return `<header class="bar">${ib('setel', 'back', 'Kembali')}<h2>Obrolan tersembunyi</h2></header><div class="grow pad invite">${h.length ? `<div class="rows">${h.map(p => `<button data-open="${p.id}"><span>${esc(nm(p))}</span><em>${pesan(p).some(baru) ? 'Baru' : last(p) ? '' : 'Kosong'}</em></button>`).join('')}</div>` : '<div class="empty"><h3>Belum ada</h3><p>Buka sebuah obrolan, ketuk titik tiga, lalu pilih Sembunyikan obrolan.</p></div>'}</div>`;
  },
  timer() {
    return `<header class="bar">${ib('balik', 'back', 'Kembali')}<h2>Hapus otomatis</h2></header><div class="grow pad invite"><div class="card"><p>Pesan baru hilang setelah</p><div class="num" id="num"></div>
    <div class="rule"><div class="tk" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<i class="${[1, 6, 12, 24].includes(i + 1) ? 'b' : ''}" data-n="${i + 1}"></i>`).join('')}</div><input type="range" id="jam" min="1" max="24" value="${S.pick}" aria-label="Lama pesan dalam jam"></div><button class="main" id="pakai" data-do="pakai"></button></div>
    <p class="note">Waktu mulai dihitung saat pesan dibuka. Pesan yang tidak pernah dibuka hilang setelah 24 jam.</p></div>`;
  },
  chat() {
    const p = who(), mati = R.get(p.id)?.mati;
    return `<header class="bar c">${ib('list', 'back', 'Kembali')}<h2>${esc(nm(p))}</h2><div class="rt">${mati ? '' : ib('telp', 'tel', 'Telepon')}${ib('menu', 'more', 'Opsi')}</div></header><div class="grow pad" id="log" aria-live="polite"></div>
    ${mati ? '<p class="stat" style="border:0">Obrolan ini sudah ditutup.</p><div class="pad" style="padding-bottom:16px"><button class="main" data-do="block">Hapus kontak</button></div>' : `<form class="write pad" id="form"><button type="button" class="ic one" data-do="once" aria-pressed="${S.once}" aria-label="Pesan sekali baca">1x</button><input id="text" autocomplete="off" maxlength="1000" enterkeyhint="send" aria-label="Tulis pesan" placeholder="${S.once ? 'Sekali baca' : `Hilang dalam ${P.hour} jam`}" value="${esc(S.drafts[p.id] || '')}"><button class="ic send" aria-label="Kirim">${ic('up')}</button></form>`}`;
  },
  telp() {
    const t = S.tel, p = t.p, samar = t.st === 'dering' && (P.sembunyi || p.sem), n = samar ? 'Panggilan masuk' : nm(p), k = (d, i, l, a = '', c = '') => `<button class="${c}" data-do="${d}" ${a}><i>${ic(i)}</i>${l}</button>`;
    return `<div class="phone pad"><div><span class="av" aria-hidden="true">${samar ? MARK : esc([...n][0].toUpperCase())}</span><h2>${esc(n)}</h2><div class="clock" id="clock"></div><div class="clock" id="batas" style="font-size:15px"></div></div>
    <div class="row">${t.st === 'dering' ? k('tolak', 'x', 'Tolak') + k('jawab', 'tel', 'Jawab', '', 'end') : k('bisu', 'mic', 'Bisukan', `aria-pressed="${!!t.bisu}"`) + (T.adaSpeaker() ? k('spk', 'spk', 'Speaker', `aria-pressed="${!!t.spk}"`) : '') + k('tolak', 'x', 'Akhiri', '', 'end')}</div></div>`;
  },
  invite() {
    return `<header class="bar">${ib('list', 'back', 'Kembali')}<h2>Undang orang</h2></header><div class="grow pad invite"><div class="card"><h3>Kode kamu</h3><p>${S.kodeErr || 'Sekali pakai, berlaku 1 jam'}</p><div class="big">${S.code ? S.code.slice(0, 3) + '-' + S.code.slice(3) : '···'}</div><button class="small" data-do="kode">Buat kode baru</button></div>
    <form class="card" id="join"><h3>Punya kode teman?</h3><p>Masukkan 6 huruf atau angka</p><input class="code" id="kode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="7" aria-label="Kode teman" placeholder="K7M-2QX" value="${esc(S.join)}"><button class="main">Mulai</button><p id="err" role="alert"></p></form></div>`;
  }
};
const ALASAN = ['Pelecehan atau ancaman', 'Penipuan', 'Membahayakan anak', 'Konten seksual tanpa izin', 'Lainnya'];
const batal = '<div class="group"><button class="strong" data-do="close">Batal</button></div>';
const tanya = (h, p, d, l) => `<div class="group"><div class="info"><h3>${h}</h3><p>${p}</p></div><button class="strong" data-do="${d}">${l}</button></div>` + batal;
const paham = '<button class="strong" data-do="close">Mengerti</button></div>';
const sheets = {
  panduan: () => `<div class="group"><div class="info" style="text-align:left"><h3>Bicara. Lalu hilang.</h3><p><b>Garis di kotak:</b> sisa waktu. Mulai berjalan setelah pesan dibuka.</p><p><b>Ikon mata:</b> membuka atau menutup cuplikan di halaman depan.</p><p><b>Tombol 1x:</b> pesan hanya bisa dibaca sekali.</p><p><b>Tahan kotak teman:</b> ganti nama, laporkan, atau hapus kontak.</p><p><b>Ketuk pesanmu:</b> menghapusnya untuk kita berdua.</p><p><b>Telepon:</b> paling lama 15 menit. Suara langsung antar HP, jadi temanmu bisa mengetahui alamat internet (IP) kamu.</p><p><b>Layar:</b> orang tetap bisa memotret layar dengan HP lain.</p></div>` + paham,
  satu: () => `<div class="group"><div class="info"><h3>Sekali baca menyala</h3><p>Pesan berikutnya hanya bisa dibaca sekali. Ketuk 1x lagi untuk mematikan.</p></div>` + paham,
  galat: () => `<div class="group"><div class="info"><h3>${esc(S.judul)}</h3><p>${esc(S.err)}</p></div>` + paham,
  nama: () => `<div class="group"><div class="info"><h3>Ganti nama</h3><p>Hanya terlihat di HP kamu.</p><input class="code" id="nb" maxlength="20" autocomplete="off" aria-label="Nama baru" value="${esc(nm(who()))}"></div><button class="strong" data-do="simpanNama">Simpan</button></div>` + batal,
  cek: () => `<div class="group"><div class="info"><h3>Cek keamanan</h3><p>Cocokkan angka ini dengan ${esc(nm(who()))} secara langsung atau lewat telepon. Kalau sama, tidak ada yang menyusup.</p><p class="sidik">${S.angka || ''}</p></div>` + paham,
  bersih: () => tanya('Hapus semua data?', 'Semua obrolan hilang dari HP kamu dan temanmu. Kamu harus bertukar kode lagi.', 'bersih', 'Hapus semua'),
  tarik: () => tanya('Hapus pesan ini?', `Hilang dari HP kamu dan ${esc(nm(who()))}.`, 'lenyap', 'Hapus untuk kita berdua'),
  menu: () => `<div class="group"><button data-do="gantiNama">Ganti nama</button><button data-do="cek">Cek keamanan</button><button data-do="sem">${who().sem ? 'Tampilkan di halaman depan' : 'Sembunyikan obrolan'}</button><button data-do="wipe">Hapus semua pesan</button><button data-do="lapor">Laporkan</button><button data-do="ask-block">Hapus kontak</button></div>` + batal,
  block: () => tanya(`Hapus ${esc(nm(who()))}?`, 'Kontak dan semua pesannya hilang di HP kalian berdua. Dia tidak bisa menghubungimu lagi tanpa kode baru darimu.', 'block', 'Hapus kontak'),
  lapor: () => `<div class="group"><div class="info"><h3>Laporkan ${esc(nm(who()))}</h3><p>Yang dikirim hanya alasan dan ID acak kalian. Isi pesan tidak ikut.</p></div>${ALASAN.map((a, i) => `<button data-alasan="${i}">${a}</button>`).join('')}</div>` + batal,
  terlapor: () => tanya('Laporan terkirim', `Kamu juga bisa menghapus ${esc(nm(who()))} supaya dia tidak bisa menghubungimu lagi.`, 'block', 'Hapus kontak'),
  siaga: () => tanya('Nyalakan pemberitahuan?', 'Pesan dan telepon tetap masuk saat Vosir ditutup. Android akan menampilkan tanda kecil bahwa Vosir siaga.', 'siaga', 'Nyalakan')
};

function log() {
  const e = $('#log'); if (!e) return; const p = who(), a = pesan(p), k = m => m ? garis(m) ? 'call' : m.me ? 'me' : 'you' : '';
  const bawah = e.scrollHeight - e.scrollTop - e.clientHeight < 80 || !e.childElementCount, st = e.scrollTop;
  e.innerHTML = a.length ? a.map((m, i) => {
    const tutup = m.k && !m.me && !m.g && S.buka !== m.id, akhir = garis(m) || k(m) !== k(a[i + 1]) || (m.me && !!m.o !== !!a[i + 1]?.o);
    const attr = garis(m) ? '' : m.me ? `role="button" tabindex="0" data-tarik="${m.id}"` : tutup ? `role="button" tabindex="0" data-buka="${m.id}"` : '';
    return `<div class="msg ${k(m)}"><p ${attr} class="${m.k && !m.g ? 'once' : ''}">${esc(tutup ? 'Ketuk untuk membaca' : isi(m, p))}</p>${m.k && !m.g ? `<span class="tag">${S.buka === m.id ? 'Hilang saat obrolan ditutup' : 'Sekali baca'}</span>` : ''}${akhir ? left(m) : ''}</div>`;
  }).join('') : '<div class="empty"><h3>Belum ada pesan</h3><p>Semua yang ada di sini hilang sendiri.</p></div>';
  e.scrollTop = bawah ? e.scrollHeight : st;
}
let atL;
function draw() {
  document.documentElement.dataset.mode = P.mode; HP()?.mode?.(P.mode === 'malam'); document.documentElement.style.setProperty('--fs', [16, 18, 22][P.fs] + 'px');
  if (!B) return;
  if (S.at === 'chat' && !who() || S.at === 'telp' && !S.tel) S.at = 'list';
  if (S.buka && (S.at !== 'chat' || S.bukaDi !== S.id)) tutupSekali();
  const gs = atL === S.at ? $('.invite')?.scrollTop || 0 : 0, sl = $('#pager')?.scrollLeft || 0; atL = S.at;
  view.className = S.at === 'chat' ? '' : 'plan';
  view.innerHTML = (S.online ? '' : '<div class="stat" role="status">Menyambungkan...</div>') + V[S.at]() + (S.sheet ? `<div class="over" data-do="close"><div class="sheet" role="dialog" aria-modal="true">${sheets[S.sheet]()}</div></div>` : '');
  log(); pick(); tulisJam(); if (gs && $('.invite')) $('.invite').scrollTop = gs;
  const g = $('#pager'); if (g) { g.scrollLeft = sl; g.onscroll = dots; dots(); }
}
function dots() { const g = $('#pager'); if (!g) return; const k = Math.round(g.scrollLeft / g.clientWidth); document.querySelectorAll('.dots i').forEach((e, i) => { e.className = i === k ? 'on' : ''; }); }
function pick() { if (!$('#num')) return; $('#num').innerHTML = S.pick + '<span>jam</span>'; $('#pakai').textContent = S.pick === P.hour ? 'Sedang dipakai' : 'Pakai ' + S.pick + ' jam'; }
function tick() {
  if (!B) return; let ubah = false; detikTelepon();
  for (const p of P.people) {
    const r = R.get(p.id); if (!r) continue; const mati = r.m.filter(m => habisPada(m) <= now()); if (!mati.length) continue;
    r.m = r.m.filter(m => !mati.includes(m)); for (const m of mati) r.cache.delete(m.id); ubah = true;
    B.update(Object.fromEntries(mati.map(m => [`ruang/${p.id}/pesan/${m.id}`, null]))).catch(() => {});
  }
  if (ubah) { if (S.at === 'chat') log(); else gambarAman(); }
  for (const e of document.querySelectorAll('[data-h]')) { const d = { h: +e.dataset.h, d: +e.dataset.d }, w = frac(d) * 100 + '%'; if ('box' in e.dataset) { e.previousElementSibling.style.setProperty('--p', w); e.textContent = sisa(d.h); } else { e.firstChild.style.setProperty('--p', w); e.lastChild.textContent = sisa(d.h); } }
}
const gagal = (x, j = 'Belum berhasil') => { S.err = x; S.judul = j; S.sheet = 'galat'; };
// Obrolan yang belum sempat dihapus dari server (misalnya tanpa internet) dicatat dan dicoba lagi saat aplikasi dibuka.
function hapusRuang(id) { const beres = () => { P.hapus = P.hapus.filter(x => x !== id); simpan(); }; if (!P.hapus.includes(id)) P.hapus.push(id); simpan(); return B.set('ruang/' + id, null).then(beres, e => { if (!ditolak(e)) throw e; beres(); }); }
function lepasObrolan(p) { if (S.tel?.p === p) akhiri(S.tel); const r = R.get(p.id); r?.lepas?.(); R.delete(p.id); P.people = P.people.filter(q => q !== p); simpan(); return r?.mati ? Promise.resolve() : hapusRuang(p.id); }

const act = {
  list() { S.at = 'list'; }, setel() { S.at = 'setel'; }, tersem() { S.at = 'tersem'; }, balik() { S.at = S.dari || 'list'; },
  timer() { S.dari = S.at === 'setel' ? 'setel' : 'list'; S.pick = P.hour; S.at = 'timer'; }, pakai() { P.hour = S.pick; S.at = S.dari || 'list'; },
  invite() { S.at = 'invite'; if (!S.code || S.kodeExp < now() + 6e4) buatKode(); }, kode() { buatKode(); },
  tutup() { S.tutup = !S.tutup; }, mode() { P.mode = P.mode === 'malam' ? 'pagi' : 'malam'; }, sembunyi() { P.sembunyi = !P.sembunyi; }, auto() { P.auto = !P.auto; },
  close() { S.sheet = null; }, menu() { S.sheet = 'menu'; }, panduan() { S.sheet = 'panduan'; }, 'ask-block'() { S.sheet = 'block'; }, 'ask-bersih'() { S.sheet = 'bersih'; },
  gantiNama() { S.nb = nm(who()); S.sheet = 'nama'; }, simpanNama() { who().alias = (S.nb || '').trim(); S.sheet = null; },
  sem() { const p = who(); p.sem = !p.sem; S.sheet = null; S.at = 'list'; },
  once() { S.once = !S.once; if (S.once && !P.kenal) { P.kenal = 1; S.sheet = 'satu'; } },
  telp() { telepon(who()); }, jawab() { jawab(); }, tolak() { akhiri(S.tel); }, spk() { const t = S.tel; t.spk = !t.spk; T.speaker(t.spk); },
  bisu() { const t = S.tel; t.bisu = !t.bisu; t.mik?.getTracks().forEach(k => { k.enabled = !t.bisu; }); },
  async cek() { S.angka = await Z.sidik(aku.pub, who().pub); S.sheet = 'cek'; },
  async wipe() { S.sheet = null; const a = pesan(who()); if (a.length) await B.update(Object.fromEntries(a.map(m => [`ruang/${S.id}/pesan/${m.id}`, null]))); },
  async lenyap() { S.sheet = null; const m = pesan(who()).find(m => m.id === S.sel && m.me); if (m) await B.set(`ruang/${S.id}/pesan/${m.id}`, bekas(m, 1)); },
  siaga() { P.siaga = !P.siaga; P.tanya = 1; S.sheet = null; HP()?.siaga(P.siaga); }, privasi() { location.href = 'privasi.html'; }, lapor() { S.sheet = 'lapor'; },
  async block() { const p = who(); S.sheet = null; S.at = 'list'; await lepasObrolan(p); },
  async bersih() {
    S.sheet = null; if (S.kodeLama) await B.set('undangan/' + S.kodeLama, null).catch(() => {});
    for (const p of [...P.people]) await lepasObrolan(p).catch(() => {});
    localStorage.removeItem('vosir'); await Z.hapusIdentitas(); await B.keluar(); location.reload();
  }
};
async function lapor(i) {
  const p = who();
  try { await B.set('laporan/' + Z.acak(12), { dari: B.uid, siapa: p.uid, alasan: ALASAN[i], s: B.cap }); S.sheet = 'terlapor'; }
  catch (e) { gagal(ditolak(e) ? 'Server belum menerima laporan. Aturan di Firebase perlu diperbarui.' : 'Laporan belum terkirim. Periksa internet.'); }
  draw();
}
const tawarSiaga = () => { if (HP()?.siaga && !P.siaga && !P.tanya && !S.sheet && S.at !== 'telp') { P.tanya = 1; S.sheet = 'siaga'; simpan(); } };
async function lakukan(d) { T.siapBunyi(); try { const r = act[d](); simpan(); draw(); if (r) { await r; if (d !== 'bersih') draw(); } } catch { gagal('Periksa internet, lalu coba lagi.'); draw(); } }
function bukaObrolan(id) { S.id = id; S.at = 'chat'; S.sheet = null; draw(); tandai(); }

document.addEventListener('pointerup', T.siapBunyi);
// Tahan kotak teman untuk membuka pilihan (ganti nama, laporkan, hapus kontak).
let tahan, ditahan, px, py;
const lepasTahan = () => clearTimeout(tahan);
view.addEventListener('pointerdown', e => { ditahan = false; lepasTahan(); const o = e.target.closest('[data-open]'); if (!o) return; px = e.clientX; py = e.clientY; tahan = setTimeout(() => { ditahan = true; S.id = o.dataset.open; S.sheet = 'menu'; draw(); }, 500); });
view.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - px, e.clientY - py) > 10) lepasTahan(); });
for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, lepasTahan);
view.addEventListener('click', e => {
  if (ditahan) { ditahan = false; return; } const al = e.target.closest('[data-alasan]'); if (al) return lapor(+al.dataset.alasan);
  const c = s => e.target.closest(s), z = c('[data-fs]'); if (z) { P.fs = +z.dataset.fs; simpan(); return draw(); }
  const q = c('[data-tarik]'); if (q) { S.sel = q.dataset.tarik; S.sheet = 'tarik'; return draw(); }
  const b = c('[data-buka]'); if (b) { tutupSekali(); S.buka = b.dataset.buka; S.bukaDi = S.id; B.set(`ruang/${S.id}/pesan/${S.buka}/o`, B.cap).catch(() => {}); return log(); }
  const o = c('[data-open]'), d = c('[data-do]'); if (o) return bukaObrolan(o.dataset.open);
  if (d && !(d.className === 'over' && e.target !== d)) lakukan(d.dataset.do);
});
view.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('p[role=button]')) { e.preventDefault(); e.target.click(); } });
view.addEventListener('input', e => {
  const t = e.target; if (t.id === 'text') S.drafts[S.id] = t.value; if (t.id === 'nb') S.nb = t.value; if (t.id === 'kode') S.join = t.value; if (t.id === 'jam') { S.pick = +t.value; pick(); }
  if (t.id === 'nama') { P.nama = t.value; simpan(); const a = $('.prof .av'), h = P.nama.trim(); if (h) a.textContent = [...h][0].toUpperCase(); else a.innerHTML = MARK; }
});
view.addEventListener('change', e => { if (e.target.id === 'nama') P.people.forEach(kirimNama); });
view.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'form') {
    const i = $('#text'), x = i.value.trim(), id = S.id; if (!x) return; i.value = ''; S.drafts[id] = ''; i.focus();
    try { await kirim(x); } catch { S.drafts[id] = x; gagal('Pesan belum terkirim. Tulisannya masih ada di kolom ketik.'); draw(); }
  } else {
    const k = S.join.toUpperCase().replace(/[^A-Z0-9]/g, ''), err = t => { const n = $('#err'); if (n) n.textContent = t; }; if (k.length !== 6) return err('Kode harus berisi 6 huruf atau angka.');
    err('Menyambungkan...'); try { const { id, lama } = await gabung(k); S.join = ''; bukaObrolan(id); tawarSiaga(); draw(); if (lama) { gagal('Obrolan lamanya masih ada, jadi tidak dibuat dobel.', 'Kalian sudah terhubung'); draw(); } } catch (x) { err(typeof x === 'string' ? x : 'Belum bisa tersambung. Periksa internet.'); }
  }
});
for (const t of ['copy', 'cut', 'contextmenu', 'dragstart']) document.addEventListener(t, e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
let nt;
function notif(p) {
  if (S.at === 'list' && !S.sheet) draw(); const n = $('#notif'); n.dataset.id = p.id;
  n.innerHTML = LOGO + `<span><b>${P.sembunyi || p.sem ? 'Pesan baru' : esc(nm(p))}</b>${BLUR}</span><i class="dot"></i>`; n.hidden = false; clearTimeout(nt); nt = setTimeout(() => { n.hidden = true; }, 4500);
}
$('#notif').onclick = e => { e.currentTarget.hidden = true; bukaObrolan(e.currentTarget.dataset.id); };
// Saat aplikasi ditinggal, isi layar disembunyikan dan pesan sekali baca dihabiskan.
function layarBerubah() {
  const g = gelap(); $('#app').style.visibility = g ? 'hidden' : ''; if (!B) return;
  if (S.tel?.st === 'dering' && !g) { HP()?.diam?.(); T.bunyikan(true); }
  if (!S.tel) HP()?.selesai?.();
  if (g) { tutupSekali(); if (P.auto) S.tutup = true; } else { tick(); if (S.at === 'chat') { log(); tandai(); } }
  if (S.at === 'list' && !S.sheet) draw();
}
document.addEventListener('visibilitychange', layarBerubah);
window.vosirLayar = layarBerubah; // dipanggil aplikasi Android saat dibuka atau ditinggal
// Dipanggil tombol Kembali di Android. Mengembalikan false kalau sudah di halaman depan.
window.vosirKembali = () => { if (S.at === 'telp') return true; if (S.sheet) S.sheet = null; else if (S.at === 'list') return false; else S.at = S.at === 'tersem' ? 'setel' : S.at === 'timer' ? S.dari || 'list' : 'list'; draw(); return true; };

const layar = (h, t) => { view.className = 'plan'; view.innerHTML = `<div class="empty"><h3>${h}</h3><p>${t}</p></div>`; };
(async () => {
  draw(); layar('Vosir', 'Menyambungkan...');
  if (!crypto?.subtle) return layar('Tidak bisa dibuka', 'Vosir butuh alamat https agar enkripsinya bekerja.');
  try {
    aku = await Z.identitas(); const b = await (window.vosirUji ? window.vosirUji() : sambung());
    if (!b) return layar('Belum tersambung ke server', 'Isi web/config.js dengan konfigurasi Firebase.');
    B = b;
  } catch {
    // Misalnya HP baru menyala dan internetnya belum siap: dicoba lagi sendiri.
    addEventListener('online', () => location.reload()); setTimeout(() => location.reload(), 20000);
    return layar('Belum bisa tersambung', 'Periksa internet. Vosir akan mencoba lagi sendiri.');
  }
  B.status(v => { if (S.online === v) return; S.online = v; if (v) { document.querySelector('.stat[role=status]')?.remove(); } else if (!S.sheet && S.at === 'list') draw(); });
  for (const p of P.people) pasang(p).catch(() => {});
  B.on('kotak/' + B.uid, async v => {
    for (const [id, u] of Object.entries(v || {})) {
      const ada = P.people.some(p => p.id === id);
      try { await tambah({ id, uid: u.uid, pub: u.pub, n: '' }); await B.set(`kotak/${B.uid}/${id}`, null); } catch { continue; }
      if (!ada) { S.code = S.kodeLama = null; if (S.at === 'invite') S.at = 'list'; tawarSiaga(); if (S.at !== 'chat') draw(); }
    }
  });
  if (HP()?.statusSiaga) P.siaga = HP().statusSiaga();
  for (const id of [...P.hapus]) hapusRuang(id).catch(() => {});
  layarBerubah(); draw(); setInterval(tick, 1000); satukan(); setInterval(satukan, 6e4);
})();
