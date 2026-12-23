// Vitesse d'ouverture (version fabriquée dist/) : la bibliothèque PDF ne bloque plus l'ouverture (chargée en arrière-plan,
// attendue au besoin), le service worker la garde sur le téléphone (PDF même sans réseau), la page est compactée.
// Lancer après python3 build.py. Rien n'est écrit en ligne (mode local, données d'exemple).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(8161);
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const JSPDF = fs.readFileSync(path.join(__dirname, 'vendor/jspdfpkg/package/dist/jspdf.umd.min.js'));
(async () => {
  process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); let lent = 0, demandes = 0;
  await ctx.route(/cdnjs\.cloudflare\.com\/.*jspdf/, async r => { demandes++; if (lent) await new Promise(x => setTimeout(x, lent)); r.fulfill({ body: JSPDF, contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await ctx.route(/accounts\.google|supabase\.co|geopf|insee|fonts\./, r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  t(!/<script src="https:\/\/cdnjs[^"]*jspdf/.test(html), 'la page n\'attend plus la bibliothèque PDF pour s\'afficher');
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  t(html.length < src.length * 0.9, 'page compactée : ' + Math.round(html.length / 1024) + ' Ko au lieu de ' + Math.round(src.length / 1024) + ' Ko');
  // bibliothèque lente : l'appli s'affiche quand même tout de suite
  lent = 4000; const t0 = Date.now();
  await p.goto('http://localhost:8161/'); await p.waitForFunction(() => typeof MODE !== 'undefined' && MODE === 'connexion' && document.querySelector('#app').innerText.length > 40, null, { timeout: 10000 });
  const affiche = Date.now() - t0; t(affiche < 3000, 'écran affiché en ' + affiche + ' ms sans attendre la bibliothèque PDF (4 s)');
  t(await p.evaluate(() => !window.jspdf), 'bibliothèque PDF pas encore là à l\'affichage');
  // un PDF demandé tout de suite : attendu, pas d'erreur
  await p.evaluate(() => { MODE = 'local'; SB = null; S = demo(); render(); });
  const pages = await p.evaluate(async () => { const b = S.baux[0]; const d = await pdfDe('<h1>Quittance</h1><p>Test</p>'); return d.getNumberOfPages(); });
  t(pages === 1, 'PDF demandé avant la fin du chargement : attendu puis fait (' + pages + ' page)');
  lent = 0;
  // service worker : la bibliothèque est gardée sur le téléphone, le PDF se fait sans réseau
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(2500);
  const gardee = await p.evaluate(async () => { const c = await caches.open('libs-1'); return (await c.keys()).map(r => r.url.split('/').pop()); });
  t(gardee.includes('jspdf.umd.min.js'), 'service worker : bibliothèque PDF gardée sur le téléphone ' + JSON.stringify(gardee));
  const avant = demandes; await ctx.setOffline(true);
  await p.reload(); await p.waitForTimeout(2500);
  const hors = await p.evaluate(async () => { try { MODE = 'local'; SB = null; S = demo(); render(); const d = await pdfDe('<h1>Quittance</h1>'); return d.getNumberOfPages(); } catch (e) { return e.message; } });
  t(hors === 1, 'sans réseau : l\'appli s\'ouvre et le PDF se fait (' + hors + ')');
  t(demandes === avant, 'sans réseau : rien redemandé à internet');
  await ctx.setOffline(false);
  t(!errs.filter(e => !/gis is not defined/.test(e)).length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
