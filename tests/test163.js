// Fin d'année d'une SCI à l'IS (mode local, horloge fixée, chiffres refaits à la main) + taxe d'ordures ménagères dans la 2044 / 2072.
// 1. Charges constatées d'avance (486) et charges à payer (408) trouvées d'après la PÉRIODE écrite sur le paiement ou sur le nom de sa facture,
//    et les abonnements / cotisations "annuels" (BOI-BIC-CHG-10-30-10 § 60 et § 130) : proposées, comptées seulement après "C'est bon",
//    résultat, bilan (092 / 166), FEC (CCA / CAP au 31/12, reprise EXC au 01/01).
// 2. SCI à l'IR et nom propre : aucune écriture de fin d'année (inchangé).
// 3. TEOM : jamais déductible, même jamais demandée au locataire (BOI-RFPI-BASE-20-50 § 100) ; refacturée : pas une recette en 2044 ; à l'IS : taxe entière en charge, part refacturée en produit.
// Même SCI que test119 / test125 : 1 logement à 1 050 €/mois, bilan 2025 repris.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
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
  let r, t;
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400); return p;
  }
  let p = await page(2027, 3, 20);
  // ---------- 0. lecture d'une période ----------
  r = await p.evaluate(() => [periodeDansLibelle('ABONNEMENT DU 01/10/2026 AU 30/09/2027'), periodeDansLibelle('APPEL DE FONDS T1 2027'), periodeDansLibelle('ASSURANCE OCTOBRE 2026 - SEPTEMBRE 2027'),
    periodeDansLibelle('COTISATION 2027'), periodeDansLibelle('FACTURE 15/01/2027'), periodeDansLibelle('VIR PLOMBIER DUPONT'), periodeDansLibelle('EDF 02/2027')]);
  ok(`périodes lues : du/au, trimestre, mois à mois, année ; une date seule ou rien → pas de période (${JSON.stringify(r)})`,
    r[0].du === '2026-10-01' && r[0].au === '2027-09-30' && r[1].du === '2027-01-01' && r[1].au === '2027-03-31' && r[2].du === '2026-10-01' && r[2].au === '2027-09-30'
    && r[3].du === '2027-01-01' && r[3].au === '2027-12-31' && r[4] === null && r[5] === null && r[6].du === '2027-02-01' && r[6].au === '2027-02-28');
  // ---------- 1. SCI à l'IS ----------
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123456789', associes: [{ nom: 'Camille', parts: 60 }, { nom: 'Dominique', parts: 40 }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }];
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide' }];
    for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
    const d = (id, date, montant, categorie, libelle, x) => S.depenses.push(Object.assign({ id, date, montant, categorie, bienId: 'b1', libelle: libelle || categorie }, x || {}));
    d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
    d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
    S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 5000, resultat: 3000, emprunts: 70000, cca: 20000, dettes: 0, creances: 0, dispo: 12000, deficits: 2000, is: 4000 };
    save(); MEMO = null; });
  r = await p.evaluate(() => ({ av: compteResultat(2026).avantIS, L: propositionsRegul(2026) }));
  ok(`départ = test119 : avant impôt 6 350, rien à proposer (PNO du 01/02 : moins d'un quart sur 2027) (${r.av}, ${r.L.length})`, r.av === 6350 && r.L.length === 0);
  // les dépenses à cheval
  await p.evaluate(() => { const d = (id, date, montant, categorie, libelle, x) => S.depenses.push(Object.assign({ id, date, montant, categorie, bienId: 'b1', libelle }, x || {}));
    d('abo', '2026-10-01', 365, 'Frais de gestion / annonces', 'PRLV LOGICIEL GESTION ABONNEMENT DU 01/10/2026 AU 30/09/2027');
    d('cop', '2026-12-20', 900, 'Charges de copropriété', 'SYNDIC APPEL DE FONDS T1 2027');
    d('hon', '2026-11-15', 240, 'Honoraires (comptable, notaire, avocat…)', 'COTISATION ANNUELLE ASSOCIATION PROPRIETAIRES');
    d('j1', '2026-12-15', 100, 'Frais de gestion / annonces', 'FACTURE 15/01/2027'); // une seule date : facture ou échéance ? pas proposé
    d('el', '2027-02-10', 310, 'Eau / électricité / gaz', 'PRLV EDF FACTURE PERIODE 01/12/2026 - 31/01/2027');
    d('el2', '2027-03-10', 70, 'Eau / électricité / gaz', 'PRLV EDF FACTURE PERIODE 01/02/2027 - 31/03/2027');
    d('fac', '2027-01-08', 450, "Travaux d'entretien / réparation", 'VIR PLOMBIER DUPONT', { factureId: 'f1' });
    S.fichiers.push({ id: 'f1', bienId: 'b1', cat: 'Factures', nom: 'Facture Dupont 22-12-2026', date: '2027-01-08' });
    S.sci.dispoFin = { 2026: 5600 - 365 - 900 - 240 - 100 }; save(); MEMO = null; });
  r = await p.evaluate(() => { const L = propositionsRegul(2026), g = id => L.find(l => l.id === id); return { L, abo: g('abo'), cop: g('cop'), hon: g('hon'), el: g('el'), fac: g('fac'), av: regulAVoir(2026), res: compteResultat(2026).avantIS }; });
  ok(`abonnement du 01/10/2026 au 30/09/2027 (365 €) : 273 jours sur 365 en 2027 → 273,00 payés d'avance (${r.abo && r.abo.montant})`, r.abo && r.abo.type === 'cca' && r.abo.montant === 273 && /période du 01\/10\/2026 au 30\/09\/2027/.test(r.abo.lib));
  ok(`appel de fonds "T1 2027" payé le 20/12/2026 (900 €) : tout en 2027 → 900 payés d'avance (${r.cop && r.cop.montant})`, r.cop && r.cop.type === 'cca' && r.cop.montant === 900);
  ok(`cotisation "annuelle" payée le 15/11/2026 (240 €) : 12 mois, 318 jours sur 365 en 2027 → 240 × 318 / 365 = 209,10 (${r.hon && r.hon.montant})`, r.hon && r.hon.type === 'cca' && r.hon.montant === 209.1);
  ok(`facture EDF du 01/12/2026 au 31/01/2027 payée le 10/02/2027 (310 €) : 31 jours sur 62 en 2026 → 155,00 à payer (${r.el && r.el.montant})`, r.el && r.el.type === 'cap' && r.el.montant === 155);
  ok(`plombier payé le 08/01/2027, facture jointe "Facture Dupont 22-12-2026" (450 €) → 450 à payer sur 2026 (${r.fac && r.fac.montant})`, r.fac && r.fac.type === 'cap' && r.fac.montant === 450);
  ok(`pas proposés : une seule date "15/01/2027", la période février-mars 2027, l'assurance PNO de février ; 5 propositions (${r.L.map(l => l.id).join(',')})`, r.L.length === 5 && !r.L.some(l => ['j1', 'el2', 'pno'].includes(l.id)));
  ok(`rien n'est compté sans "C'est bon" : avant impôt 6 350 − 1 605 = 4 745 ; "5 écritures à vérifier" (${r.res}, ${r.av})`, r.res === 4745 && r.av === 5);
  r = await p.evaluate(() => { S.sci.cloture = '2026-12'; const c = peutCloturerExo(2026); delete S.sci.cloture; return c; });
  ok('clôture 2026 refusée tant que la fin d\'année n\'est pas vérifiée (bouton "🧾 Fin d\'année")', !r.ok && r.act && r.act[1] === 'regulFinAnnee(2026)');
  await p.evaluate(() => regulFinAnnee(2026)); await p.waitForTimeout(200);
  t = txt(await p.evaluate(() => document.getElementById('overlay').textContent));
  ok('écran "Fin d\'année 2026" : 5 lignes, la période EDF au prorata, "C\'est bon"', /5 écritures à vérifier/.test(t) && /155,00/.test(t) && /période du 01\/12\/2026 au 31\/01\/2027/.test(t) && /C'est bon/.test(t));
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  r = await p.evaluate(() => { MEMO = null; const c = compteResultat(2026), i = impotIS(2026), bl = bilanIS(2026); return { ok: S.sci.regul[2026].ok, av: c.avantIS, is: i.is, net: i.net, cca: bl.actif.cca, f: bl.passif.fournisseurs, ecart: bl.ecart, voir: regulAVoir(2026) }; });
  ok(`"C'est bon" : avant impôt 4 745 + 1 382,10 (273 + 900 + 209,10) − 605 (155 + 450) = 5 522,10 (${r.av})`, r.ok && r.av === 5522.1 && r.voir === 0);
  ok(`impôt : 5 522 − 2 000 de déficit = 3 522 × 15 % = 528 (${r.is}) ; net 4 994,10 (${r.net})`, r.is === 528 && r.net === 4994.1);
  ok(`bilan 2026 : 092 charges constatées d'avance 1 382,10, 166 fournisseurs 605, équilibré (écart ${r.ecart})`, r.cca === 1382.1 && r.f === 605 && r.ecart === 0);
  let F = lire(await p.evaluate(() => contenuFEC(2026).texte));
  ok(`FEC 2026 : résultat = net (${F.res}), 486 = 1 382,10, 408 = −605 (${F.sol['486']}, ${F.sol['408']})`, F.res === 4994.1 && F.sol['486'] === 1382.1 && F.sol['408'] === -605);
  ok('FEC 2026 : pièces CCA2026 et CAP2026 au 31/12', F.R.some(x => x[8] === 'CCA2026' && x[3] === '20261231') && F.R.some(x => x[8] === 'CAP2026' && x[3] === '20261231'));
  t = txt(await p.evaluate(() => { liasseIS(2026); const x = document.getElementById('overlay').textContent; fermerDoc(); return x; }));
  ok('liasse 2033-A : 092 = 1 382,10 et 166 = 605,00', /092[^€]{1,90}1 382,10/.test(t) && /166[^€]{1,90}605,00/.test(t));
  // 2027 : reprise (extourne) au 1er janvier
  r = await p.evaluate(() => { MEMO = null; const c = compteResultat(2027); return c.regul0; });
  ok(`2027 : reprise au 1er janvier de 1 382,10 payés d'avance (charges 2027) et de 605 à payer (retirés de 2027) (${JSON.stringify({ cca: r.cca, cap: r.cap })})`, r.cca === 1382.1 && r.cap === 605);
  F = lire(await p.evaluate(() => contenuFEC(2027).texte));
  ok(`FEC 2027 : à-nouveaux 486 / 408 puis EXC2027 au 01/01 : 486 et 408 soldés (${F.sol['486'] || 0}, ${F.sol['408'] || 0})`, !F.sol['486'] && !F.sol['408'] && F.R.some(x => x[8] === 'EXC2027' && x[3] === '20270101'));
  // une nouvelle dépense à cheval après "C'est bon" : à revoir, comptes inchangés
  r = await p.evaluate(() => { S.depenses.push({ id: 'abo2', date: '2026-12-01', montant: 120, categorie: 'Frais de gestion / annonces', bienId: 'b1', libelle: 'ANNONCES DECEMBRE 2026 - MAI 2027' }); MEMO = null; const v = regulAVoir(2026), res = compteResultat(2026).avantIS, l = propositionsRegul(2026).find(x => x.id === 'abo2'); S.depenses = S.depenses.filter(x => x.id !== 'abo2'); MEMO = null; return { v, res, m: l && l.montant }; });
  ok(`annonces décembre 2026 - mai 2027 (120 €) : 151 jours sur 182 → 99,56 ; "1 écriture à vérifier", résultat 5 522,10 − 120 (dépense comptée, part d avance pas encore) tant que pas revu (${r.m}, ${r.v}, ${r.res})`, r.m === 99.56 && r.v === 1 && r.res === 5522.1 - 120);
  // ---------- 2. SCI à l'IR et nom propre : rien ne change ----------
  r = await p.evaluate(() => { const o = {}; S.sci.regime = 'IR'; MEMO = null; o.ir = [propositionsRegul(2026).length, regulAnnee(2026).cca, regulAnnee(2026).cap]; S.sci.forme = 'perso'; MEMO = null; o.perso = [propositionsRegul(2026).length, regulAnnee(2026).cca]; S.sci.forme = 'sci'; S.sci.regime = 'IS'; MEMO = null; return o; });
  ok(`SCI à l'IR et nom propre : aucune écriture de fin d'année (${JSON.stringify(r)})`, r.ir.join() === '0,0,0' && r.perso.join() === '0,0');
  await p.close();
  // ---------- 3. Taxe d'ordures ménagères ----------
  p = await page(2027, 3, 20);
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'perso' });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }];
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide', sansTeom: '2026-10-20' }];
    for (let m = 1; m <= 12; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    enregistrerTaxe('b1', 2026, 1000, 200); save(); MEMO = null; }); // la dépense "Taxe foncière 2026" (1 000) est créée avec la taxe
  r = await p.evaluate(() => { const D = calcul2044(2026); return { l211: D.L[211], l227: D.L[227], l240: D.L240 }; });
  ok(`2044, TEOM jamais demandée au locataire : ligne 227 = 1 000 − 200 = 800 (pas déductible, BOFiP § 100) ; 211 = 12 000 ; 240 = 20 + 800 = 820 (${JSON.stringify(r)})`, r.l211 === 12000 && r.l227 === 800 && r.l240 === 820);
  r = await p.evaluate(() => { const b = S.baux[0]; delete b.sansTeom; S.taxes[0].parts[0].payeLe = '2026-11-10'; save(); MEMO = null; const D = calcul2044(2026); return { l211: D.L[211], l227: D.L[227] }; });
  ok(`2044, TEOM payée par le locataire (200) : ni recette (211 = 12 000), ni charge (227 = 800) (${JSON.stringify(r)})`, r.l211 === 12000 && r.l227 === 800);
  r = await p.evaluate(() => { S.sci.forme = 'sci'; S.sci.regime = 'IR'; MEMO = null; const g = postes2072(2026).g; return { tf: g[CAT_2072['Taxe foncière']], om: g['Ordures ménagères (récupérables sur les locataires)'] }; });
  ok(`2072 (SCI à l'IR) : taxe foncière 800, ordures ménagères 200 à part (${JSON.stringify(r)})`, r.tf === 800 && r.om === 200);
  r = await p.evaluate(() => { S.sci.regime = 'IS'; MEMO = null; const c = compteResultat(2026); return { l244: c.L[244], enc: c.enc }; });
  ok(`IS : taxe foncière entière en charge (244 = 1 000), part refacturée en produit (encaissé 12 600 + 200 = 12 800) (${JSON.stringify(r)})`, r.l244 === 1000 && r.enc === 12800);
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
