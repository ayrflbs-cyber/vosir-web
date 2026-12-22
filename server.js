// Penghubung ke Firebase Realtime Database. Server hanya melihat sandi, waktu, dan ID acak.
import cfg from './config.js';
const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
export async function sambung() {
  if (!cfg.apiKey || !cfg.databaseURL) return null;
  const [{ initializeApp }, A, D] = await Promise.all(['app', 'auth', 'database'].map(x => import(`${V}firebase-${x}.js`)));
  const app = initializeApp(cfg), auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
  await auth.authStateReady();
  if (!auth.currentUser) await A.signInAnonymously(auth);
  const d = D.getDatabase(app), r = p => D.ref(d, p); let beda = 0;
  D.onValue(r('.info/serverTimeOffset'), s => { beda = s.val() || 0; });
  return {
    uid: auth.currentUser.uid, cap: D.serverTimestamp(),
    now: () => Date.now() + beda,
    get: async p => (await D.get(r(p))).val(),
    set: (p, v) => D.set(r(p), v),
    update: o => D.update(D.ref(d), o),
    on: (p, f, gagal) => D.onValue(r(p), s => f(s.val()), gagal || (() => {})),
    status: f => D.onValue(r('.info/connected'), s => f(!!s.val())),
    keluar: () => auth.currentUser.delete().catch(() => A.signOut(auth))
  };
}
