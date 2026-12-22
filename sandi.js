// Enkripsi ujung ke ujung dengan WebCrypto bawaan perangkat.
// ECDH P-256 -> HKDF-SHA256 -> AES-256-GCM. Kunci pribadi dibuat di perangkat dan tidak bisa diekspor.
// Keterbatasan: kunci obrolan tetap sama selama obrolan ada (belum ada forward secrecy seperti protokol Signal).
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' };

const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('vosir', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kunci');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function simpanan(mode, f) {
  const d = await db();
  try {
    return await new Promise((ok, no) => {
      const t = d.transaction('kunci', mode), q = f(t.objectStore('kunci'));
      t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error);
    });
  } finally { d.close(); }
}

export async function identitas() {
  let k = await simpanan('readonly', s => s.get('aku'));
  if (!k) {
    k = await crypto.subtle.generateKey(EC, false, ['deriveBits']);
    await simpanan('readwrite', s => s.put(k, 'aku'));
  }
  return { priv: k.privateKey, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) };
}
export const hapusIdentitas = () => simpanan('readwrite', s => s.clear());

export async function kunciObrolan(priv, pubLawan, rid) {
  const pub = await crypto.subtle.importKey('raw', ub64(pubLawan), EC, false, []);
  const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
  const ikm = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(rid), info: enc.encode('vosir-v1') },
    ikm, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// "terikat" ikut diautentikasi, jadi server tidak bisa memindahkan pesan ke obrolan, pengirim, atau umur lain.
export async function tutup(kunci, isi, terikat) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  // Panjang dibulatkan agar ukuran pesan tidak membocorkan isinya.
  const polos = enc.encode(JSON.stringify(isi)), n = Math.ceil((polos.length + 1) / 256) * 256;
  const p = new Uint8Array(n).fill(32); p.set(polos);
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(terikat) }, kunci, p);
  return b64(iv) + '.' + b64(c);
}
export async function buka(kunci, teks, terikat) {
  const [iv, c] = teks.split('.').map(ub64);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(terikat) }, kunci, c)));
}

// Angka yang sama di kedua HP berarti tidak ada yang menyusup saat bertukar kode.
export async function sidik(a, b) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode([a, b].sort().join('|'))));
  return Array.from({ length: 6 }, (_, i) => String(((h[i * 4] << 24 | h[i * 4 + 1] << 16 | h[i * 4 + 2] << 8 | h[i * 4 + 3]) >>> 0) % 100000).padStart(5, '0')).join(' ');
}
export const acak = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
export function kode() {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = '';
  while (s.length < 6) { const v = crypto.getRandomValues(new Uint8Array(1))[0]; if (v < 248) s += a[v % 31]; }
  return s;
}
