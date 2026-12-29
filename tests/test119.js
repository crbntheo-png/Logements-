// Comptes annuels d'une SCI à l'IS (mode local, chiffres refaits à la main) : reprise du bilan du comptable, compte de résultat (loyers dus et payés d'avance), impôt (déficit reporté, 15 %), acomptes et solde, bilan équilibré, liasse 2065 + 2033, tâches, PV d'AG.
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http'), { execSync } = require('child_process');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const DIST = path.join(__dirname, '..', 'dist');
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[  ]/g, ' ');
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  let etat = null;
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    await p.evaluate(e => { if (e) { S = JSON.parse(e); save(); render(); } }, etat); return p;
  }
  // une SCI à l'IS simple : 1 logement, 1 050 € par mois (1 000 + 50 de charges), dépôt 1 000 €
  let p = await page(2027, 3, 20);
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123456789', associes: [{ nom: 'Camille', parts: 60 }, { nom: 'Dominique', parts: 40 }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }]; // construit en 2015 : pas de contribution sur les loyers (test136)
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide' }];
    for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
    const d = (id, date, montant, categorie) => S.depenses.push({ id, date, montant, categorie, bienId: 'b1', libelle: categorie });
    d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
    d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
    S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
    save(); view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); });
  await p.waitForTimeout(300); let t = txt(await p.locator('#app').innerText());
  ok('sans bilan de départ : carte "Comptes 2026" avec "Repartir du bilan du comptable"', /Comptes 2026/.test(t) && /Repartir du bilan du comptable/.test(t));
  // reprise du bilan 2025 (équilibré : 88 000 + 12 000 = 1 000 + 5 000 + 3 000 + 70 000 + 20 000 + 1 000 de dépôt)
  await p.evaluate(() => ouvertureComptes()); await p.waitForTimeout(250);
  for (const [k, v] of Object.entries({ an: 2025, capital: 1000, reserves: 0, report: 5000, resultat: 3000, emprunts: 70000, cca: 20000, dettes: 0, creances: 0, dispo: 12000, deficits: 2000, is: 4000 })) await p.fill(`#mform [name=${k}]`, String(v));
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(400);
  let r = await p.evaluate(() => { const c = compteResultat(2026); return { prod: c.produits, enc: c.enc, cre: c.creances, av: c.avances, L: c.L, dot: c.dot, expl: c.expl, avant: c.avantIS }; });
  ok(`produits 2026 = 12 × 1 050 = 12 600 (encaissé ${r.enc}, + décembre dû ${r.cre}, − janvier payé d'avance ${r.av})`, r.prod === 12600 && r.enc === 12600 && r.cre === 1050 && r.av === 1050);
  ok(`charges : 242 = 800, 244 = 1 200, 294 = 2 000, amortissements 2 250 (2 000 + travaux 250) ; IS, capital et travaux exclus (${JSON.stringify(r.L)}, ${r.dot})`, r.L[242] === 800 && r.L[244] === 1200 && r.L[294] === 2000 && r.dot === 2250);
  ok(`résultat d'exploitation 8 350, avant impôt 6 350 (${r.expl}, ${r.avant})`, r.expl === 8350 && r.avant === 6350);
  r = await p.evaluate(() => impotIS(2026));
  ok(`impôt : 6 350 − 2 000 de déficit = 4 350 × 15 % = 653 ; acomptes 4 × 1 000 ; trop versé 3 347 ; net 5 697 (${JSON.stringify(r)})`, r.rf === 6350 && r.impute === 2000 && r.rfa === 4350 && r.is === 653 && r.acomptes === 4000 && r.solde === -3347 && r.net === 5697 && r.stockFin === 0);
  r = await p.evaluate(() => { S.sci.tauxReduitIS = false; MEMO = null; const v = impotIS(2026).is; S.sci.tauxReduitIS = true; return v; });
  ok(`sans le taux réduit : 25 % → 1 088 (${r})`, r === 1088);
  r = await p.evaluate(() => { const b = bilanIS(2026); return { ecart: b.ecart, a: b.actif, p: b.passif }; });
  ok(`bilan sans le solde de la banque : écart inconnu (${r.ecart})`, r.ecart === null);
  await p.evaluate(() => { S.sci.dispoFin = { 2026: 5600 }; save(); render(); });
  r = await p.evaluate(() => { const b = bilanIS(2026); return { ecart: b.ecart, a: b.actif, p: b.passif }; });
  ok(`bilan 2026 équilibré à 100 747 : immobilisations 105 000 − 14 250, clients 1 050, créance d'impôt 3 347, banque 5 600 = capitaux 14 697 + emprunts 64 000 + associés 20 000 + dépôts 1 000 + loyer d'avance 1 050 (écart ${r.ecart})`,
    r.ecart === 0 && r.a.brut === 105000 && r.a.amort === 14250 && r.a.clients === 1050 && r.a.autres === 3347 && r.a.total === 100747 && r.p.capitaux === 14697 && r.p.report === 8000 && r.p.emprunts === 64000 && r.p.cca === 20000 && r.p.autresDettes === 1000 && r.p.pca === 1050 && r.p.total === 100747);
  r = await p.evaluate(() => { S.sci.dispoFin = { 2026: 6600 }; MEMO = null; const e = bilanIS(2026).ecart; docBilan(2026); const tx = document.getElementById('overlay').textContent; fermerDoc(); S.sci.dispoFin = { 2026: 5600 }; save(); return [e, tx]; });
  ok('1 000 € de trop à la banque : écart de 1 000 € et explication (apport, prêt, recette pas classés ?)', r[0] === 1000 && /apport d'associé/.test(r[1]));
  await p.evaluate(() => render()); t = txt(await p.locator('#comptesIS').innerText());
  ok('carte : "Bilan équilibré", résultat avant impôt 6 350, impôt 653', /Bilan équilibré/.test(t) && /6 350,00/.test(t) && /653,00/.test(t));
  const L = txt(await p.evaluate(() => { liasseIS(2026); return document.getElementById('overlay').textContent; }));
  const has = (code, montant) => new RegExp(code + '[^€]{1,140}?' + montant).test(L);
  ok('liasse 2033-B : 218 = 12 600, 242 = 800, 244 = 1 200, 254 = 2 250, 294 = 2 000, 306 = 653, 310 = 5 697', has('218', '12 600,00') && has('242', '800,00') && has('244', '1 200,00') && has('254', '2 250,00') && has('294', '2 000,00') && has('306', '653,00') && has('310', '5 697,00'));
  ok('résultat fiscal : 312 = 6 350, 352 = 6 350, 360 = 2 000, 370 = 4 350, 982 = 2 000, 870 = 0', has('312', '6 350,00') && has('352', '6 350,00') && has('360', '2 000,00') && has('370', '4 350,00') && has('982', '2 000,00') && has('870', '0,00'));
  ok('2033-A : 028 = 105 000, 030 = 14 250, 068 = 1 050, 084 = 5 600, 134 = 8 000, 156 = 64 000, 173 comptes courants = 20 000, 180 = 100 747', has('028', '105 000,00') && has('030', '14 250,00') && has('068', '1 050,00') && has('084', '5 600,00') && has('134', '8 000,00') && has('156', '64 000,00') && has('173', '20 000,00') && has('180', '100 747,00'));
  ok('2033-C : constructions 100 000 (cases 430…), travaux 5 000 ajoutés (450…), amortissements constructions 12 000 + 2 000 = 14 000 (520…)', /Constructions\s*cases 430 \/ 432 \/ 434 \/ 436\s*100 000,00 €\s*0,00 €\s*100 000,00/.test(L) && /agencements\s*cases 450 \/ 452 \/ 454 \/ 456\s*0,00 €\s*5 000,00 €\s*5 000,00/.test(L) && /cases 520 \/ 522 \/ 524 \/ 526\s*12 000,00 €\s*2 000,00 €\s*14 000,00/.test(L));
  ok('2065 : impôt 653, trop versé 3 347, où déposer (espace professionnel, saisie en ligne), associés 60 % / 40 %', /Impôt sur les sociétés \(15 %/.test(L) && /Trop versé[^€]*3 347,00/.test(L) && /Espace professionnel/.test(L) && /Camille\s*60 parts · 60 %/.test(L));
  await p.evaluate(() => fermerDoc());
  // procès-verbal d'AG : le résultat après impôt
  ok('PV d\'assemblée générale 2026 : résultat proposé 5 697 (après impôt)', await p.evaluate(() => { pvAG(2026); const v = +document.querySelector('#mform [name=resultat]').value; closeOverlay(); return v === 5697; }));
  // catégories : l'impôt et les dividendes ne sont pas des charges
  ok('banque : "ACOMPTE IS" → Impôt sur les sociétés, "DIVIDENDES" → Dividendes', await p.evaluate(() => { const f = l => (REGLES_BANQUE.find(([re]) => re.test(l)) || [])[1]; return f('PRLV DGFIP ACOMPTE IS 2026') === 'Impôt sur les sociétés' && f('VIR DIVIDENDES 2026 CAMILLE') === 'Dividendes versés aux associés'; }));
  etat = await p.evaluate(() => JSON.stringify(S)); await p.close();
  // 2027 : la liasse 2026 dans "À faire" (avril-mai), pas d'acompte (impôt 2026 < 3 000 €)
  p = await page(2027, 4, 20);
  r = await p.evaluate(() => { const T = taches(); return { liasse: T.find(t => t.key === 'fisc-2072-2027'), acompte: T.some(t => t.key.startsWith('isac-2027')) }; });
  ok('20/04/2027 : tâche de la 2065 avec "📄 Préparer la liasse" (2026), pas d\'acompte 2027', r.liasse && r.liasse.acts[0][1] === 'liasseIS(2026)' && !r.acompte);
  await p.close();
  // 2026 : acomptes sur l'impôt 2025 (4 000 €)
  p = await page(2026, 3, 1);
  r = await p.evaluate(() => taches().find(t => t.key === 'isac-2026-1'));
  ok('01/03/2026 : "Payer l\'acompte n° 1 de l\'impôt de la SCI : 1 000 €" avant le 15 mars', r && /acompte n° 1 de l'impôt de la SCI/i.test(r.t) && /1 000,00/.test(txt(r.t)));
  // IR : rien ne change
  r = await p.evaluate(() => { S.sci.regime = 'IR'; return sectionComptesIS(2026) === '' && !taches().some(t => t.key.startsWith('isac-')); });
  ok('SCI à l\'IR : ni carte Comptes, ni acomptes', r);
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
