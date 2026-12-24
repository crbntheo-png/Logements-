// Test de bout en bout de la version installable contre la vraie base Supabase
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = require('path').join(__dirname, '..', 'dist'), out = __dirname + '/shots9';
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0); // port libre : plusieurs sessions peuvent lancer ce test en même temps
const MDP = 'TestMotDePasse-2026!';
const log = (...a) => console.log(...a);
// Verdicts clairs : chaque étape dit ✅ ou ❌, et le test finit en erreur s'il y a un ❌
let ko = 0; const ok = (cond, quoi, val) => { if (!cond) ko++; console.log((cond ? '✅ ' : '❌ ') + quoi + (val !== undefined ? ' → ' + JSON.stringify(val) : '')); };
// jsPDF local (tests/vendor, rempli par sh tests/prepare.sh) : s'il manque, on ne plante pas, on bloque juste ce fichier
const JSPDF = __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js';
if (!fs.existsSync(JSPDF)) console.log('ℹ️ tests/vendor absent (sh tests/prepare.sh) : jsPDF bloqué, sans effet sur ce test');
// La version testée est dist/ : prévenir si elle est plus vieille que index.html
if (fs.statSync(path.join(DIST, 'index.html')).mtimeMs < fs.statSync(path.join(__dirname, '..', 'index.html')).mtimeMs) console.log('⚠️ dist/ plus vieux que index.html : lance python3 build.py avant ce test (puis git checkout dist)');
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } } : {});
  const errs = [];
  const nouvelle = async (vp) => { const ctx = await b.newContext({ viewport: vp, ignoreHTTPSErrors: true, serviceWorkers: 'block' }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.route('**/jspdf.umd.min.js', r => fs.existsSync(JSPDF) ? r.fulfill({ path: JSPDF, contentType: 'application/javascript' }) : r.abort()); return p; };
  const connecter = async (p, email) => { await p.evaluate(async ([e, m]) => { const r = await SB.auth.signInWithPassword({ email: e, password: m }); if (r.error) throw new Error(r.error.message); await apresConnexion(r.data.user); }, [email, MDP]); await p.waitForTimeout(800); };
  // A : connexion, écran de connexion d'abord
  const A = await nouvelle({ width: 390, height: 844 });
  await A.goto(`http://localhost:${srv.address().port}/`); await A.waitForTimeout(1500);
  ok(await A.evaluate(() => MODE) === 'connexion', 'Écran de connexion au démarrage', await A.evaluate(() => MODE));
  await A.screenshot({ path: out + '/1-connexion.png' });
  // Connexion par code e-mail (serveur simulé : aucun e-mail réel) : durée annoncée, code expiré → message clair + "Recevoir un nouveau code"
  const otp = await A.evaluate(async () => {
    const vrai = { s: SB.auth.signInWithOtp, v: SB.auth.verifyOtp }; let envois = 0;
    SB.auth.signInWithOtp = async () => { envois++; return { data: {}, error: null }; };
    SB.auth.verifyOtp = async () => ({ data: { user: null }, error: { code: 'otp_expired', message: 'Token has expired or is invalid' } });
    CONNEXION.parCode = true; render();
    document.getElementById('auth_email').value = 'test-a@gestion-test.fr'; await envoyerCode(document.getElementById('auth_email').form);
    const duree = document.querySelector('.auth-card').innerText;
    CONNEXION.envoyeLe = Date.now() - 11 * 60000; // code reçu il y a 11 min
    document.getElementById('auth_code').value = '123456'; await verifierCode(document.getElementById('auth_code').form);
    await new Promise(r => setTimeout(r, 150)); const err = document.querySelector('.auth-err'), btn = document.getElementById('auth_renvoi');
    const r = { duree: /valable 10 minutes/.test(duree) && !/(1 heure|60 minutes)/.test(duree), msg: err && err.innerText.split('\n')[0], role: err && err.getAttribute('role'), bouton: btn && btn.textContent, focus: document.activeElement === btn };
    await renvoyerCode(); r.renvoye = envois === 2 && !document.querySelector('.auth-err') && CONNEXION.etape === 'code';
    SB.auth.signInWithOtp = vrai.s; SB.auth.verifyOtp = vrai.v; CONNEXION = { etape: 'email', email: '' }; render(); return r; });
  ok(otp.duree, 'Le code est annoncé valable 10 minutes');
  ok(otp.msg && /expiré/.test(otp.msg) && otp.role === 'alert', 'Code expiré : message clair annoncé', otp.msg);
  ok(otp.bouton === 'Recevoir un nouveau code' && otp.focus, 'Code expiré : bouton "Recevoir un nouveau code" (focus dessus)');
  ok(otp.renvoye, 'Le bouton renvoie un code à la même adresse');
  // Restes d'un ancien passage interrompu (espace "SCI Test A" pas supprimé) : on nettoie avant
  await connecter(A, 'test-a@gestion-test.fr');
  const restes = await A.evaluate(async () => { const r = await SB.from('espaces').select('id,nom'); const L = (r.data || []).filter(e => e.nom === 'SCI Test A'); for (const e of L) await SB.from('espaces').delete().eq('id', e.id); if (L.length) await apresConnexion(SB_USER); return L.length; });
  if (restes) log('ℹ️ Nettoyé', restes, 'espace(s) laissé(s) par un ancien test');
  await A.waitForTimeout(800);
  // Les comptes de test servent aussi à d'autres tests (ex. "Test synchro") : s'ils ont déjà un espace, on passe par "Nouvel espace"
  const modeA = await A.evaluate(() => MODE), autresA = await A.evaluate(() => ESPACES.length);
  ok(modeA === 'nouvel-espace' || (modeA === 'partage' && autresA > 0), 'Après connexion : création d\'espace proposée (ou espace existant ouvert)', [modeA, autresA + ' espace(s)']);
  if (modeA !== 'nouvel-espace') { await A.evaluate(() => { MODE = 'nouvel-espace'; render(); }); await A.waitForTimeout(300); }
  await A.screenshot({ path: out + '/2-nouvel-espace.png' });
  await A.fill('#esp_nom', 'SCI Test A'); await A.click('#esp_btn'); await A.waitForTimeout(1500);
  const espA = await A.evaluate(() => [MODE, ESPACE, S.sci.nom]);
  ok(espA[0] === 'partage' && espA[1] && espA[2] === 'SCI Test A', 'Espace créé', espA);
  // ajouter un bien et un locataire
  await A.evaluate(() => { S.biens.push({ id: 'b1', nom: 'Studio test', type: 'Studio', adresse: '1 rue Test', cp: '35000', ville: 'Rennes', meuble: 'vide' }); S.baux.push({ id: 'l1', bienId: 'b1', nom: 'Jean Test', typeBail: 'vide', dateEntree: '2026-01-01', suiviDepuis: '2026-11', loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [] }); save(); render(); });
  await A.waitForTimeout(1500);
  // recharger : les données reviennent du serveur
  await A.reload(); await A.waitForTimeout(2500);
  const rech = await A.evaluate(() => [MODE, S.biens.length, S.baux.length, S.sci.nom]);
  ok(rech.join() === 'partage,1,1,SCI Test A', 'Après rechargement : données revenues du serveur', rech);
  await A.screenshot({ path: out + '/3-accueil-A.png', fullPage: true });
  // B : ne voit rien
  const B = await nouvelle({ width: 1280, height: 860 });
  await B.goto(`http://localhost:${srv.address().port}/`); await B.waitForTimeout(1200);
  await connecter(B, 'test-b@gestion-test.fr');
  const bSans = await B.evaluate(() => [MODE, ESPACES.filter(e => e.nom === 'SCI Test A').length]);
  ok(bSans[1] === 0, 'B (pas invité) ne voit pas l\'espace de A', bSans);
  const fuite = await B.evaluate(async (id) => { const r = await SB.from('docs').select('*').eq('espace_id', id); return [r.data && r.data.length, r.error && r.error.message]; }, await A.evaluate(() => ESPACE));
  ok(fuite[0] === 0, 'B ne lit pas les données de A', fuite);
  const ecrit = await B.evaluate(async (id) => { const r = await SB.from('docs').insert({ espace_id: id, coll: 'biens', doc_id: 'pirate', data: { id: 'pirate' } }); return r.error ? 'refusé: ' + r.error.code : 'ACCEPTÉ'; }, await A.evaluate(() => ESPACE));
  ok(/^refusé/.test(ecrit), 'B ne peut pas écrire chez A', ecrit);
  // A invite B
  await A.evaluate(() => reglage('membres')); await A.waitForTimeout(1200); // rubrique repliée : on l'ouvre comme le fait un utilisateur
  await A.fill('#inv_email', 'test-b@gestion-test.fr'); await A.click('form:has(#inv_email) button.primary'); await A.waitForTimeout(1500);
  // Invitation en attente, ou déjà acceptée (une autre session de test connectée en test-b l'accepte parfois aussitôt)
  const inv = await A.evaluate(async () => { const r = await SB.from('invitations').select('email').eq('espace_id', ESPACE), m = await SB.from('membres').select('user_id').eq('espace_id', ESPACE); return [S.sci.nom, (r.data || []).map(x => x.email), (m.data || []).length]; });
  ok(inv[0] === 'SCI Test A' && (inv[1].includes('test-b@gestion-test.fr') || inv[2] >= 2), 'A invite B dans "SCI Test A" (invitation en attente ou déjà acceptée)', inv);
  await A.evaluate(() => { if (!document.getElementById('overlay').hidden) closeOverlay(); }); // fenêtre "prévenir la personne"

  await A.screenshot({ path: out + '/4-membres.png', fullPage: true });
  // B se reconnecte : rejoint l'espace
  await B.evaluate(() => apresConnexion(SB_USER)); await B.waitForTimeout(2500);
  await B.evaluate(id => ouvrirEspace(id), await A.evaluate(() => ESPACE)); await B.waitForTimeout(2500);
  const bApres = await B.evaluate(() => [MODE, ESPACES.map(e => e.nom), S.baux.map(x => x.nom)]);
  ok(bApres[0] === 'partage' && bApres[1].includes('SCI Test A') && bApres[2].includes('Jean Test'), 'B invité voit l\'espace et le locataire', bApres);
  // temps réel : A marque le loyer payé, B le voit
  await A.evaluate(() => location.hash = 'locataires'); await A.waitForTimeout(500);
  await A.evaluate(() => { S.paiements.push({ id: 'p1', bailId: 'l1', mois: '2026-11', montant: 520, date: '2026-11-08', mode: 'virement' }); save(); render(); });
  await B.waitForTimeout(4000);
  const direct = await B.evaluate(() => S.paiements.length);
  ok(direct === 1, 'B voit le paiement en direct', direct);
  await B.screenshot({ path: out + '/5-accueil-B.png', fullPage: true });
  // envoi d'e-mail : pas encore configuré
  // nettoyage
  const idA = await A.evaluate(() => ESPACE);
  await A.evaluate(async (id) => { await SB.from('espaces').delete().eq('id', id); }, idA);
  // Erreurs réseau de l'environnement de test (polices, Google, Insee… bloqués) : pas un bug de l'appli
  const graves = errs.filter(m => !/Failed to load resource|ERR_TUNNEL|ERR_FAILED|net::|gis is not defined|google is not defined/.test(m));
  ok(!graves.length, 'Aucune erreur de l\'appli', graves);
  await b.close(); srv.close();
  console.log(ko ? `❌ ${ko} étape(s) en échec` : '✅ test9 : tout est bon'); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
