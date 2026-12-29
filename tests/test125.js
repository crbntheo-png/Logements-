// Clôture sans comptable (SCI à l'IS), mode local, horloge fixée, chiffres refaits à la main :
// 1. bilan de départ lu dans le PDF du comptable + contrôle actif = passif ; 2. charges payées d'avance / à payer (BOI-BIC-CHG-10-30-10 § 60 et § 130) ;
// 3. archive annuelle ; 4. rappels (AG à la date des statuts, CFE, registre, bénéficiaires effectifs, acomptes sans bilan) ; 5. IR et nom propre inchangés.
// Même SCI que test119 / test123 : 1 logement à 1 050 €/mois, bilan 2025 (immeuble 100 000 amorti de 12 000, banque 12 000, capital 1 000, report 5 000, résultat 3 000, emprunt 70 000, associés 20 000, dépôt 1 000).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const m = (o, k) => o[k];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[  ]/g, ' ');
function lire(texte) {
  const R = texte.split('\r\n').slice(1).map(l => l.split('\t')), num = v => +String(v).replace(',', '.'), sol = {};
  R.forEach(r => { sol[r[4]] = Math.round(((sol[r[4]] || 0) + num(r[11]) - num(r[12])) * 100) / 100; });
  const classe = c => Object.entries(sol).filter(([k]) => k[0] === c).reduce((s, [, v]) => s + v, 0);
  return { R, sol, res: Math.round((-classe('7') - classe('6')) * 100) / 100 };
}
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  let etat = null, r, t;
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/jszip/3.10.1/jszip.min.js', r => r.fulfill({ path: __dirname + '/vendor/jszip/package/dist/jszip.min.js', contentType: 'application/javascript' }));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    await p.evaluate(e => { if (e) { S = JSON.parse(e); save(); render(); } }, etat); return p;
  }
  let p = await page(2027, 3, 20);
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123456789', associes: [{ nom: 'Camille', parts: 60 }, { nom: 'Dominique', parts: 40 }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }]; // construit en 2015 : pas de contribution sur les loyers (test136)
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide' }];
    for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
    const d = (id, date, montant, categorie, libelle) => S.depenses.push({ id, date, montant, categorie, bienId: 'b1', libelle: libelle || categorie });
    d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
    d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
    S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
    save(); });
  // ---------- 1. Bilan de départ lu dans le PDF du comptable ----------
  const LIASSE = [['ACTIF', 'Brut', 'Amortissements', 'Net'], ['Immobilisations corporelles', '028', '100 000', '030', '12 000', '88 000'], ['Clients et comptes rattachés', '068'], ['Disponibilités', '084', '12 000', '12 000'],
    ['Total général (I + II)', '110', '112 000', '112', '12 000', '100 000'], ['Exercice N clos le 31/12/2025'], ['Capital social ou individuel', '120', '1 000'], ['Report à nouveau', '134', '5 000'], ['Résultat de l\'exercice', '136', '3 000'],
    ['Emprunts et dettes assimilées', '156', '71 000'], ['Dettes fiscales et sociales (dont montant de la TVA', '169', ')', '172'], ['Comptes courants d\'associés', '173', '20 000'], ['Autres dettes', '175'], ['Produits constatés d\'avance', '174'],
    ['Total III', '176', '91 000'], ['Total général (I + II + III)', '180', '100 000'],
    ['Impôt sur les bénéfices', '306', '4 000'], ['Total des déficits restant à reporter', '870', '2 000']];
  r = await p.evaluate(L => { const x = lireBilanLignes(L); return { x, c: champsDepuisCases(x.cases, x.an || 2025) }; }, LIASSE);
  ok(`liasse 2033-A (millésime 2026) lue : année 2025, 028 = 100 000, 030 = 12 000, 084 = 12 000, 120 = 1 000, 156 = 71 000, 173 comptes courants = 20 000, 870 = 2 000, 306 = 4 000 ; cases vides (068, 169, 172, 174, 175) ignorées (${JSON.stringify(r.x.cases)})`,
    r.x.an === 2025 && r.x.cases['028'] === 100000 && r.x.cases['030'] === 12000 && r.x.cases['084'] === 12000 && r.x.cases['120'] === 1000 && r.x.cases['156'] === 71000 && r.x.cases['173'] === 20000 && r.x.cases['870'] === 2000 && r.x.cases['306'] === 4000 && ['068', '169', '172', '174', '175'].every(k => !(k in r.x.cases)));
  ok(`champs : emprunts 71 000 − 1 000 de dépôt (compté à part, d'après le bail) = 70 000, déficits 2 000, impôt 4 000 (${JSON.stringify(r.c)})`, r.c.emprunts === 70000 && r.c.immoBrut === 100000 && r.c.immoAmort === 12000 && r.c.dispo === 12000 && r.c.capital === 1000 && r.c.report === 5000 && r.c.resultat === 3000 && r.c.cca === 20000 && r.c.deficits === 2000 && r.c.is === 4000 && /retirés des emprunts/.test(r.c._note));
  // numéros seuls, sans libellé (2033-A-SD 2026) : 172 dettes fiscales, 173 comptes courants, 175 autres dettes, 174 d'avance ; 169 "dont TVA" jamais additionné
  r = await p.evaluate(() => { const x = lireBilanLignes([['172', '1 500'], ['169', '200'], ['173', '20 000'], ['175', '1 300'], ['174', '50'], ['176', '22 850']], true); return { x: x.cases, c: champsDepuisCases(x.cases, 2025) }; });
  ok(`numéros seuls : dettes fiscales 1 500 (pas 1 700 : le 169 est un "dont"), comptes courants 20 000, d'avance 50, autres dettes 1 300 − 1 000 de dépôt = 300 (${JSON.stringify(r.c)})`,
    r.c.dettesFisc === 1500 && r.c.cca === 20000 && r.c.pca === 50 && r.c.dettes === 300 && /retirés des autres dettes/.test(r.c._note) && !('emprunts' in r.c));
  // ancien millésime : "Autres dettes (dont comptes courants 169)" sur une ligne à deux numéros et deux montants : le total va aux autres dettes, pas le "dont"
  r = await p.evaluate(() => { const x = lireBilanLignes([['Dettes fiscales et sociales (dont montant de la TVA', '169', '300', ')', '172', '1 200'], ['Autres dettes (dont comptes courants d\'associés', '169', '5 000', ')', '172', '8 000']]); return { x: x.cases, c: champsDepuisCases(x.cases, 2025) }; });
  ok(`ligne "Autres dettes (dont comptes courants 5 000) 8 000" : autres dettes 8 000 − 1 000 de dépôt = 7 000, pas de comptes courants ; dettes fiscales 1 200 (TVA 300 pas gardée) (${JSON.stringify(r.x)})`,
    r.x['175'] === 8000 && r.x['172'] === 1200 && !('169' in r.x) && !('173' in r.x) && r.c.dettes === 7000 && r.c.dettesFisc === 1200 && !('cca' in r.c));
  r = await p.evaluate(() => lireBilanLignes([['CAPITAUX PROPRES'], ['Capital social', '1 500', '1 500'], ['Report à nouveau', '(2 300,50)', '-1 000'], ['Disponibilités', '9 000', '', '9 000', '7 000'], ['Charges constatées d\'avance', '500', '0', '500'], ['Autres créances', '800', '0', '800'], ['Emprunts et dettes auprès des établissements de crédit', '45 000,00', '50 000,00'], ['TOTAL GENERAL', '99 999']]).cases);
  ok(`bilan des comptes annuels sans numéros : capital 1 500, report −2 300,50 (entre parenthèses), banque 9 000 (colonne N), autres créances 800 et charges d'avance 500 (brut − amort. = net), emprunts 45 000 (colonne N), totaux ignorés (${JSON.stringify(r)})`, r['120'] === 1500 && r['134'] === -2300.5 && r['084'] === 9000 && r['072'] === 800 && r['092'] === 500 && r['156'] === 45000 && Object.keys(r).length === 6);
  // écran de vérification : montants surlignés, équilibre affiché, enregistrement refusé s'il ne s'équilibre pas
  await p.evaluate(L => { const x = lireBilanLignes(L); ouvertureComptes(champsDepuisCases(x.cases, x.an)); }, LIASSE); await p.waitForTimeout(250);
  r = await p.evaluate(() => ({ auto: [...document.querySelectorAll('#mform input.auto')].map(i => i.name), eq: document.getElementById('eqOuv').textContent, titre: document.getElementById('overlay').textContent }));
  ok(`écran de vérification : ${r.auto.length} cases surlignées, "Équilibré : actif = passif = 100 000" (${txt(r.eq)})`, r.auto.includes('emprunts') && r.auto.includes('capital') && /Équilibré/.test(r.eq) && /100 000,00/.test(txt(r.eq)) && /montants lus dans le PDF/.test(r.titre));
  await p.fill('#mform [name=dispo]', '13000'); await p.waitForTimeout(100);
  r = await p.evaluate(() => { const e = document.getElementById('eqOuv').textContent; document.getElementById('mform').requestSubmit(); return { e, o: S.sci.ouverture, ouvert: !document.getElementById('overlay').hidden }; });
  ok(`une case fausse (banque 13 000) : écart de 1 000 affiché, enregistrement refusé (${txt(r.e)})`, /écart de 1 000,00/.test(txt(r.e)) && !r.o && r.ouvert);
  await p.fill('#mform [name=dispo]', '12000');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  r = await p.evaluate(() => S.sci.ouverture);
  ok(`bilan juste : enregistré (2025, capital 1 000, emprunts 70 000, déficits 2 000, impôt 4 000, lu le ${r && r.luPdf})`, r && r.an === 2025 && r.capital === 1000 && r.emprunts === 70000 && r.deficits === 2000 && r.is === 4000 && r.immoBrut === 100000 && !!r.luPdf);
  r = await p.evaluate(() => { S.sci.dispoFin = { 2026: 5600 }; MEMO = null; return { avant: compteResultat(2026).avantIS, net: impotIS(2026).net, ecart: bilanIS(2026).ecart }; });
  ok(`mêmes comptes 2026 qu'avec la saisie à la main (test119) : avant impôt 6 350, net 5 697, bilan équilibré (${JSON.stringify(r)})`, r.avant === 6350 && r.net === 5697 && r.ecart === 0);
  // saisie à la main d'un ancien bilan : les biens et loyers dus sont proposés d'après l'appli, le contrôle passe
  r = await p.evaluate(() => { ouvertureComptes(); const f = document.getElementById('mform'); const v = { b: f.immoBrut.value, a: f.immoAmort.value, e: document.getElementById('eqOuv').textContent }; closeOverlay(); return v; });
  ok(`à la main : biens 100 000 et amortissements 12 000 proposés d'après le tableau, équilibré (${txt(r.e)})`, r.b === '100000' && r.a === '12000' && /Équilibré/.test(r.e));
  // ---------- 2. Charges payées d'avance et à payer ----------
  r = await p.evaluate(() => { S.depenses.push({ id: 'gli', date: '2026-11-15', montant: 1200, categorie: 'Assurance loyers impayés', bienId: 'b1', libelle: 'GLI annuelle' },
      { id: 'eau', date: '2027-01-12', montant: 80, categorie: 'Eau / électricité / gaz', bienId: 'b1', libelle: 'PRLV VEOLIA EAU FACTURE 28/12/2026' },
      { id: 'eau2', date: '2027-02-12', montant: 70, categorie: 'Eau / électricité / gaz', bienId: 'b1', libelle: 'PRLV VEOLIA EAU FACTURE 30/01/2027' });
    S.sci.dispoFin = { 2026: 4400 }; save(); MEMO = null;
    return { L: propositionsRegul(2026), av: regulAVoir(2026), res: compteResultat(2026).avantIS, m: manquesComptes(2026).map(x => x[0] + '>' + x[1]).join('|') }; });
  const cca = r.L.find(l => l.type === 'cca'), cap = r.L.find(l => l.type === 'cap');
  ok(`assurance de 12 mois payée le 15/11/2026 (1 200) : 318 jours sur 365 en 2027 → 1 200 × 318 / 365 = 1 045,48 payés d'avance (${cca && cca.montant})`, cca && cca.id === 'gli' && cca.montant === 1045.48);
  ok(`facture d'eau du 28/12/2026 payée le 12/01/2027 : 80 à payer sur 2026 ; celle du 30/01/2027 : non (${cap && cap.montant}, ${r.L.length} propositions)`, cap && cap.id === 'eau' && cap.montant === 80 && r.L.length === 2);
  ok(`l'assurance PNO payée le 01/02 (moins d'un quart sur 2027) n'est pas proposée`, !r.L.some(l => l.id === 'pno'));
  ok(`pas encore validé : rien ne change dans le résultat (6 350 − 1 200 = 5 150), "Fin d'année : 2 écritures à vérifier" (${r.res})`, r.res === 5150 && r.av === 2 && /Fin d'année : 2 écritures[^|]*>regulFinAnnee\(2026\)/.test(r.m));
  r = await p.evaluate(() => { S.sci.cloture = '2026-12'; const c = peutCloturerExo(2026); return c; });
  ok(`clôture de 2026 refusée tant que la fin d'année n'est pas vérifiée (${r.pas})`, !r.ok && /fin d'année/.test(r.pas) && r.act[1] === 'regulFinAnnee(2026)');
  await p.evaluate(() => regulFinAnnee(2026)); await p.waitForTimeout(200);
  t = txt(await p.evaluate(() => document.getElementById('overlay').textContent));
  ok('écran "Fin d\'année 2026" : 2 lignes cochées, bouton "C\'est bon", loyers dus déjà comptés', /2 écritures à vérifier/.test(t) && /1 045,48/.test(t) && /80,00/.test(t) && /C'est bon/.test(t) && /loyers dus au 31\/12 1 050,00/.test(t));
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  r = await p.evaluate(() => { MEMO = null; const c = compteResultat(2026), i = impotIS(2026), bl = bilanIS(2026); return { v: S.sci.regul[2026].ok, L: c.L, av: c.avantIS, is: i.is, net: i.net, a: bl.actif, p: bl.passif, ecart: bl.ecart, voir: regulAVoir(2026) }; });
  ok(`"C'est bon" : charges 242 = 800 + 1 200 − 1 045,48 + 80 = 1 034,52 ; avant impôt 5 150 + 1 045,48 − 80 = 6 115,48 (${r.L[242]}, ${r.av})`, r.v && r.L[242] === 1034.52 && r.av === 6115.48 && r.voir === 0);
  ok(`impôt : 6 115 − 2 000 de déficit = 4 115 × 15 % = 617 ; net 6 115,48 − 617 = 5 498,48 (${r.is}, ${r.net})`, r.is === 617 && r.net === 5498.48);
  ok(`bilan 2026 équilibré : actif 90 750 + 1 050 + 3 383 + 1 045,48 (092) + 4 400 = 100 628,48 = passif dont fournisseurs 80 (166) (écart ${r.ecart})`, r.ecart === 0 && r.a.cca === 1045.48 && r.p.fournisseurs === 80 && r.a.total === 100628.48 && r.a.autres === 3383);
  let F = lire(await p.evaluate(() => contenuFEC(2026).texte));
  ok(`FEC 2026 : résultat = case 310 (${F.res}), 486 = 1 045,48, 408 = −80, pas de 471`, F.res === 5498.48 && F.sol['486'] === 1045.48 && F.sol['408'] === -80 && !('471' in F.sol));
  ok('FEC 2026 : écritures de fin d\'année au 31/12 (pièces CCA2026 / CAP2026, 616 et 6061)', F.R.some(x => x[8] === 'CCA2026' && x[3] === '20261231' && x[4] === '616' && x[12] === '1045,48') && F.R.some(x => x[8] === 'CAP2026' && x[4] === '6061' && x[11] === '80,00'));
  const L = txt(await p.evaluate(() => { liasseIS(2026); const x = document.getElementById('overlay').textContent; fermerDoc(); return x; }));
  ok('liasse 2033-A : 092 = 1 045,48 et 166 = 80,00 ; 2033-B 242 = 1 034,52', /092[^€]{1,90}1 045,48/.test(L) && /166[^€]{1,90}80,00/.test(L) && /242[^€]{1,60}1 034,52/.test(L));
  // cases des dettes de la liasse produite (2033-A-SD 2026) : impôt 617 − 4 000 d'acomptes = trop versé (actif), donc 172 = 0 ; 173 = 20 000 ; 175 = dépôt 1 000 ;
  // 174 = loyer de janvier 2027 payé le 28/12/2026 1 050 ; 176 = 64 000 + 80 + 0 + 20 000 + 1 000 + 1 050 = 86 130 ; 180 = 1 000 + 8 000 + 5 498,48 + 86 130 = 100 628,48
  r = await p.evaluate(() => { liasseIS(2026); const m = {}; document.querySelectorAll('#overlay tr').forEach(tr => { const c = tr.querySelector('td.num'), v = tr.querySelector('td.right'); if (c && c.textContent && !(c.textContent in m)) m[c.textContent] = v.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim(); }); fermerDoc(); return m; });
  ok(`liasse 2033-A, dettes : 156 = 64 000, 166 = 80, 172 = 0, 173 = 20 000, 175 = 1 000, 174 = 1 050, 176 = 86 130, 180 = 100 628,48, pas de case 169 (${['156', '166', '169', '172', '173', '175', '174', '176', '180'].map(k => k + '=' + m(r, k)).join(' ')})`,
    r['156'] === '64 000,00 €' && r['166'] === '80,00 €' && r['172'] === '0,00 €' && r['173'] === '20 000,00 €' && r['175'] === '1 000,00 €' && r['174'] === '1 050,00 €' && r['176'] === '86 130,00 €' && r['180'] === '100 628,48 €' && !('169' in r));
  // 2027 : reprise au 1er janvier (extourne)
  r = await p.evaluate(() => { MEMO = null; return { L: compteResultat(2027).L, r0: compteResultat(2027).regul0 }; });
  ok(`2027 : la part 2027 de l'assurance revient en charge (+1 045,48), l'eau de 2026 n'est plus comptée (80 − 80) + eau 2027 70 → 242 = 1 115,48 (${r.L[242]})`, r.L[242] === 1115.48 && r.r0.cca === 1045.48 && r.r0.cap === 80);
  F = lire(await p.evaluate(() => contenuFEC(2027).texte));
  ok(`FEC 2027 : à-nouveaux 486 / 408 puis reprise au 01/01 (EXC2027) : 486 et 408 soldés, pas de 471 (${F.sol['486'] || 0}, ${F.sol['408'] || 0})`, !F.sol['486'] && !F.sol['408'] && F.R.some(x => x[8] === 'EXC2027' && x[3] === '20270101') && F.R.some(x => x[0] === 'AN' && x[4] === '486') && !('471' in F.sol));
  // une nouvelle dépense apparaît après "C'est bon" : à revoir
  r = await p.evaluate(() => { S.depenses.push({ id: 'gaz', date: '2027-01-20', montant: 45, categorie: 'Eau / électricité / gaz', bienId: 'b1', libelle: 'EDF FACTURE DECEMBRE 2026' }); MEMO = null; const v = regulAVoir(2026), res = compteResultat(2026).avantIS; return { v, res }; });
  ok(`nouvelle facture de décembre 2026 payée en janvier : "1 écriture à vérifier", comptes inchangés tant que pas revu (${r.v}, ${r.res})`, r.v === 1 && r.res === 6115.48);
  await p.evaluate(() => { S.depenses = S.depenses.filter(d => d.id !== 'gaz'); save(); });
  // remarques de l'expert banque : intérêts d'un tableau de prêt avant le bilan de départ, petit reliquat de prêt pris pour un déblocage
  r = await p.evaluate(() => { S.prets = [{ id: 'px', banque: 'CA', bienId: 'b1', montant: 10000, taux: 3, duree: 120, premiere: '2025-03-05', assurance: 0, differe: 0, differeType: 'partiel' }]; MEMO = null;
    const a = { i25: compteResultat(2025).detail["Intérêts d'emprunt (tableaux de prêt)"] || 0, i26: compteResultat(2026).detail["Intérêts d'emprunt (tableaux de prêt)"] || 0 };
    const vrai = BANQUE.ops; BANQUE.ops = [{ tx_id: 'r1', date: '2026-03-02', montant: 168.69, libelle: 'VIR CREDIT AGRICOLE PRET 01 RELIQUAT', source: 'pennylane' }, { tx_id: 'r2', date: '2026-10-21', montant: 48000, libelle: 'DEBLOCAGE PRET 0470', source: 'pennylane' }];
    a.debl = deblocagesBanque(2026).map(o => o.tx_id).join(','); BANQUE.ops = vrai; S.prets = []; MEMO = null; return a; });
  ok(`intérêts du tableau de prêt : rien en 2025 (année du comptable), comptés en 2026 (${r.i25}, ${r.i26})`, r.i25 === 0 && r.i26 > 0);
  ok(`banque : un reliquat de 168,69 € n'est pas un déblocage de prêt ; "DEBLOCAGE PRET" oui (${r.debl})`, r.debl === 'r2');
  // ---------- 3. Clôture et archive annuelle ----------
  etat = await p.evaluate(() => JSON.stringify(S)); await p.close();
  p = await page(2027, 7, 1);
  await p.evaluate(() => { S.sci.cloture = '2026-12'; save(); });
  await p.evaluate(() => { view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); }); await p.waitForTimeout(300);
  await p.evaluate(() => cloturerExercice(2026)); await p.waitForTimeout(200);
  await p.click('#cyes'); await p.waitForTimeout(2500);
  r = await p.evaluate(() => { const x = S.sci.exercices[2026]; return { reg: x && x.cr.regul, net: x && x.imp.net }; });
  ok(`clôture : la fin d'année est figée avec les comptes (${JSON.stringify(r.reg && { cca: r.reg.cca, cap: r.reg.cap })})`, r.reg && r.reg.cca === 1045.48 && r.reg.cap === 80 && r.net === 5498.48);
  r = await p.evaluate(async () => { const bl = await archiveExercice(2026, true), Z = await (await chargerLib('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', 'JSZip')).loadAsync(bl);
    const noms = Object.keys(Z.files), fec = await Z.file(noms.find(n => /FEC2026/.test(n))).async('string'), lis = await Z.file(noms.find(n => /LISEZ-MOI/.test(n))).async('string'), pieces = await Z.file(noms.find(n => /Liste-des-pieces/.test(n))).async('string');
    return { noms, memeFec: fec === S.sci.exercices[2026].fec.texte, lis, pieces, toast: document.body.innerText }; });
  ok(`archive .zip : FEC figé, description, liasse, bilan, compte de résultat, amortissements, PV, liste des pièces, lisez-moi (${r.noms.length} fichiers)`, ['123456789FEC20261231.txt', 'FEC-description.txt', 'Liasse-2065-2033-2026.html', 'Bilan-2026.html', 'Compte-de-resultat-2026.html', 'Amortissements-2026.html', 'PV-assemblee-2026-projet-a-signer.html', 'Liste-des-pieces-2026.csv', 'LISEZ-MOI.txt'].every(n => r.noms.includes('Comptes-2026/' + n)));
  ok('le FEC de l\'archive est exactement celui figé à la clôture', r.memeFec);
  ok('lisez-moi : à garder 10 ans (C. com. art. L123-22), jusqu\'au 31/12/2036 ; liste des pièces avec facture "MANQUANTE"', /10 ans/.test(r.lis) && /L123-22/.test(r.lis) && /31\/12\/2036/.test(r.lis) && /MANQUANTE/.test(r.pieces) && /GLI annuelle/.test(r.pieces));
  ok('carte Comptes 2026 clôturée : "Archive de l\'exercice" dans le menu', await p.evaluate(() => /archiveExercice\(2026\)/.test(sectionComptesIS(2026))));
  ok('fecPourExport (pack pour le comptable) : FEC figé', await p.evaluate(async () => { const f = await fecPourExport(2026); return f.fige && f.texte === S.sci.exercices[2026].fec.texte; }));
  etat = await p.evaluate(() => JSON.stringify(S)); await p.close();
  // ---------- 4. Rappels ----------
  p = await page(2027, 5, 10);
  r = await p.evaluate(() => { const T = taches(); return { ag: T.find(x => x.key === 'fisc-ag-2027'), be: T.find(x => /^be-/.test(x.key)), cfe: T.some(x => x.key === 'fisc-cfe-2027') }; });
  ok(`AG : 30 juin par défaut, bouton "Date de mes statuts" (${r.ag && r.ag.date})`, r.ag && r.ag.acts.some(a => a[1] === 'dateAGStatuts()') && new Date(r.ag.date).getMonth() === 5);
  r = await p.evaluate(() => { S.sci.agAvant = '09-30'; const T = taches(); return { avant: T.some(x => x.key === 'fisc-ag-2027'), d: T.find(x => /^be-/.test(x.key)) }; });
  ok('AG à la date des statuts (30/09) : pas encore de rappel le 10/05', !r.avant);
  ok(`bénéficiaires effectifs : "déclarés ?" avec "C'est fait" et le guichet unique (${r.d && r.d.t})`, r.d && /bénéficiaires effectifs/.test(r.d.t) && r.d.acts[0][1] === 'beFait()' && /procedures\.inpi\.fr/.test(r.d.acts[1][1]));
  r = await p.evaluate(() => { beFait(); const a = taches().some(x => /^be-/.test(x.key)); S.sci.associes.push({ nom: 'Léa', parts: 10 }); const c = taches().find(x => /^be-/.test(x.key)); return { a, c }; });
  ok(`"C'est fait" : plus de rappel ; un associé de plus : "mettre à jour les bénéficiaires effectifs" dans les 30 jours (${r.c && r.c.t})`, !r.a && r.c && /Associés changés/.test(r.c.t) && /30 jours/.test(r.c.d) && r.c.prio === 'soon');
  r = await p.evaluate(() => { const v = taches().some(x => x.key === 'fisc-cfe-2027'); return v; });
  ok('CFE : pas de rappel pour une location nue de logements', !r);
  { const e0 = await p.evaluate(() => JSON.stringify(S)), q = await (async () => { const sv = etat; etat = e0; const x = await page(2027, 11, 20); etat = sv; return x; })();
    r = await q.evaluate(() => { S.baux[0].typeBail = 'meuble'; const T = taches().find(x => x.key === 'fisc-cfe-2027'); cfePasConcernee(); const apres = taches().some(x => x.key === 'fisc-cfe-2027'); return { T, apres }; }); await q.close(); }
  ok(`CFE en meublé (20/11) : rappel avec l'espace professionnel et "Pas concernée", qui l'enlève (${r.T && r.T.t})`, r.T && r.T.acts[0][1].includes('cfspro') && r.T.acts[1][1] === 'cfePasConcernee()' && !r.apres);
  r = await p.evaluate(() => { S.faits = Object.assign({}, S.faits, { 'fisc-ag-2027': '2027-05-10' }); return taches().find(x => x.key === 'registre-2027'); });
  ok(`après l'AG : "Ranger le compte rendu signé de l'assemblée dans le registre (PV)" avec "Ranger le PV signé" (${r && r.t})`, r && /Ranger le compte rendu signé de l'assemblée \d{4} dans le registre \(PV\)/.test(r.t) && /ajouterDocument/.test(r.acts[0][1]));
  await p.close();
  etat = null; p = await page(2027, 3, 1);
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Sans Bilan', associes: [{ nom: 'A', parts: 1 }] }); save(); return taches().find(x => x.key === 'isac-x-2027-1'); });
  ok(`IS sans bilan du comptable, 01/03 : "Acompte … à vérifier" avec "Lire le bilan du comptable" (${r && r.t})`, r && /Acompte/.test(r.t) && r.acts[0][1] === 'ouvertureComptes()');
  // ---------- 5. IR et nom propre : rien ne change ----------
  r = await p.evaluate(() => { S.sci.regime = 'IR'; S.depenses = [{ id: 'gli', date: '2026-11-15', montant: 1200, categorie: 'Assurance loyers impayés', libelle: 'GLI' }]; S.sci.regul = { 2026: { ok: true, lignes: [{ id: 'gli', type: 'cca', montant: 1000, cat: 'Assurance loyers impayés' }] } };
    const a = { p: propositionsRegul(2026).length, r: regulAnnee(2026).cca, acompte: taches().some(x => /^isac/.test(x.key)), res: resultatAnnee(2026) }; return a; });
  ok(`SCI à l'IR : aucune écriture de fin d'année, pas d'acompte, résultat = encaissé − dépenses (${JSON.stringify(r)})`, r.p === 0 && r.r === 0 && !r.acompte && r.res === -1200);
  r = await p.evaluate(() => { S.sci.forme = 'perso'; S.sci.regime = ''; const T = taches(); return { be: T.some(x => /^be-|^registre-/.test(x.key)), p: propositionsRegul(2026).length }; });
  ok('nom propre : pas de rappel de bénéficiaires effectifs ni de registre, pas de fin d\'année', !r.be && r.p === 0);
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
