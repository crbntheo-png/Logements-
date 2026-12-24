// Synchro sans perte : plusieurs appareils / associés écrivent dans le même espace (vraie base, test-a et test-b @gestion-test.fr).
// Espace de test créé puis supprimé (tests/menage.js). Lance d'abord : python3 build.py
// Cas : réglages (meta) modifiés sur deux appareils, même paiement / même bien modifiés des deux côtés, deux paiements du même bail,
// appareil hors ligne longtemps (même champ : le plus récent gagne, l'autre version est gardée), copie affichée avant le serveur,
// écho temps réel pendant qu'un formulaire est ouvert, deux onglets du même navigateur, suppression d'une fiche modifiée ailleurs.
const { chromium } = require('playwright');
const menage = require('./menage');
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
// le test tourne sur dist/ : on le refait s'il est plus vieux que index.html (sinon on teste l'ancienne appli : 7 OK / 16 KO, "lireConflits is not defined")
try { if (!fs.existsSync(path.join(DIST, 'index.html')) || fs.statSync(path.join(DIST, 'index.html')).mtimeMs < fs.statSync(path.join(__dirname, '..', 'index.html')).mtimeMs) { console.log('dist/ plus vieux que index.html : python3 build.py'); require('child_process').execFileSync('python3', ['build.py'], { cwd: path.join(__dirname, '..'), stdio: 'ignore' }); } } catch (e) { console.log('build.py impossible :', e.message); }
const types = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const PORT = 8154;
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
const MDP = 'TestMotDePasse-2026!', URL0 = `http://localhost:${PORT}/`;
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const attendre = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}); const errs = [];
  const contexte = async () => b.newContext({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const page = async ctx => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/accounts\.google\.com\/gsi/, r => r.abort()); return p; };
  const cA = await contexte(), cB = await contexte();
  const A = await page(cA), B = await page(cB);
  const connecter = async (p, email) => { await p.goto(URL0); await p.waitForTimeout(1200); await p.evaluate(async ([e, m]) => { const r = await SB.auth.signInWithPassword({ email: e, password: m }); if (r.error) throw new Error(r.error.message); await apresConnexion(r.data.user); }, [email, MDP]); await p.waitForTimeout(1200); };
  try {
    await connecter(A, 'test-a@gestion-test.fr');
    await A.evaluate(() => { MODE = 'nouvel-espace'; render(); }); await A.fill('#esp_nom', 'Test synchro'); await A.click('#esp_btn'); await A.waitForTimeout(2000);
    const ESP = menage(await A.evaluate(() => ESPACE));
    await A.evaluate(async () => {
      S.biens.push({ id: 'b1', nom: 'T2', type: 'Appartement', adresse: '1 rue', cp: '35000', ville: 'Rennes', meuble: 'vide', surface: '40', notes: '' });
      S.baux.push({ id: 'l1', bienId: 'b1', nom: 'Jean Test', typeBail: 'vide', dateEntree: '2026-01-01', suiviDepuis: '2026-11', loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [] });
      S.paiements.push({ id: 'p1', bailId: 'l1', mois: '2026-11', montant: 520, date: '2026-11-05', mode: 'virement' }, { id: 'p3', bailId: 'l1', mois: '2026-10', montant: 520, date: '2026-10-05', mode: 'virement' });
      S.sci.delaiConvoc = 15; S.sci.gerant = 'Alice'; save(); await ECRITURE; await new Promise(r => setTimeout(r, 800));
      await SB.from('invitations').insert({ espace_id: ESPACE, email: 'test-b@gestion-test.fr' });
    });
    await connecter(B, 'test-b@gestion-test.fr');
    await B.evaluate(id => ouvrirEspace(id), ESP); await B.waitForTimeout(2500);
    t(await B.evaluate(() => S.baux.length === 1 && S.sci.gerant === 'Alice'), 'B (associé) voit l\'espace de A');
    const serveur = async () => A.evaluate(async () => Object.fromEntries(((await SB.from('docs').select('coll, doc_id, data').eq('espace_id', ESPACE)).data || []).map(x => [x.coll + '/' + x.doc_id, x.data])));
    const ecrit = async (p, f, arg) => p.evaluate(async ([f, arg]) => { new Function('arg', f)(arg); save(); await new Promise(r => setTimeout(r, 50)); }, [String(f).replace(/^[^{]*{/, '').replace(/}\s*$/, ''), arg]);
    const vider = async p => p.evaluate(async () => { viderFile(); await new Promise(r => setTimeout(r, 100)); await ECRITURE; await new Promise(r => setTimeout(r, 300)); await ECRITURE; });
    const horsLigne = async (ctx, p, v) => { await ctx.setOffline(v); await p.waitForTimeout(200); };

    // 1. Réglages (meta) modifiés en même temps sur deux appareils : un change le délai de convocation, l'autre la contribution sur les loyers
    await horsLigne(cA, A, true); await horsLigne(cB, B, true);
    await ecrit(A, () => { S.sci.delaiConvoc = 21; });
    await ecrit(B, () => { S.sci.crl = { 2026: { faite: true } }; });
    await horsLigne(cA, A, false); await vider(A); await horsLigne(cB, B, false); await vider(B); await A.waitForTimeout(1500);
    let s = await serveur();
    t(s['meta/main'].sci.delaiConvoc === 21 && s['meta/main'].sci.crl && s['meta/main'].sci.crl[2026], '1. réglages : les deux changements sont gardés sur le serveur (' + JSON.stringify({ delai: s['meta/main'].sci.delaiConvoc, crl: s['meta/main'].sci.crl }) + ')');
    t(await B.evaluate(() => S.sci.delaiConvoc === 21 && !!(S.sci.crl && S.sci.crl[2026])), '1. réglages : B voit les deux changements');
    let vuA = false; for (let i = 0; i < 12 && !vuA; i++) { await A.waitForTimeout(500); vuA = await A.evaluate(() => S.sci.delaiConvoc === 21 && !!(S.sci.crl && S.sci.crl[2026])); }
    t(vuA, '1. réglages : A voit aussi les deux changements (temps réel)');

    // 2. Même paiement modifié des deux côtés, champs différents (montant sur A, mode sur B)
    await horsLigne(cA, A, true); await horsLigne(cB, B, true);
    await ecrit(A, () => { S.paiements.find(x => x.id === 'p1').montant = 530; });
    await ecrit(B, () => { S.paiements.find(x => x.id === 'p1').mode = 'chèque'; });
    // 3. Deux nouveaux paiements du même bail, un sur chaque appareil
    await ecrit(A, () => { S.paiements.push({ id: 'pa', bailId: 'l1', mois: '2026-12', montant: 260, date: '2026-12-03', mode: 'virement' }); });
    await ecrit(B, () => { S.paiements.push({ id: 'pb', bailId: 'l1', mois: '2026-12', montant: 260, date: '2026-12-04', mode: 'espèces' }); });
    await horsLigne(cA, A, false); await vider(A); await horsLigne(cB, B, false); await vider(B); await A.waitForTimeout(1500);
    s = await serveur();
    t(s['paiements/p1'].montant === 530 && s['paiements/p1'].mode === 'chèque', '2. même paiement : montant (A) et mode (B) gardés tous les deux (' + JSON.stringify(s['paiements/p1']) + ')');
    t(!!s['paiements/pa'] && !!s['paiements/pb'], '3. deux paiements du même bail ajoutés sur deux appareils : les deux sont là');

    // 4. Même fiche de bien : A change le nom en ligne, B (hors ligne, vieille copie) change la surface
    await horsLigne(cB, B, true);
    await ecrit(A, () => { S.biens.find(x => x.id === 'b1').nom = 'T2 Gare'; }); await A.evaluate(() => ECRITURE);
    await ecrit(B, () => { S.biens.find(x => x.id === 'b1').surface = '42'; });
    // 5. Hors ligne longtemps, même champ : B change le loyer hors ligne, PUIS A le change en ligne : A (plus récent) gagne
    await ecrit(B, () => { S.baux.find(x => x.id === 'l1').loyerHC = '600'; });
    await A.waitForTimeout(1200);
    await ecrit(A, () => { S.baux.find(x => x.id === 'l1').loyerHC = '550'; }); await A.evaluate(() => ECRITURE);
    //    et l'inverse (une autre fiche) : A change la date du paiement en ligne, PUIS B (toujours hors ligne, sans le savoir) la change : B (plus récent) gagne
    await ecrit(A, () => { S.paiements.find(x => x.id === 'p1').date = '2026-11-06'; }); await A.evaluate(() => ECRITURE);
    await A.waitForTimeout(1200);
    await ecrit(B, () => { S.paiements.find(x => x.id === 'p1').date = '2026-11-07'; });
    await horsLigne(cB, B, false); await vider(B); await B.waitForTimeout(1500);
    s = await serveur();
    t(s['biens/b1'].nom === 'T2 Gare' && s['biens/b1'].surface === '42', '4. même bien : nom (A) et surface (B, revenu en ligne) gardés (' + s['biens/b1'].nom + ', ' + s['biens/b1'].surface + ')');
    t(s['baux/l1'].loyerHC === '550', '5. hors ligne : la vieille valeur de B (600) n\'écrase pas celle de A faite après (550) : ' + s['baux/l1'].loyerHC);
    t(s['paiements/p1'].date === '2026-11-07', '5. hors ligne : la valeur de B faite après celle de A gagne (07/11) : ' + s['paiements/p1'].date);
    const r5 = await B.evaluate(() => ({ loyer: S.baux[0].loyerHC, conflits: typeof lireConflits === 'function' ? lireConflits() : [], toast: (document.getElementById('toast') || {}).innerText || '' }));
    t(r5.loyer === '550', '5. B affiche la valeur gardée (550)');
    t(r5.conflits.some(c => c.k === 'baux/l1' && /loyerHC/.test(c.chemin) && c.mien === '600'), '5. la valeur de B qui n\'a pas été gardée est notée (Voir) : ' + JSON.stringify(r5.conflits.map(c => [c.chemin, c.mien, c.autre])));
    t(/autre appareil/.test(r5.toast), '5. message "modifié sur un autre appareil" : ' + r5.toast.slice(0, 120));
    if (r5.conflits.length) {
      await B.evaluate(() => voirConflits()); await B.waitForTimeout(300);
      const txt = await B.locator('#overlay').innerText(); t(/600/.test(txt) && /Remettre/.test(txt), '5. "Voir" liste la valeur perdue avec "Remettre la mienne"');
      await B.screenshot({ path: __dirname + '/shots154/conflits.png' }).catch(() => {});
      await B.evaluate(() => closeOverlay());
    }

    // 6. Copie affichée avant le serveur : B rouvre l'appli (copie de la dernière visite) pendant que le serveur tarde ; A avait changé un réglage entre-temps
    await B.goto('about:blank');
    await ecrit(A, () => { S.sci.gerant = 'Paul'; }); await A.evaluate(() => ECRITURE);
    let lacher; const retenu = new Promise(r => { lacher = r; });
    const RX6 = /rest\/v1\/docs\?select=coll%2Cdoc_id%2Cdata&espace_id/; await B.route(RX6, async r => { await retenu; r.continue(); });
    await B.goto(URL0); await B.waitForTimeout(1500);
    const vieux = await B.evaluate(() => ({ apercu: APERCU, gerant: S.sci.gerant }));
    t(vieux.apercu && vieux.gerant === 'Alice', '6. B affiche d\'abord sa copie (vieille : gérant Alice)');
    await ecrit(B, () => { S.sci.telephone = '0600000000'; }); await B.evaluate(() => ECRITURE);
    lacher(); await B.waitForTimeout(2500); await B.unroute(RX6);
    s = await serveur();
    t(s['meta/main'].sci.gerant === 'Paul' && s['meta/main'].sci.telephone === '0600000000', '6. la vieille copie ne remet pas "Alice" : gérant ' + s['meta/main'].sci.gerant + ', téléphone ' + s['meta/main'].sci.telephone);
    t(await B.evaluate(() => S.sci.gerant === 'Paul' && S.sci.telephone === '0600000000'), '6. B affiche Paul + son téléphone');

    // 7. Formulaire ouvert sur B pendant que A modifie la même fiche (écho temps réel) : rien ne s'efface
    await B.waitForTimeout(1500);
    await B.evaluate(() => editBien('b1')); await B.waitForTimeout(400);
    await ecrit(A, () => { S.biens.find(x => x.id === 'b1').notes = 'Code porte 1234'; }); await A.evaluate(() => ECRITURE);
    await B.waitForTimeout(2500);
    await B.fill('#mform [name=surface]', '45'); await B.locator('#mform button.primary').last().click(); await B.waitForTimeout(400);
    await B.evaluate(() => ECRITURE); await B.waitForTimeout(1500);
    s = await serveur();
    t(s['biens/b1'].surface === '45' && s['biens/b1'].notes === 'Code porte 1234', '7. formulaire ouvert : la surface de B et la note de A sont gardées (' + s['biens/b1'].surface + ', "' + s['biens/b1'].notes + '")');
    t(await B.evaluate(() => { const x = S.biens.find(x => x.id === 'b1'); return x.surface === '45' && x.notes === 'Code porte 1234'; }), '7. B affiche les deux');

    // 8. Deux onglets du même navigateur (même téléphone) : A1 change le bien, A2 le voit puis change autre chose
    const A2 = await page(cA); await A2.goto(URL0); await A2.waitForTimeout(3500);
    await ecrit(A, () => { S.biens.find(x => x.id === 'b1').ville = 'Saint-Malo'; }); await A.evaluate(() => ECRITURE);
    let vu2 = false; for (let i = 0; i < 12 && !vu2; i++) { await A2.waitForTimeout(500); vu2 = await A2.evaluate(() => (S.biens.find(x => x.id === 'b1') || {}).ville === 'Saint-Malo'); }
    t(vu2, '8. deux onglets : le 2e onglet voit le changement du 1er');
    await ecrit(A2, () => { S.biens.find(x => x.id === 'b1').pieces = '3'; }); await A2.evaluate(() => ECRITURE); await A2.waitForTimeout(800);
    s = await serveur();
    t(s['biens/b1'].ville === 'Saint-Malo' && s['biens/b1'].pieces === '3', '8. deux onglets : ville (onglet 1) et pièces (onglet 2) gardées (' + s['biens/b1'].ville + ', ' + s['biens/b1'].pieces + ')');
    await A2.close();

    // 9. Suppression d'un paiement modifié entre-temps sur un autre appareil : pas supprimé tout seul, on demande
    await horsLigne(cA, A, true);
    await ecrit(A, () => { S.paiements = S.paiements.filter(x => x.id !== 'p3'); });
    await ecrit(B, () => { S.paiements.find(x => x.id === 'p3').montant = 500; }); await B.evaluate(() => ECRITURE);
    await horsLigne(cA, A, false); await vider(A); await A.waitForTimeout(1000);
    s = await serveur();
    t(!!s['paiements/p3'] && s['paiements/p3'].montant === 500, '9. paiement modifié par B pendant que A le supprimait hors ligne : gardé (avec la modif de B)');
    const r9 = await A.evaluate(() => ({ la: S.paiements.some(x => x.id === 'p3'), c: typeof lireConflits === 'function' ? lireConflits().filter(c => c.suppr) : [] }));
    t(r9.la && r9.c.length === 1, '9. A revoit le paiement et peut "Supprimer quand même"');

    // 10. Sans conflit, rien à signaler : un changement simple ne crée pas d'alerte
    const avant = await A.evaluate(() => lireConflits().length);
    await ecrit(A, () => { S.baux.find(x => x.id === 'l1').jourPaiement = '6'; }); await A.evaluate(() => ECRITURE); await A.waitForTimeout(500);
    t(await A.evaluate(n => lireConflits().length === n, avant), '10. changement sans conflit : aucune alerte ajoutée');
    s = await serveur(); t(s['baux/l1'].jourPaiement === '6' && s['baux/l1'].loyerHC === '550', '10. et il part normalement');

    // 11. Réponse du serveur sans la ligne pour un logement (réponse anormale, faux serveur de test157) : le logement ne disparaît pas de l'écran,
    //     la modif reste en attente et repart ensuite (aucune suppression déduite d'une réponse incomplète)
    const RX11 = /rest\/v1\/docs\?.*select=coll/; await A.route(RX11, r => r.request().method() === 'POST' ? r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }) : r.continue());
    const r11 = await A.evaluate(async () => { S.biens.find(x => x.id === 'b1').prixAchat = 150000; save(); await ECRITURE; await new Promise(r => setTimeout(r, 300));
      return { la: S.biens.some(x => x.id === 'b1' && x.prixAchat === 150000), attente: !!lireFile()['biens/b1'], refus: lireRefus().filter(x => x.k === 'biens/b1').length }; });
    await A.unroute(RX11);
    t(r11.la && r11.attente && !r11.refus, '11. réponse sans la ligne : le logement reste à l\'écran, modif en attente (' + JSON.stringify(r11) + ')');
    await vider(A); s = await serveur();
    t(s['biens/b1'] && s['biens/b1'].prixAchat === 150000 && await A.evaluate(() => !lireFile()['biens/b1']), '11. elle repart ensuite et arrive au serveur');
  } catch (e) { ko++; console.log('FATAL', e.message); }
  const vraies = errs.filter(e => !/Failed to fetch|NetworkError|net::ERR_INTERNET_DISCONNECTED|WebSocket|Load failed/i.test(e));
  t(!vraies.length, 'aucune erreur JS ' + JSON.stringify(vraies.slice(0, 3)));
  console.log(`\n${ok} OK, ${ko} KO`);
  await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})();
