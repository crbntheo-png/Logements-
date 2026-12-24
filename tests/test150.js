// Sauvegarde et restauration (Réglages › Sauvegarde et import), de bout en bout.
// A. Mode local (même faux stockage que test2) : données avec les champs récents (moisAConfirmer, creeLe, equipAuto, vente,
//    fraisAcqDepuis, efi, ag, exercices figés, prêts, amortissements…) → "Télécharger une sauvegarde" → tout vider →
//    "Ouvrir une sauvegarde" → mêmes données (écran et stockage). Bouton "Annuler". Copie du lundi (.json.txt) rouverte.
//    Vieille sauvegarde rouverte alors qu'un exercice est figé et des mois clôturés : ce qui est clôturé ne bouge pas, message 🔒.
// B. Vraie base (compte test-a, espace "Test Sauvegarde", supprimé à la fin même en cas d'échec) : le verrou serveur des
//    exercices figés tient face à une vieille sauvegarde, même rouverte par un téléphone qui ne sait pas que l'exercice est figé
//    (refus affiché, rien perdu). Aperçu de la copie du lundi (fonction sauvegarde) : AUCUN e-mail envoyé.
//    Lancer "python3 build.py" avant (B lit dist/). "node tests/test150.js local" : partie A seulement.
const { chromium } = require('playwright');
const menage = require('./menage');
const fs = require('fs'), path = require('path'), http = require('http');
const OUT = __dirname + '/shots150'; fs.mkdirSync(OUT, { recursive: true });
let KO = 0; const ok = (n, v, x) => { console.log((v ? '  ✓ ' : '  ✗ ') + n + (v || x === undefined ? '' : ' → ' + String(x).slice(0, 300))); if (!v) KO++; };
const FAKE = `
(() => {
  const store = {}; const subs = [];
  const notify = () => subs.forEach(s => s());
  const snapColl = c => { const docs = Object.keys(store).filter(p => p.startsWith(c + '/') && p.split('/').length === 2).map(p => ({ id: p.split('/')[1], exists: true, data: () => store[p] })); return { docs, size: docs.length, empty: !docs.length }; };
  const db = {
    collection: c => ({ onSnapshot: (fn) => { const s = () => fn(snapColl(c)); subs.push(s); setTimeout(s, 10); return () => {}; } }),
    doc: p => ({ onSnapshot: fn => { const s = () => fn({ exists: !!store[p], data: () => store[p] }); subs.push(s); setTimeout(s, 10); return () => {}; },
      set: async v => { store[p] = JSON.parse(JSON.stringify(v)); setTimeout(notify, 5); },
      delete: async () => { delete store[p]; setTimeout(notify, 5); } })
  };
  window.__store = store; window.__mails = [];
  const mcp = { callTool: async (srv, tool, input) => { window.__mails.push(input); return { payload: { id: 'x' } }; } };
  window.claude = { use: async n => n === 'db' ? db : n === 'mcp' ? mcp : n === 'downloads' ? { save: async r => { window.__dl = { nom: r.filename, data: typeof r.data === 'string' ? r.data : null }; return { status: 'saved' }; } } : null };
})();`;
// comparaison sans l'ordre des listes ni des clés ; lastExport (date du téléchargement) mis de côté
const NORM = `window.__norm = o => { const t = x => Array.isArray(x) ? x.map(t).sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).filter(k => k !== 'lastExport').sort().map(k => [k, t(x[k])])) : x; return JSON.stringify(t(o)); };`;
const fichier = (name, txt) => ({ name, mimeType: name.endsWith('.json') ? 'application/json' : 'text/plain', buffer: Buffer.from(txt) });
const ouvrir = async (p, f) => { await p.setInputFiles('#importFile', f); await p.waitForTimeout(400); const t = await p.evaluate(() => (document.querySelector('#overlay .modal p') || {}).textContent || ''); if (await p.$('#cyes')) await p.click('#cyes'); await p.waitForTimeout(700); return t; };
const toastTxt = p => p.evaluate(() => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; });

async function partieA(b) {
  console.log('A. Mode local');
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.route(/accounts\.google\.com\/gsi/, r => r.abort());
  await p.route('**/jspdf.umd.min.js', r => r.fulfill({ path: __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js', contentType: 'application/javascript' }));
  await p.addInitScript(FAKE); await p.addInitScript(NORM);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(900);
  ok('mode partagé (faux stockage)', await p.evaluate(() => MODE) === 'partage');
  await p.evaluate(() => {
    S = demo(); const b0 = S.baux[0], b1 = S.baux[1];
    Object.assign(S.sci, { regime: 'IS', fraisAcq: 'charges', fraisAcqDepuis: 2026, efi: { 2025: { coches: { a1: true }, notes: 'ok' } }, ag: { 2025: { date: '2026-06-15', lieu: 'Siège', resolutions: [{ t: 'Approbation des comptes', vote: 'pour' }] } },
      ouverture: { capital: 1000, banque: 2500 } });
    b0.moisAConfirmer = ['2026-11']; b0.creeLe = '2026-12-01T10:00:00.000Z'; S.biens[0].equipAuto = true; S.biens[1].vente = { date: '2026-05-02', prix: 120000, frais: 3000 };
    S.paiements.push({ id: 'p2025', bailId: b0.id, mois: '2025-06', date: '2025-06-05', montant: 600, mode: 'virement' }, { id: 'p2602', bailId: b1.id, mois: '2026-02', date: '2026-02-05', montant: 480, mode: 'virement' });
    S.depenses.push({ id: 'd2025', date: '2025-04-01', montant: 100, categorie: 'Travaux', libelle: 'Peinture' });
    S.immos.push({ id: 'im2024', bienId: S.biens[0].id, date: '2024-03-01', valeur: 80000, duree: 30, libelle: 'Gros œuvre' });
    S.prets.push({ id: 'pr1', libelle: 'Prêt Agon', capital: 100000, taux: 1.5, duree: 240, debut: '2022-01-01' });
    S.fichiers.push({ id: 'fec2025', nom: 'FEC 2025 clôturé', cat: 'Autre', date: '2026-01-10', chemin: 'x/compta/fec.txt' });
    S.sci.exercices = { 2025: { le: '2026-01-10T09:00:00.000Z', par: 'test', cr: { resultat: 1234 }, fichierId: 'fec2025', empreinte: 'abc' } };
    S.quittances[b0.id + '|2026-11'] = '2026-11-08'; S.faits['x-test'] = '2026-12-01';
    save(); render();
  });
  await p.waitForTimeout(300);
  await p.evaluate(() => { S.sci.cloture = '2026-02'; save(); render(); }); // mois clôturés jusqu'à février 2026 (après les saisies)
  await p.waitForTimeout(600);
  ok('données de départ complètes (paiement 2025, février 2026, dépense 2025)', await p.evaluate(() => ['p2025', 'p2602'].every(i => S.paiements.some(x => x.id === i)) && S.depenses.some(x => x.id === 'd2025')));
  const ref = await p.evaluate(() => __norm(S)), refStore = await p.evaluate(() => __norm(window.__store));
  // 1. Télécharger une sauvegarde
  await p.evaluate(() => reglage('sauv')); await p.waitForTimeout(400);
  await p.click('button:has-text("Télécharger une sauvegarde")'); await p.waitForTimeout(500);
  const dl = await p.evaluate(() => window.__dl);
  ok('fichier de sauvegarde téléchargé (' + (dl && dl.nom) + ')', dl && /^sauvegarde-.*\.json$/.test(dl.nom) && dl.data && dl.data.length > 1000);
  const sauv = JSON.parse(dl.data);
  ok('la sauvegarde contient les champs récents', sauv.baux[0].moisAConfirmer && sauv.baux[0].creeLe && sauv.biens[0].equipAuto && sauv.biens[1].vente && sauv.sci.fraisAcqDepuis === 2026 && sauv.sci.efi && sauv.sci.ag && sauv.sci.exercices[2025] && sauv.prets.length && sauv.immos.length);
  ok('"Dernière sauvegarde" mise à jour', await p.evaluate(() => !!S.lastExport && /Dernière sauvegarde téléchargée : (?!jamais)/.test(document.body.innerText)));
  // 2. Tout vider
  await p.evaluate(() => { S = blank(); save(); render(); }); await p.waitForTimeout(500);
  ok('données vidées (stockage : seulement les réglages)', JSON.stringify(await p.evaluate(() => Object.keys(window.__store))) === '["meta/main"]');
  // 3. Ouvrir une sauvegarde
  const q = await ouvrir(p, fichier(dl.nom, dl.data));
  ok('demande de confirmation claire', /Remplacer les données de cet appareil par la sauvegarde/.test(q), q);
  ok('message "Sauvegarde ouverte" avec Annuler', /Sauvegarde ouverte/.test(await toastTxt(p)) && !!(await p.$('#toast .toast-undo')));
  ok('mêmes données qu\'avant (écran)', await p.evaluate(() => __norm(S)) === ref);
  await p.waitForTimeout(500);
  ok('mêmes données qu\'avant (stockage, document par document)', await p.evaluate(() => __norm(window.__store)) === refStore);
  // 4. Annuler juste après
  await p.click('#toast .toast-undo'); await p.waitForTimeout(500);
  ok('Annuler : revient comme avant l\'ouverture', await p.evaluate(() => S.biens.length === 0 && Object.keys(window.__store).length === 1));
  // 5. Copie du lundi (.json.txt, construite comme la fonction sauvegarde : réglages + une liste par collection)
  await ouvrir(p, fichier(dl.nom, dl.data)); await p.waitForTimeout(500);
  const hebdo = await p.evaluate(() => { const st = window.__store, o = {}; COLLS.forEach(c => o[c] = []); Object.keys(st).forEach(k => { const [c] = k.split('/'); if (c === 'meta') Object.assign(o, st[k]); else (o[c] = o[c] || []).push(st[k]); }); return JSON.stringify(o, null, 1); });
  await p.evaluate(() => { S = blank(); save(); }); await p.waitForTimeout(400);
  await ouvrir(p, fichier('sauvegarde-sci-exemple-2026-12-21.json.txt', hebdo)); await p.waitForTimeout(400);
  ok('copie du lundi (.json.txt) rouverte : mêmes données', await p.evaluate(() => __norm(S)) === ref);
  // 6. Vieille sauvegarde, alors que 2025 est figé et les mois clôturés jusqu'à février 2026
  const vieille = JSON.parse(dl.data);
  delete vieille.sci.exercices; vieille.sci.ouverture = { capital: 1 };
  vieille.paiements.find(x => x.id === 'p2025').montant = 999;                                   // modif d'un exercice figé
  vieille.depenses = vieille.depenses.filter(x => x.id !== 'd2025');                             // suppression d'un exercice figé
  vieille.depenses.push({ id: 'dNew25', date: '2025-09-01', montant: 50, categorie: 'Travaux', libelle: 'Ajout 2025' }); // ajout dans un exercice figé
  vieille.immos.find(x => x.id === 'im2024').valeur = 1;                                         // amortissement avant l'exercice figé
  vieille.fichiers = vieille.fichiers.filter(x => x.id !== 'fec2025');                           // FEC figé
  vieille.paiements.find(x => x.id === 'p2602').montant = 1;                                     // mois clôturé (février 2026)
  vieille.depenses.push({ id: 'dOuvert', date: '2026-10-01', montant: 70, categorie: 'Entretien', libelle: 'Période ouverte' }); // période ouverte : passe
  vieille.sci.nom = 'SCI Exemple restaurée';
  await ouvrir(p, fichier('vieille.json', JSON.stringify(vieille)));
  const t6 = await toastTxt(p); await p.screenshot({ path: OUT + '/A-vieille-sauvegarde.png' });
  const r6 = await p.evaluate(() => ({ ex: JSON.stringify(S.sci.exercices), ouv: S.sci.ouverture, p25: (S.paiements.find(x => x.id === 'p2025') || {}).montant, d25: !!S.depenses.find(x => x.id === 'd2025'), dNew: !!S.depenses.find(x => x.id === 'dNew25'),
    im: (S.immos.find(x => x.id === 'im2024') || {}).valeur, fec: !!S.fichiers.find(x => x.id === 'fec2025'), p2602: (S.paiements.find(x => x.id === 'p2602') || {}).montant, dOuvert: !!S.depenses.find(x => x.id === 'dOuvert'), nom: S.sci.nom }));
  ok('message 🔒 : 6 lignes d\'une période clôturée gardées', /🔒 6 lignes d'une période clôturée gardées comme avant/.test(t6), t6);
  ok('exercice 2025 figé gardé tel quel, bilan de départ aussi', /"resultat":1234/.test(r6.ex) && /fec2025/.test(r6.ex) && r6.ouv && r6.ouv.capital === 1000, JSON.stringify(r6));
  ok('paiement 2025 pas modifié, dépense 2025 pas supprimée, ajout 2025 refusé', r6.p25 === 600 && r6.d25 && !r6.dNew, JSON.stringify(r6));
  ok('amortissement 2024 et FEC figé intacts', r6.im === 80000 && r6.fec, JSON.stringify(r6));
  ok('mois clôturé (février 2026) intact', r6.p2602 === 480, JSON.stringify(r6));
  ok('le reste de la sauvegarde est bien repris (période ouverte, nom)', r6.dOuvert && r6.nom === 'SCI Exemple restaurée', JSON.stringify(r6));
  await p.waitForTimeout(500);
  ok('stockage : pareil (paiement 2025 à 600, exercice 2025 présent)', await p.evaluate(() => { const st = window.__store; return st['paiements/p2025'].montant === 600 && !!st['meta/main'].sci.exercices[2025] && !st['depenses/dNew25']; }));
  // 7. Fichier qui n'est pas une sauvegarde
  await p.setInputFiles('#importFile', fichier('n-importe.json', '{"bonjour": 1}')); await p.waitForTimeout(300);
  ok('mauvais fichier : refusé avec un message', /pas une sauvegarde/.test(await toastTxt(p)) && !(await p.$('#cyes')));
  ok('aucun e-mail envoyé', await p.evaluate(() => window.__mails.length) === 0);
  ok('aucune erreur JS', !errs.length, errs.join(' | '));
  await p.close();
}

async function partieB(b) {
  console.log('B. Vraie base (test-a), verrou serveur des exercices figés');
  const DIST = path.join(__dirname, '..', 'dist');
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { ok('dist/ présent (lancer python3 build.py)', false); return; }
  const types = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8150);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.route(/accounts\.google\.com\/gsi/, r => r.abort());
  let envois = 0; p.on('request', r => { if (/functions\/v1\/(sauvegarde|envoyer-gmail)/.test(r.url()) && r.method() === 'POST' && !/"apercu":true/.test(r.postData() || '')) envois++; });
  await p.addInitScript(NORM);
  let ESP = null;
  try {
    await p.goto('http://localhost:8150/'); await p.waitForTimeout(1200);
    await p.evaluate(async () => { const r = await SB.auth.signInWithPassword({ email: 'test-a@gestion-test.fr', password: 'TestMotDePasse-2026!' }); await apresConnexion(r.data.user); });
    await p.waitForTimeout(1500); await p.evaluate(() => { MODE = 'nouvel-espace'; render(); }); await p.fill('#esp_nom', 'Test Sauvegarde'); await p.click('#esp_btn'); await p.waitForTimeout(2500);
    ESP = menage(await p.evaluate(() => ESPACE));
    ok('espace de test créé', !!ESP);
    await p.evaluate(() => { S.sci.nom = 'Test Sauvegarde'; S.sci.regime = 'IS';
      S.biens.push({ id: 'b1', nom: 'Studio', type: 'Studio', meuble: 'vide' });
      S.baux.push({ id: 'l1', bienId: 'b1', nom: 'Locataire Test', typeBail: 'vide', dateEntree: '2024-01-01', loyerHC: 500, charges: 50, jourPaiement: 5, suiviDepuis: '2025-01', moisAConfirmer: ['2026-11'], creeLe: '2024-01-01T00:00:00.000Z' });
      S.paiements.push({ id: 'p25', bailId: 'l1', mois: '2025-06', date: '2025-06-05', montant: 550, mode: 'virement' }, { id: 'p26', bailId: 'l1', mois: '2026-06', date: '2026-06-05', montant: 550, mode: 'virement' });
      S.depenses.push({ id: 'd25', date: '2025-03-01', montant: 120, categorie: 'Entretien', libelle: 'Plombier' });
      save(); });
    await p.waitForTimeout(2500);
    await p.evaluate(() => { S.sci.exercices = { 2025: { le: '2026-01-15T09:00:00.000Z', par: 'test-a', cr: { resultat: 4321 }, empreinte: 'e' } }; save(); });
    await p.waitForTimeout(2500);
    const srvEtat = () => p.evaluate(async () => { const r = await SB.from('docs').select('coll, doc_id, data').eq('espace_id', ESPACE); const o = {}; (r.data || []).forEach(x => o[x.coll + '/' + x.doc_id] = x.data); return o; });
    let st = await srvEtat();
    ok('serveur : exercice 2025 figé enregistré', !!(st['meta/main'] && st['meta/main'].sci.exercices && st['meta/main'].sci.exercices[2025]));
    // Télécharger une sauvegarde (vrai téléchargement du navigateur)
    await p.evaluate(() => reglage('sauv')); await p.waitForTimeout(800);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Télécharger une sauvegarde")')]);
    const txt = fs.readFileSync(await d.path(), 'utf8'), sv = JSON.parse(txt);
    ok('sauvegarde téléchargée (' + d.suggestedFilename() + ')', sv.biens.length === 1 && sv.paiements.length === 2 && sv.sci.exercices[2025]);
    // vieille sauvegarde : sans l'exercice figé, paiement 2025 changé, dépense 2025 supprimée, et un changement normal
    const vieille = JSON.parse(txt); delete vieille.sci.exercices; vieille.paiements.find(x => x.id === 'p25').montant = 1; vieille.depenses = []; vieille.paiements.find(x => x.id === 'p26').montant = 560;
    // 1) l'appli à jour : elle garde elle-même ce qui est figé
    const q = await ouvrir(p, fichier('vieille.json', JSON.stringify(vieille)));
    ok('confirmation : "toutes les données de l\'espace … pour tous ses membres"', /toutes les données de l'espace "Test Sauvegarde" \(en ligne, pour tous ses membres\)/.test(q), q);
    const t1 = await toastTxt(p); await p.waitForTimeout(3000);
    ok('message 🔒 (2 lignes gardées)', /🔒 2 lignes d'une période clôturée/.test(t1), t1);
    st = await srvEtat();
    ok('serveur : paiement 2025 et dépense 2025 intacts, exercice 2025 toujours figé', st['paiements/p25'].montant === 550 && !!st['depenses/d25'] && st['meta/main'].sci.exercices[2025].cr.resultat === 4321, JSON.stringify(st['paiements/p25']));
    ok('serveur : le changement de 2026 est passé', st['paiements/p26'].montant === 560);
    // 2) un téléphone qui ne sait pas que 2025 est figé (vieille version) : c'est le serveur qui refuse
    vieille.paiements.find(x => x.id === 'p26').montant = 570;
    await p.evaluate(() => { S.sci.exercices = {}; synced['meta/main'] = JSON.stringify(metaObj()); try { localStorage.removeItem(refusCle()); } catch (e) {} });
    await ouvrir(p, fichier('vieille.json', JSON.stringify(vieille)));
    await p.waitForTimeout(5000); await p.screenshot({ path: OUT + '/B-refus-serveur.png' });
    const t2 = await toastTxt(p);
    ok('refus affiché : "pas enregistrés : l\'exercice 2025 est clôturé pour de bon" + Voir', /pas enregistrés? : l'exercice 2025 est clôturé pour de bon/.test(t2) && /Voir/.test(t2), t2);
    st = await srvEtat();
    ok('serveur : rien perdu (paiement 2025 à 550, dépense 2025 là, exercice 2025 figé)', st['paiements/p25'].montant === 550 && !!st['depenses/d25'] && !!st['meta/main'].sci.exercices[2025], JSON.stringify(st['paiements/p25']));
    ok('serveur : 2026 restauré (570)', st['paiements/p26'].montant === 570);
    const ecran = await p.evaluate(() => ({ p25: (S.paiements.find(x => x.id === 'p25') || {}).montant, d25: !!S.depenses.find(x => x.id === 'd25'), ex: !!(S.sci.exercices || {})[2025] }));
    ok('écran remis comme le serveur (paiement 2025 à 550, dépense là, exercice figé relu)', ecran.p25 === 550 && ecran.d25 && ecran.ex, JSON.stringify(ecran));
    ok('la saisie refusée est gardée ("Voir")', await p.evaluate(() => lireRefus().length) >= 2);
    // copie du lundi : aperçu par la fonction sauvegarde (rien n'est envoyé)
    const a = await p.evaluate(async () => { try { return await fnSauvegarde({ apercu: true }); } catch (e) { return { err: e.message }; } });
    ok('copie du lundi : aperçu de la fonction (1 logement, 1 locataire, .json.txt)', a && a.logements === 1 && a.locataires === 1 && /\.json\.txt$/.test(a.fichier || ''), JSON.stringify(a));
    ok('aucun e-mail envoyé', envois === 0);
    ok('aucune erreur JS', !errs.length, errs.join(' | '));
  } finally {
    if (ESP) await p.evaluate(async e => { await SB.from('espaces').delete().eq('id', e); }, ESP).catch(() => {});
    srv.close(); await ctx.close();
  }
}

(async () => {
  const b = await chromium.launch();
  try { await partieA(b); if (process.argv[2] !== 'local') await partieB(b); }
  finally { await b.close(); }
  console.log(KO ? `\n✗ test150 : ${KO} KO` : '\n✓ test150 OK'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
