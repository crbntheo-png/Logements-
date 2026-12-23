// Vitesse d'ouverture sur téléphone : écran 390 px, réseau 4G lent (150 ms, 1,6 Mb/s), processeur ralenti x4.
// Mesure le premier affichage utile (la page a son contenu) et "interactif" (plus de longue tâche ensuite).
// Usage : python3 build.py && node tests/vitesse.js [nb_essais]
// 3 cas : 1) fichier local + données d'exemple, 2) dist/ première visite (écran de connexion),
// 3) dist/ compte de test connecté, 2e ouverture (service worker + copie gardée sur l'appareil). Rien n'est écrit.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1'; // voir aussi les demandes du service worker
const { chromium } = require('playwright');
const ROUTE = new WeakSet();
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const RACINE = process.env.RACINE || path.join(__dirname, '..'), DIST = path.join(RACINE, 'dist'), N = +(process.argv[2] || 3);
const RTT = 150, DEBIT = 1.6e6 / 8; // octets/s
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let d = fs.readFileSync(f); const h = { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
  if (/\.(html|js|json|webmanifest)$/.test(f)) { d = zlib.gzipSync(d, { level: 6 }); h['Content-Encoding'] = 'gzip'; } // comme Cloudflare (compressé)
  r.writeHead(200, h); r.end(d);
}).listen(8131);
// Bibliothèques des CDN (cdnjs n'est pas joignable d'ici) : servies depuis tests/vendor avec le délai d'un vrai téléchargement 4G lent
const VENDOR = { 'jspdf.umd.min.js': 'jspdfpkg/package/dist/jspdf.umd.min.js' };
const DEJA = new WeakMap(); // cache du navigateur : une bibliothèque déjà téléchargée dans ce contexte arrive tout de suite
const cdn = async (r, ctx) => {
  const nom = Object.keys(VENDOR).find(k => r.request().url().endsWith(k));
  if (!nom) return r.abort();
  const d = fs.readFileSync(path.join(__dirname, 'vendor', VENDOR[nom])); const vu = DEJA.get(ctx) || new Set(); DEJA.set(ctx, vu);
  if (!vu.has(nom)) await new Promise(ok => setTimeout(ok, 3 * RTT + zlib.gzipSync(d).length / DEBIT * 1000)); // DNS+TLS+requête, puis transfert
  vu.add(nom);
  r.fulfill({ body: d, contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' } });
};
const SONDE = `(() => { window.__m = { lt: [] }; let pdf; // moment où la bibliothèque PDF s'installe (tâche de fond, comptée à part)
  Object.defineProperty(window, 'jspdf', { configurable: true, get: () => pdf, set: v => { pdf = v; window.__m.pdf = performance.now(); } });
  try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__m.lt.push([e.startTime, e.startTime + e.duration]))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  const v = () => { const a = document.getElementById('app'); if (!window.__m.utile && a && a.innerText.trim().length > 40 && !/Chargement/.test(a.innerText.slice(0, 60))) window.__m.utile = performance.now(); };
  new MutationObserver(v).observe(document, { childList: true, subtree: true, characterData: true }); })();`;
async function ouvrir(ctx, url, avant) {
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/accounts\.google\.com|data\.geopf\.fr/, r => r.abort());
  if (!ROUTE.has(ctx)) { ROUTE.add(ctx); await ctx.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/, r => cdn(r, ctx)); } // aussi ce que demande le service worker
  await p.addInitScript(SONDE);
  const c = await ctx.newCDPSession(p);
  await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: RTT, downloadThroughput: DEBIT, uploadThroughput: 750e3 / 8 });
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  if (avant) await avant(p);
  const t0 = Date.now(); await p.goto(url, { waitUntil: 'load', timeout: 60000 }); const charge = Date.now() - t0;
  await p.waitForFunction(() => window.__m && window.__m.utile, null, { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(4000);
  const m = await p.evaluate(() => { const fcp = performance.getEntriesByName('first-contentful-paint')[0]; const nav = performance.getEntriesByType('navigation')[0];
    const res = performance.getEntriesByType('resource').map(r => [r.name.split('/').pop().slice(0, 30), Math.round(r.transferSize / 1024)]);
    const pdf = window.__m.pdf, fond = x => pdf && x[0] <= pdf && pdf <= x[1] + 5, lts = window.__m.lt.filter(x => !fond(x));
    const pdfMs = Math.round(window.__m.lt.filter(fond).reduce((a, x) => a + x[1] - x[0], 0));
    const utile = window.__m.utile || 0, fin = lts.filter(x => x[1] >= utile - 50).reduce((a, x) => Math.max(a, x[1]), utile);
    const lt = lts.filter(x => x[0] < fin + 1).reduce((a, x) => a + x[1] - x[0], 0);
    return { fcp: fcp ? Math.round(fcp.startTime) : 0, utile: Math.round(utile), interactif: Math.round(fin), dcl: Math.round(nav.domContentLoadedEventEnd), octets: Math.round(nav.transferSize / 1024), longues: Math.round(lt), pdf: pdf ? Math.round(pdf) : 0, pdfMs, res, mode: typeof MODE !== 'undefined' ? MODE : '?' }; });
  m.charge = charge; m.errs = errs.length; await c.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await p.close(); return m;
}
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
function bilan(titre, l) {
  const k = ['fcp', 'utile', 'interactif', 'dcl', 'longues', 'pdf'];
  console.log(titre.padEnd(44), k.map(x => x + ' ' + med(l.map(m => m[x])) + ' ms').join(' · '), '· mode', l[0].mode, l[0].errs ? '· erreurs ' + l[0].errs : '');
  if (process.env.DETAIL) console.log('   ', JSON.stringify(l[0].res));
}
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {});
  const vue = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true };
  // 1) fichier local (mode local), données d'exemple déjà sur l'appareil
  let l = [];
  for (let i = 0; i < N; i++) {
    const ctx = await b.newContext(vue); const p = await ctx.newPage(); await p.route(/^https?:\/\//, r => r.abort());
    const url = 'file://' + path.join(RACINE, 'index.html');
    await p.goto(url); await p.waitForTimeout(500); await p.evaluate(() => { S = demo(); save(); }); await p.close();
    l.push(await ouvrir(ctx, url)); await ctx.close();
  }
  bilan('1) local, données d\'exemple', l);
  // 2) dist/ première visite (rien en cache) : écran de connexion
  l = [];
  for (let i = 0; i < N; i++) { const ctx = await b.newContext({ ...vue, serviceWorkers: 'block' }); l.push(await ouvrir(ctx, 'http://localhost:8131/')); await ctx.close(); }
  bilan('2) dist, 1re visite (connexion)', l);
  console.log('   octets transférés (Ko) :', l[0].octets, 'page +', JSON.stringify(l[0].res.filter(r => r[1] > 0)));
  // 3) dist/ compte de test connecté, ouverture suivante (service worker + copie sur l'appareil)
  const ctx = await b.newContext(vue); const p = await ctx.newPage();
  await p.route(/accounts\.google\.com|cdnjs|jsdelivr/, r => r.abort());
  await p.goto('http://localhost:8131/'); await p.waitForTimeout(1500);
  const lu = await p.evaluate(async () => { const r = await SB.auth.signInWithPassword({ email: 'test-a@gestion-test.fr', password: 'TestMotDePasse-2026!' }); if (r.error) return r.error.message; await apresConnexion(r.data.user); await new Promise(ok => setTimeout(ok, 3000)); return MODE; });
  await p.evaluate(() => navigator.serviceWorker.ready).catch(() => {}); await p.waitForTimeout(1500); await p.close();
  l = []; for (let i = 0; i < N; i++) l.push(await ouvrir(ctx, 'http://localhost:8131/'));
  bilan('3) dist, connecté, ouverture suivante (' + lu + ')', l);
  console.log('   octets réseau (Ko) :', JSON.stringify(l[0].res.filter(r => r[1] > 0)));
  // 4) pareil, mais la connexion a plus d'une heure (jeton à renouveler : cas habituel le matin)
  const perime = p => p.addInitScript(() => { const k = 'gestion-sci-auth', x = JSON.parse(localStorage.getItem(k) || 'null'); if (x && x.expires_at > Date.now() / 1000) { x.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem(k, JSON.stringify(x)); } });
  l = []; for (let i = 0; i < N; i++) l.push(await ouvrir(ctx, 'http://localhost:8131/', perime));
  bilan('4) dist, connecté, jeton à renouveler', l);
  // 5) pareil, sans réseau (métro, campagne) : la copie gardée sur l'appareil doit s'afficher
  l = []; for (let i = 0; i < Math.min(N, 2); i++) l.push(await ouvrir(ctx, 'http://localhost:8131/', async p => { await perime(p); await p.route(/supabase\.co/, r => r.abort('internetdisconnected')); }));
  bilan('5) dist, connecté, jeton à renouveler, hors ligne', l);
  await ctx.close(); await b.close(); srv.close();
})().catch(e => { console.log('❌', e.message); process.exit(1); });
