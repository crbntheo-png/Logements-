// Factures "à trier" reliées toutes seules au bon paiement (mode local, banque et Drive simulés) :
// facture sûre reliée seule (saveAuto) + Annuler ; facture ambiguë "à confirmer" (Oui / Non / Choisir le paiement) ;
// facture annuelle SAUR qui couvre la série de prélèvements (avec un 34 € et un remboursement) ; nouveau prélèvement couvert ;
// pack comptable sans doublon de fichier ; pas de lecture par l'IA quand le texte du PDF suffit ; jamais deux fois le même fichier.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const JSZIP = fs.existsSync(__dirname + '/vendor/jszip/jszip.min.js') ? __dirname + '/vendor/jszip/jszip.min.js' : '/opt/node-tools/node_modules/jszip/dist/jszip.min.js';
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const OUT = __dirname + '/shots122'; fs.mkdirSync(OUT, { recursive: true });
const PLOMBIER = `PLOMBERIE DUPONT
12 rue du Port 50230 Agon
Facture n° F-2026-118
Date de facture : 15/11/2026
Client : SCI TEST LOCATIF
Remplacement du groupe de sécurité du chauffe-eau, main d'oeuvre et fournitures
Total HT 150,00 €
TVA 20 % 30,00 €
Total TTC 180,00 €
Réglé par virement`;
const LEROY = `LEROY MERLIN AVRANCHES
Ticket de caisse / facture
Facture du 02/11/2026
Client : SCI TEST LOCATIF
Peinture blanche mate 10 L, rouleaux, bâche de protection
Total TTC 49,90 €
Payé par carte bancaire`;
const SAUR = `SAUR
Service de l'eau - Agon-Coutainville
Facture de régularisation annuelle
Date de facture : 20/11/2026
Titulaire : SCI TEST LOCATIF  N° client 50123456
Période de consommation du 01/12/2025 au 30/11/2026
Consommation 62 m3
Montant total TTC 287,60 €
Acomptes déjà prélevés 334,00 €
Montant à vous rembourser 46,40 €
Votre nouvel échéancier : 12 prélèvements de 25,00 € à partir du 05/12/2026`;
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.route(/accounts\.google\.com\/gsi|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await p.route('**/jszip/3.10.1/jszip.min.js', r => r.fulfill({ path: JSZIP, contentType: 'application/javascript' }));
  await p.clock.install({ time: new Date(2026, 11, 11, 10) }); await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(([PLOMBIER, LEROY, SAUR]) => {
    window.__T = { PLOMBIER, LEROY, SAUR };
    MCP = null; // l'appli en ligne (pas la version dans Claude)
    S = demo(); S.sci.forme = 'sci'; S.sci.nom = 'SCI TEST LOCATIF'; S.depenses = S.depenses.filter(d => !String(d.date).startsWith('2026-1')); S.fichiers = S.fichiers || [];
    const ops = [];
    const op = (tx_id, date, montant, libelle) => ops.push({ tx_id, date, montant, libelle, source: 'enablebanking' });
    // SAUR : 25 € chaque mois (déc. 2025 → nov. 2026), un complément de 34 €, un remboursement de 46,40 €, puis le nouvel échéancier
    for (let i = 0; i < 12; i++) { const d = new Date(2025, 11 + i, 5), ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-05'; op('s' + i, ds, -25, i % 2 ? 'PRLV SEPA SAUR50 · FACTURE SAUR50' : `PRLV SEPA SAUR50 · SAPR1000000000126${1495500 + i} · FACTURE SAUR50`); }
    op('s34', '2026-08-05', -34, 'PRLV SEPA SAUR50 · FACTURE SAUR50');
    op('srb', '2026-12-04', 46.40, 'VIR SAUR · SAVI791199004751000126170387900 · REMBOURSEMENT SAUR50');
    op('snew', '2026-12-05', -25, 'PRLV SEPA SAUR50 · SAPR10000000001262000001 · FACTURE SAUR50');
    op('pl1', '2026-11-20', -180, 'VIR INST PLOMBERIE DUPONT · 88120045');
    op('lm1', '2026-11-02', -49.90, 'CB LEROY MERLIN AVRANCHES 02/11');
    op('lm2', '2026-11-25', -49.90, 'CB LEROY MERLIN AVRANCHES 25/11');
    BANQUE = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [], opsTous: ops.slice(), ops };
    // Drive : un dossier "Factures à trier" partagé avec l'appli
    DOCS = { etat: 'pret', dossiers: {}, fichiers: [
      { id: 'gPLOMB0000000000000000000001', titre: 'Scan0001.pdf', type: 'application/pdf', chemin: ['GTP', 'Factures à trier'], modif: '2026-12-01T10:00:00Z', lien: 'https://drive.google.com/file/d/gPLOMB/view', partage: true },
      { id: 'gLEROY0000000000000000000002', titre: 'Scan0002.pdf', type: 'application/pdf', chemin: ['GTP', 'Factures à trier'], modif: '2026-12-02T10:00:00Z', lien: 'https://drive.google.com/file/d/gLEROY/view', partage: true },
      { id: 'gSAUR00000000000000000000003', titre: 'Scan0003.pdf', type: 'application/pdf', chemin: ['GTP', 'Factures à trier'], modif: '2026-12-03T10:00:00Z', lien: 'https://drive.google.com/file/d/gSAUR/view', partage: true },
      { id: 'gBAIL00000000000000000000004', titre: 'Bail Dupont.pdf', type: 'application/pdf', chemin: ['GTP', 'Baux'], modif: '2026-12-03T10:00:00Z', lien: 'https://drive.google.com/file/d/gBAIL/view', partage: true }] };
    const textes = { gPLOMB0000000000000000000001: PLOMBIER, gLEROY0000000000000000000002: LEROY, gSAUR00000000000000000000003: SAUR };
    window.__lus = []; window.__ia = 0; window.__saves = [];
    blobDrive = async x => { window.__lus.push(x.id); return new Blob([textes[x.id] || 'rien'], { type: 'application/pdf' }); };
    texteSeulPdf = async bl => bl.text();
    fnIA = async () => { window.__ia++; return { doc: { type: 'facture', montant_total: 10, date_document: '2026-11-01', fournisseur: 'X', objet: '', resume: '' } }; };
    const s0 = save; save = function () { window.__saves.push(AUTO); return s0.apply(this, arguments); };
    save();
  }, [PLOMBIER, LEROY, SAUR]);

  // ---------- 1. Lecture du dossier "Factures à trier" : texte du PDF, sans IA ----------
  await p.evaluate(() => { window.__saves = []; });
  let n = await p.evaluate(() => relierFacturesAuto('test'));
  let r = await p.evaluate(() => {
    const dPl = S.depenses.find(d => d.banqueTx === 'pl1'), f = dPl && S.fichiers.find(x => x.id === dPl.factureId), fs = S.fichiers.find(x => x.serie);
    return { n: 0, lus: window.__lus.slice().sort(), ia: window.__ia, saves: window.__saves.slice(), dPl: dPl && { cat: dPl.categorie, fact: dPl.factureId }, f: f && { url: f.url, cat: f.cat, nom: f.nom },
      serie: fs && fs.serie, lues: Object.fromEntries(Object.entries(S.sci.factLues || {}).map(([k, v]) => [k.slice(0, 8), v.r])), toast: document.getElementById('toast') && document.getElementById('toast').innerText };
  });
  ok(`les 3 PDF du dossier "Factures à trier" sont lus (pas le bail rangé ailleurs) (${r.lus.join(',')})`, r.lus.length === 3 && !r.lus.some(x => /BAIL/.test(x)));
  ok(`aucune lecture par l'IA : le texte du PDF suffit (${r.ia})`, r.ia === 0);
  ok(`facture sûre (plombier 180 €, même montant, même fournisseur, 5 jours après) reliée seule au paiement (${JSON.stringify(r.dPl)})`, n >= 1 && r.dPl && r.dPl.fact && /Travaux/.test(r.dPl.cat));
  ok(`la facture est rangée dans l'appli (lien Drive, catégorie facture) (${JSON.stringify(r.f)})`, r.f && /gPLOMB/.test(r.f.url) && r.f.cat === 'Factures et travaux');
  ok(`enregistré par l'appli toute seule : saveAuto, jamais save() (${r.saves.join(',')})`, r.saves.length > 0 && r.saves.every(x => x === true));
  ok(`état gardé : plombier "auto", SAUR "auto", Leroy Merlin "à confirmer" (${JSON.stringify(r.lues)})`, r.lues['g:gPLOMB'] === 'auto' && r.lues['g:gSAUR0'] === 'auto' && r.lues['g:gLEROY'] === 'prop');
  ok(`message "2 factures reliées toutes seules" avec Annuler (${r.toast})`, /2 factures reliées toutes seules/.test(r.toast || '') && /Annuler/.test(r.toast || ''));

  // ---------- 2. Facture annuelle SAUR : couvre la série (12 × 25 €, le 34 €, le remboursement) et le nouveau prélèvement ----------
  r = await p.evaluate(() => {
    const s = S.fichiers.find(x => x.serie), M = y => listeFactures(y).manque.map(x => x.libelle + ' ' + x.date);
    return { serie: s.serie, nom: s.nom, m25: M(2025), m26: M(2026), cov: ['2026-03-05', '2026-08-05', '2026-12-05', '2027-04-05', '2028-01-05'].map(d => !!factureSerie('PRLV SEPA SAUR50 · FACTURE SAUR50', d)),
      edf: !!factureSerie('PRLV SEPA EDF CLIENTS PARTICULI', '2026-06-05') };
  });
  ok(`série SAUR reconnue : 14 prélèvements (12 × 25 €, 34 €, nouveau 25 €), somme cohérente avec le total 287,60 € (${JSON.stringify(r.serie)})`, r.serie.cle === 'SAUR' && r.serie.n === 14 && r.serie.total === 287.6 && r.serie.ecart <= 30 && r.serie.type === 'annuelle');
  ok(`le remboursement de 46,40 € est compté dans la somme (300 + 34 + 25 − 46,40 = 312,60) (${r.serie.somme})`, r.serie.somme === 312.6);
  ok(`plus aucun prélèvement SAUR "facture à retrouver", ni en 2025 ni en 2026 (${r.m25.concat(r.m26).filter(x => /SAUR/.test(x)).length})`, !r.m25.concat(r.m26).some(x => /SAUR/.test(x)));
  ok(`couverts : mars, août, le nouveau de décembre et ceux de l'échéancier (avril 2027) ; pas janvier 2028 ; pas EDF (${r.cov.join(',')} · ${r.edf})`, r.cov.join(',') === 'true,true,true,true,false' && !r.edf);

  // ---------- 3. Annuler le lot automatique ----------
  await p.locator('#toast button', { hasText: 'Annuler' }).click(); await p.waitForTimeout(200);
  r = await p.evaluate(() => ({ dPl: !!S.depenses.find(d => d.banqueTx === 'pl1'), fich: S.fichiers.filter(f => /gPLOMB|gSAUR/.test(f.url || '')).length, serie: S.fichiers.some(f => f.serie),
    conf: facturesAConfirmer().map(v => v.cle.slice(0, 8) + ':' + v.r).sort(), saur: listeFactures(2026).manque.filter(x => /SAUR/.test(x.libelle)).length, lots: (S.sci.factLots || []).length }));
  ok(`Annuler : la dépense créée et les 2 fichiers retirés, plus de série (${JSON.stringify(r)})`, !r.dPl && r.fich === 0 && !r.serie && r.lots === 0);
  ok(`les prélèvements SAUR redeviennent "à retrouver" (${r.saur})`, r.saur === 13);
  ok(`les 3 factures passent "à confirmer" (plus jamais reliées seules) (${r.conf.join(' ')})`, r.conf.join(' ') === 'g:gLEROY:prop g:gPLOMB:prop g:gSAUR0:propSerie');

  // ---------- 4. "À confirmer" : un geste par facture ----------
  await p.evaluate(() => { view.comptaOnglet = 'depenses'; location.hash = 'compta'; render(); }); await p.waitForTimeout(300);
  const carte = p.locator('#fact-conf');
  ok('la carte "3 factures à confirmer" est en haut des Dépenses', await carte.isVisible() && /3 factures à confirmer/.test(await carte.innerText()));
  ok('boutons clairs : "Oui, c\'est celle-là", "Non", "Voir", et un "Pourquoi ?" replié', await carte.locator('button', { hasText: "Oui, c'est celle-là" }).count() === 3 && await carte.locator('button', { hasText: /^Non$/ }).count() === 3 && await carte.locator('details summary', { hasText: 'Pourquoi ?' }).count() === 1);
  ok('la ligne SAUR dit ce qu\'elle couvre ("couvre 14 prélèvements SAUR")', /couvre 14 prélèvements SAUR/.test(await carte.innerText()));
  ok('pas de débordement à 390 px', !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
  await carte.screenshot({ path: OUT + '/a-confirmer.png' });
  // Leroy Merlin : 2 paiements de 49,90 € possibles, le plus proche de la date proposé en premier
  const liLM = carte.locator('li', { hasText: 'Leroy' });
  ok(`Leroy Merlin : "2 possibles", le paiement du 02/11 proposé d'abord (${await liLM.innerText()})`, /2 possibles/.test(await liLM.innerText()) && /02\/11\/2026/.test(await liLM.innerText()));
  await liLM.locator('button', { hasText: "Oui, c'est celle-là" }).click(); await p.waitForTimeout(200);
  r = await p.evaluate(() => { const d = S.depenses.find(x => x.banqueTx === 'lm1'); return { fact: d && d.factureId, autre: !!S.depenses.find(x => x.banqueTx === 'lm2'), saves: window.__saves.slice(-1), toast: document.getElementById('toast').innerText }; });
  ok(`"Oui, c'est celle-là" : reliée au paiement du 02/11, pas à celui du 25/11 (${JSON.stringify(r)})`, r.fact && !r.autre && /Facture reliée/.test(r.toast));
  ok('geste de l\'utilisateur : save() (pas saveAuto) et Annuler proposé', r.saves[0] === false && /Annuler/.test(r.toast));
  // Plombier : "Non" → plus de candidat → "Choisir le paiement"
  await carte.locator('li', { hasText: 'Plomberie' }).locator('button', { hasText: /^Non$/ }).click(); await p.waitForTimeout(200);
  ok('"Non" : message avec "Choisir le paiement" (jamais d\'impasse)', await p.locator('#toast button', { hasText: 'Choisir le paiement' }).isVisible());
  await p.locator('#toast button', { hasText: 'Choisir le paiement' }).click(); await p.waitForTimeout(200);
  const btn = p.locator('.modal li', { hasText: '180,00' }).locator('button', { hasText: "C'est celui-là" });
  ok('la liste des paiements sans facture s\'ouvre, le 180 € en premier', await btn.isVisible() && /180,00/.test(await p.locator('.modal li').first().innerText()));
  await btn.click(); await p.waitForTimeout(200);
  r = await p.evaluate(() => { const d = S.depenses.find(x => x.banqueTx === 'pl1'); return d && d.factureId; });
  ok('"C\'est celui-là" : la facture du plombier est reliée', !!r);
  // SAUR : "Oui" → la série est couverte
  await carte.locator('li', { hasText: 'SAUR' }).locator('button', { hasText: "Oui, c'est celle-là" }).click(); await p.waitForTimeout(200);
  r = await p.evaluate(() => ({ saur: listeFactures(2026).manque.filter(x => /SAUR/.test(x.libelle)).length, carte: !!document.getElementById('fact-conf'), toast: document.getElementById('toast').innerText }));
  ok(`SAUR confirmée : plus aucun prélèvement SAUR à retrouver, la carte disparaît (${JSON.stringify(r)})`, r.saur === 0 && !r.carte && /SAUR/.test(r.toast));

  // ---------- 5. Jamais deux fois le même fichier ----------
  await p.evaluate(() => { window.__lus = []; }); await p.evaluate(() => relierFacturesAuto('test2'));
  ok('relancé : aucun fichier relu', await p.evaluate(() => window.__lus.length === 0));

  // ---------- 6. Fiche d'une dépense couverte + pack comptable sans doublon de fichier ----------
  r = await p.evaluate(async () => {
    const ops = BANQUE.ops.filter(o => ['s9', 's10', 's34'].includes(o.tx_id)); // sept., oct. (2026) et le complément d'août : rangés en dépenses
    ops.forEach(o => S.depenses.push({ id: 'bq' + o.tx_id, date: o.date, montant: -o.montant, categorie: 'Eau / électricité / gaz', bienId: '', libelle: o.libelle.slice(0, 80), recuperable: false, banqueTx: o.tx_id }));
    save(); editDepense('bqs34'); const bloc = document.querySelector('.fact-bloc').innerText; closeOverlay();
    blobFichier = async f => ({ bl: new Blob(['PDF ' + f.id], { type: 'application/pdf' }), type: 'application/pdf' });
    let zip = null; download = (nom, bl) => { zip = bl; };
    await packComptable(2026);
    const z = await JSZip.loadAsync(zip), noms = Object.keys(z.files).filter(n => n.startsWith('Factures/')), csv = await z.file('Dépenses et factures 2026.csv').async('string');
    return { bloc, noms, saur: csv.split('\r\n').filter(l => /Saur/i.test(l)) };
  });
  ok(`fiche de la dépense de 34 € : "Facture annuelle du 20/11" et "Pas pour ce paiement" (${r.bloc.replace(/\n/g, ' ')})`, /Facture annuelle du 20\/11/.test(r.bloc) && /Pas pour ce paiement/.test(r.bloc));
  ok(`pack : la facture SAUR une seule fois, à côté de celles du plombier et de Leroy Merlin (${r.noms.join(' | ')})`, r.noms.filter(n => /SAUR/.test(n)).length === 1 && r.noms.some(n => /Plomberie/i.test(n)) && r.noms.some(n => /Leroy/i.test(n)) && new Set(r.noms).size === r.noms.length);
  ok(`pack : les 3 dépenses SAUR renvoient vers elle avec "Facture annuelle du 20/11" (${r.saur.length})`, r.saur.length === 3 && r.saur.every(l => /Facture annuelle du 20\/11 : Factures\/.*SAUR/.test(l)));
  // "Pas pour ce paiement" : la dépense redevient à retrouver (Annuler possible)
  r = await p.evaluate(() => { pasCetteSerie('bqs34'); const d = S.depenses.find(x => x.id === 'bqs34'); return { manque: factureManque(d), toast: document.getElementById('toast').innerText }; });
  ok('"Pas pour ce paiement" : ce prélèvement redemande sa facture, Annuler proposé', r.manque && /Annuler/.test(r.toast));

  // ---------- 7. Un scan illisible : IA seulement s'il reste des crédits, une fois ----------
  r = await p.evaluate(async () => {
    texteSeulPdf = async () => ''; window.__ia = 0;
    const a = await lireUneFacture(new Blob(['x']), 'application/pdf', 'scan.pdf', true); // hors ligne : pas d'IA
    SB = {}; SB_USER = { id: 'u1' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }] }; IA.credits = { docs_restants: 0 }; const b = await lireUneFacture(new Blob(['x']), 'application/pdf', 'scan.pdf', true); // plus de crédit
    IA.credits = { docs_restants: 3 }; corpsLectureIA = async () => ({}); const c = await lireUneFacture(new Blob(['x']), 'application/pdf', 'scan.pdf', true);
    const d = await lireUneFacture(new Blob(['x']), 'application/pdf', 'scan.pdf', false); // papier déjà rangé : jamais l'IA
    SB = null; SB_USER = null; MEMBRES = null; return { a: !!a.scan, b: !!b.attente, c: c.ia && c.an && c.an.montant, d: !!d.scan, ia: window.__ia };
  });
  ok(`scan : pas d'IA hors ligne ni sans crédit, l'IA une seule fois quand il en reste, jamais pour un papier déjà rangé (${JSON.stringify(r)})`, r.a && r.b && r.c === 10 && r.d && r.ia === 1);

  // ---------- 8. Historique : Pennylane plus ancien que la banque en direct compté une fois, jamais en double ----------
  r = await p.evaluate(() => {
    const ref = BANQUE.ops, pl = [{ tx_id: 'p-old', date: '2025-06-05', montant: -25, libelle: 'PRLV SEPA SAUR50 SAPR1 FACTURE SAUR50', source: 'pennylane' }, { tx_id: 'p-dbl', date: '2026-11-05', montant: -25, libelle: 'PRLV SEPA SAUR50 FACTURE SAUR50', source: 'pennylane' }];
    BANQUE = { ...BANQUE, opsTous: ref.concat(pl) }; const ids = opsHistorique().map(o => o.tx_id); BANQUE = { ...BANQUE, opsTous: ref.slice() };
    return { old: ids.includes('p-old'), dbl: ids.includes('p-dbl'), n: ids.length - ref.length };
  });
  ok(`série : l'historique Pennylane d'avant la banque en direct est compté, pas ses doublons récents (${JSON.stringify(r)})`, r.old && !r.dbl && r.n === 1);

  ok('aucune erreur JS ' + errs.join(' | '), !errs.length);
  await b.close(); console.log(KO ? `\n${KO} KO` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
