// Dépenses en double quand la banque est lue à la fois par Pennylane et par la banque en direct (mode local, banque simulée) :
// pas de doublon créé, la carte "N dépenses comptées 2 fois", Fusionner, Annuler, Tout fusionner, Pas un doublon,
// deux vraies opérations identiques d'une même source jamais fusionnées, ventilation d'un prêt préservée (pas de morceau orphelin).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const OUT = __dirname + '/shots120'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.route(/accounts\.google\.com\/gsi|cdnjs|jsdelivr|unpkg/, r => r.abort());
  await p.clock.install({ time: new Date(2026, 11, 11, 10) }); await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  // la banque : chaque paiement existe deux fois (banque en direct "e…" = référence, Pennylane "p…"), libellés un peu différents
  await p.evaluate(() => {
    const E = [
      ['e1', '2026-10-20', -855.36, 'VIR COMPTA 2026'],
      ['e2', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 03'],
      ['e3', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 04'],
      ['e4', '2026-12-03', -24.69, 'ASSURANCE PROPRIETAIRE NON OCCU · RMS26335140938622UI'],
      ['e5', '2026-12-03', -24.69, 'ASSURANCE PROPRIETAIRE NON OCCU · RMS26335140938622UI'], // 2e vraie opération identique, même source
      ['e6', '2026-11-14', -1540.81, 'ECH PRET INT 04700 588532 01'],
      ['e7', '2026-11-05', -10.30, 'ASSURANCE PROPRIETAIRE NON OCCU · RMS26306048173449UI · BF8385022'],
      ['e8', '2026-11-05', -10.30, 'ASSURANCE PROPRIETAIRE NON OCCU · RMS26306048173450UI · BF8385028']];
    const Pl = [
      ['p1', '2026-10-20', -855.36, 'VIR COMPTA 2026'],
      ['p2', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 03'],
      ['p3', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 04'],
      ['p6', '2026-11-15', -1540.81, 'ECH PRET INT 04700 588532 01'],
      ['p7', '2026-11-05', -10.30, 'ASSURANCE PROPRIETAIRE NON OCCU RMS26306048173450UI ASSURANCE PROPRIETAIRE NON OCCUPANT BF8385028']];
    const op = s => ([tx_id, date, montant, libelle]) => ({ tx_id, date, montant, libelle, source: s });
    const tous = [...E.map(op('enablebanking')), ...Pl.map(op('pennylane'))];
    window.__BQ = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [], opsTous: tous, ops: tous.filter(o => o.source === 'enablebanking') };
  });

  // ---------- 1. Plus de doublon créé : les dépenses rangées depuis Pennylane couvrent les opérations de la banque en direct ----------
  let r = await p.evaluate(() => {
    S = demo(); S.sci.forme = 'sci'; const bi = S.biens[0].id;
    const dep = (tx, montant, date, categorie, libelle, x) => Object.assign({ id: 'bq' + tx, date, montant, categorie, bienId: '', libelle, recuperable: false, banqueTx: tx }, x || {});
    S.depenses = S.depenses.filter(d => !d.banqueTx).concat([
      dep('p1', 855.36, '2026-10-20', 'Honoraires (comptable, notaire, avocat…)', 'VIR COMPTA 2026', { bienId: bi }),
      dep('p2', 253.43, '2026-11-06', 'Échéance de prêt (capital + intérêts, à ventiler)', 'ECH PRET CAP+IN 04700 588532 03'),
      dep('p3', 253.43, '2026-11-06', 'Échéance de prêt (capital + intérêts, à ventiler)', 'ECH PRET CAP+IN 04700 588532 04'),
      dep('p7', 10.30, '2026-11-05', 'Assurance propriétaire (PNO)', 'ASSURANCE PROPRIETAIRE NON OCCU RMS26306048173450UI ASSURANCE PROPRIETAIRE NON OCC')]);
    BANQUE = window.__BQ; save();
    const L = sortiesAClasser(2026).map(o => o.tx_id).sort(), n0 = S.depenses.length;
    rapprocherBanque();
    const d = id => S.depenses.find(x => x.id === id) || {};
    // "Tout ranger" avec e1/e2/e3/e8 cochés quand même (formulaire resté ouvert) : rien de recréé
    const f = document.createElement('form'); f.innerHTML = ['e1', 'e2', 'e3', 'e8', 'e4'].map(t => `<input name="ok_${t}" value="on"><input name="cat_${t}" value="Autre"><input name="bien_${t}" value="">`).join(''); document.body.appendChild(f);
    validerSorties(f); f.remove();
    return { L, tx: [d('bqp1').txAutre, d('bqp2').txAutre, d('bqp3').txAutre, d('bqp7').txAutre], nNouv: S.depenses.length - n0, nouv: S.depenses.filter(x => /^bqe/.test(x.id)).map(x => x.id),
      it: itemFacture('oe1') && itemFacture('oe1').dep && itemFacture('oe1').dep.id, apres: sortiesAClasser(2026).map(o => o.tx_id).sort(), dbl: doublonsDepenses().length };
  });
  ok(`à classer : seulement e4, e5 (2 vraies opérations identiques), e6 et e7 (pas encore rangées), pas e1/e2/e3/e8 (${r.L.join(',')})`, r.L.join(',') === 'e4,e5,e6,e7');
  ok(`l'autre numéro est gardé sur la dépense, la bonne échéance de prêt (03↔03, 04↔04) et la bonne assurance (…450↔e8) (${r.tx.join(',')})`, r.tx.join(',') === 'e1,e2,e3,e8');
  ok(`"Tout ranger" ne recrée pas e1/e2/e3/e8 : seule e4 devient une dépense (${r.nouv.join(',')})`, r.nNouv === 1 && r.nouv.join(',') === 'bqe4');
  ok('facture d\'une sortie déjà rangée par l\'autre source : c\'est la dépense existante', r.it === 'bqp1');
  ok(`après : e5, e6, e7 encore à classer, aucun doublon signalé (${r.apres.join(',')} · ${r.dbl})`, r.apres.join(',') === 'e5,e6,e7' && r.dbl === 0);

  // ---------- 2. Doublons déjà là (créés avant la protection) : la carte, Fusionner, Annuler, Tout fusionner ----------
  r = await p.evaluate(() => {
    S = demo(); S.sci.forme = 'sci'; const bi = S.biens[0].id;
    S.fichiers = (S.fichiers || []).concat([{ id: 'f1', nom: 'Facture comptable.pdf', cat: 'Factures et travaux', date: '2026-10-20' }]);
    S.prets = [{ id: 'pr1', banque: 'Crédit test', bienId: bi }];
    const dep = (tx, montant, date, categorie, libelle, x) => Object.assign({ id: 'bq' + tx, date, montant, categorie, bienId: '', libelle, recuperable: false, banqueTx: tx }, x || {});
    const ven = (k, cat, m) => ({ id: 'bqe6-' + k, date: '2026-11-14', montant: m, categorie: cat, bienId: bi, libelle: 'ECH PRET INT 04700 588532 01', recuperable: false, pretId: 'pr1', ventileDe: 'bqe6', banqueTx: 'e6' });
    S.depenses = S.depenses.filter(d => !d.banqueTx).concat([
      dep('p1', 855.36, '2026-10-20', 'Honoraires (comptable, notaire, avocat…)', 'VIR COMPTA 2026', { bienId: bi, factureId: 'f1', notes: [{ qui: 'Théo', le: '2026-10-21', txt: 'compta 2026' }] }),
      dep('e1', 855.36, '2026-10-20', 'Autre', 'VIR COMPTA 2026'),
      dep('p2', 253.43, '2026-11-06', 'Échéance de prêt (capital + intérêts, à ventiler)', 'ECH PRET CAP+IN 04700 588532 03'),
      dep('e2', 253.43, '2026-11-06', 'Échéance de prêt (capital + intérêts, à ventiler)', 'ECH PRET CAP+IN 04700 588532 03'),
      dep('p3', 253.43, '2026-11-06', 'Échéance de prêt (capital + intérêts, à ventiler)', 'ECH PRET CAP+IN 04700 588532 04'),
      dep('e3', 253.43, '2026-11-06', 'Échéance de prêt (capital + intérêts, à ventiler)', 'ECH PRET CAP+IN 04700 588532 04'),
      dep('e4', 24.69, '2026-12-03', 'Assurance propriétaire (PNO)', 'ASSURANCE PROPRIETAIRE NON OCCU · RMS26335140938622UI'),
      dep('e5', 24.69, '2026-12-03', 'Assurance propriétaire (PNO)', 'ASSURANCE PROPRIETAIRE NON OCCU · RMS26335140938622UI'),
      // échéance de la banque en direct déjà découpée (intérêts, capital, assurance) + la même vue par Pennylane, pas découpée
      ven('i', "Intérêts d'emprunt", 900), ven('c', 'Remboursement capital emprunt', 600.81), ven('a', 'Assurance emprunteur', 40),
      dep('p6', 1540.81, '2026-11-15', "Intérêts d'emprunt", 'ECH PRET INT 04700 588532 01')]);
    BANQUE = window.__BQ; save();
    view.comptaOnglet = 'depenses'; location.hash = 'compta'; render();
    const L = doublonsDepenses();
    return { n: L.length, paires: L.map(x => [x.garde.tx, x.autre.tx].sort().join('-')).sort(), garde: L.map(x => x.garde.tx).sort(), tache: (taches().find(t => /^dbl-dep-/.test(t.key)) || {}).t };
  });
  await p.waitForTimeout(300);
  ok(`4 paires trouvées : p1-e1, p2-e2, p3-e3 (pas 03 avec 04), p6-e6 ; jamais e4-e5 (même source) (${r.paires.join(' ')})`, r.n === 4 && r.paires.join(' ') === 'e1-p1 e2-p2 e3-p3 e6-p6');
  ok(`la plus complète est gardée : p1 (facture), e6 (découpée) (${r.garde.join(',')})`, r.garde.includes('p1') && r.garde.includes('e6'));
  ok(`À faire : "${r.tache}"`, /4 dépenses comptées 2 fois \(2.903,03.€ en trop\)/.test(r.tache || ''));
  const carte = p.locator('#doublons-dep');
  ok('la carte "4 dépenses comptées 2 fois" est en haut des Dépenses', await carte.isVisible() && /4 dépenses comptées 2 fois/.test(await carte.innerText()));
  ok('boutons qui se comprennent seuls : "Tout fusionner (4)", "Fusionner", "Pas un doublon", et un "Pourquoi ?" replié', await carte.locator('button', { hasText: 'Tout fusionner (4)' }).isVisible() && await carte.locator('button', { hasText: /^Fusionner$/ }).count() === 4 && await carte.locator('button', { hasText: 'Pas un doublon' }).count() === 4 && await carte.locator('details summary', { hasText: 'Pourquoi ?' }).count() === 1 && !(await carte.locator('details').evaluate(d => d.open)));
  const deborde = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); ok('pas de débordement à 390 px', !deborde);
  await carte.screenshot({ path: OUT + '/carte.png' });
  // Fusionner la paire des honoraires (bouton de la ligne)
  const li = carte.locator('li', { hasText: 'COMPTA' }); await li.locator('button', { hasText: /^Fusionner$/ }).click(); await p.waitForTimeout(300);
  r = await p.evaluate(() => { const d = S.depenses.filter(x => x.montant === 855.36); return { n: d.length, d: d[0], reste: doublonsDepenses().length }; });
  ok(`Fusionner : une seule dépense de 855,36 €, la complète (Honoraires, logement, facture, commentaire) avec l'autre numéro (${JSON.stringify(r.d)})`, r.n === 1 && r.d.id === 'bqp1' && r.d.factureId === 'f1' && r.d.bienId && /Honoraires/.test(r.d.categorie) && r.d.txAutre === 'e1' && r.d.notes.length === 1 && r.reste === 3);
  ok('la carte passe à 3', /3 dépenses comptées 2 fois/.test(await carte.innerText()));
  // Annuler
  ok('bouton "Annuler" dans le message', await p.locator('#toast .toast-undo').isVisible());
  await p.locator('#toast .toast-undo').click(); await p.waitForTimeout(300);
  r = await p.evaluate(() => ({ n: S.depenses.filter(x => x.montant === 855.36).length, reste: doublonsDepenses().length, autre: (S.depenses.find(x => x.id === 'bqp1') || {}).txAutre }));
  ok('Annuler : les deux dépenses reviennent, 4 doublons proposés', r.n === 2 && r.reste === 4 && !r.autre);
  // Pas un doublon (p2-e2), puis Annuler
  await p.evaluate(() => { const x = doublonsDepenses().find(d => /e2/.test(d.cle)); pasDoublonDep(x.cle); }); await p.waitForTimeout(200);
  ok('"Pas un doublon" : la paire n\'est plus proposée (3 restent), rien supprimé', await p.evaluate(() => doublonsDepenses().length === 3 && S.depenses.filter(x => x.montant === 253.43).length === 4));
  await p.locator('#toast .toast-undo').click(); await p.waitForTimeout(300);
  ok('Annuler le "Pas un doublon" : 4 à nouveau', await p.evaluate(() => doublonsDepenses().length === 4));
  // Tout fusionner
  await carte.locator('button', { hasText: 'Tout fusionner (4)' }).click(); await p.waitForTimeout(400);
  r = await p.evaluate(() => {
    const ids = S.depenses.filter(d => d.banqueTx).map(d => d.id).sort();
    const ven = S.depenses.filter(d => d.ventileDe === 'bqe6'), grp = {}; S.depenses.filter(d => d.ventileDe).forEach(d => (grp[d.ventileDe] = grp[d.ventileDe] || []).push(d));
    const orphelin = Object.values(grp).some(L => !L.some(d => /Intérêts/.test(d.categorie)));
    return { ids, ven: ven.map(d => [d.categorie, d.montant, d.pretId, d.txAutre]), tot: r2(ven.reduce((s, d) => s + d.montant, 0)), orphelin, reste: doublonsDepenses().length,
      prop: propositionsVentilation().length, ac: sortiesAClasser(2026).map(o => o.tx_id).sort(), carte: !!document.getElementById('doublons-dep'), tache: taches().some(t => /^dbl-dep-/.test(t.key)),
      t253: S.depenses.filter(x => x.montant === 253.43).map(d => d.banqueTx + '+' + d.txAutre).sort() };
  });
  ok(`Tout fusionner : il reste p1, e2/p2, e3/p3 (une de chaque), e4 et e5 (les deux vraies), les 3 morceaux de e6 (${r.ids.join(',')})`, r.ids.length === 8 && r.ids.includes('bqp1') && r.ids.includes('bqe4') && r.ids.includes('bqe5') && !r.ids.includes('bqp6') && !r.ids.includes('bqe1') && r.t253.length === 2);
  ok(`échéances 03 et 04 : chacune garde son propre jumeau (${r.t253.join(' ')})`, r.t253.join(' ') === 'e2+p2 e3+p3');
  ok(`ventilation préservée : intérêts 900 + capital 600,81 + assurance 40 = 1 540,81 €, prêt relié, numéro Pennylane rangé (${JSON.stringify(r.ven)})`, r.ven.length === 3 && r.tot === 1540.81 && r.ven.every(v => v[2] === 'pr1' && v[3] === 'p6'));
  ok('aucun morceau de ventilation orphelin, rien de re-proposé à ventiler', !r.orphelin && r.prop === 0);
  ok(`plus aucun doublon, la carte et la tâche disparaissent (${r.reste})`, r.reste === 0 && !r.carte && !r.tache);
  ok(`à classer : seulement e7 et e8 (pas encore rangées), rien de ce qui vient d'être fusionné (${r.ac.join(',')})`, r.ac.join(',') === 'e7,e8');
  ok('enregistré (save) : la copie gardée contient le résultat', await p.evaluate(() => { const v = Object.values(window.__store).find(x => x && Array.isArray(x.depenses)); return !v || v.depenses.filter(d => d.banqueTx).length === 8; }));
  // Annuler "Tout fusionner"
  ok('Annuler après "Tout fusionner" : tout revient', await (async () => { await p.locator('#toast .toast-undo').click(); await p.waitForTimeout(300); return p.evaluate(() => doublonsDepenses().length === 4 && S.depenses.filter(d => d.banqueTx).length === 12); })());

  // ---------- 2b. Corrections du 23/12 : texte de la carte, ligne d'amortissement reportée, mois clôturé ----------
  r = await p.evaluate(() => {
    view.comptaOnglet = 'depenses'; location.hash = 'compta'; render(); const carte = (document.getElementById('doublons-dep') || {}).innerText || '';
    const tache = (taches().find(t => /comptées? 2 fois/.test(t.t)) || {}).d || '';
    const x = doublonsDepenses().find(y => y.garde.deps.length === 1), idR = x.autre.deps[0].id, idG = x.garde.deps[0].id;
    S.immos = [{ id: 'im1', depId: idR, bienId: '', nature: 'travaux', libelle: 'Travaux', valeur: 100, date: x.garde.date, duree: 10 }];
    fusionnerDep(x.cle); const im = S.immos[0].depId === idG && !S.depenses.some(d => d.id === idR);
    // mois clôturé : rien de fusionné, et le message ne dit pas "fusionné"
    S.sci.cloture = '2026-10'; save(); const n0 = doublonsDepenses().length, ferme = doublonsDepenses().find(y => y.garde.date <= '2026-10-31');
    let t1 = ''; if (ferme) { fusionnerDep(ferme.cle); t1 = document.getElementById('toast').innerText; }
    const n1 = doublonsDepenses().length; fusionnerTousDep(); const t2 = document.getElementById('toast').innerText, n2 = doublonsDepenses().length;
    S.sci.cloture = ''; save();
    return { carte: /ta banque et Pennylane montrent/.test(carte), tache, im, ferme: !!ferme, t1, n0, n1, t2, n2 };
  });
  ok(`carte et tâche nomment les vraies sources ("${r.tache}")`, r.carte && /^Ta banque et Pennylane montrent/.test(r.tache));
  ok('ligne d\'amortissement de la dépense retirée reportée sur la dépense gardée', r.im);
  ok(`mois clôturé : rien de fusionné, message "${r.t1.replace(/\n/g, ' ')}" (${r.n0} → ${r.n1})`, r.ferme && r.n1 === r.n0 && /pas fusionné/.test(r.t1) && !/✓/.test(r.t1));
  ok(`"Tout fusionner" laisse le mois clôturé : "${r.t2.replace(/\n/g, ' ')}" (reste ${r.n2})`, r.n2 === 1 && /1 dans un mois clôturé, pas touché/.test(r.t2));

  // ---------- 3. Pas de banque chargée (sources inconnues) : rien n'est proposé ----------
  r = await p.evaluate(() => { BANQUE = { etat: 'vide', ops: [], comptes: [], lien: null }; return doublonsDepenses().length; });
  ok('sans la banque (sources inconnues) : rien proposé, on ne devine pas', r === 0);

  ok('aucune erreur JS ' + errs.join(' | '), !errs.length);
  await b.close(); console.log(KO ? `\n${KO} KO` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
