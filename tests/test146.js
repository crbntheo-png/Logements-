// Loyers (23/12) : ordures ménagères ("jamais" alors qu'il paie chaque mois, bail mobilité jamais régularisé, part payée par un colocataire, jamais la CAF),
// "Autre montant…" sur le mois à venir, "pourquoi" de la révision IRL dans le connecteur, bouton "Envoyer" après un échec, "Oui, il a payé" sur un mois clôturé — 390 × 844
const { chromium } = require('playwright');
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const OK = [], KO = [];
const ok = (msg, c) => (c ? OK : KO).push(msg);
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(FAKE);
  await p.route('**/jspdf.umd.min.js', r => r.fulfill({ path: __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js', contentType: 'application/javascript' }));
  await p.goto('file://' + require('path').join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => { S = demo(); save(); render(); }); await p.waitForTimeout(300);
  const toastTxt = () => p.evaluate(() => (document.getElementById('toast') || {}).textContent || '');

  // ---------- 1. "Jamais" sur un bail qui paie déjà la taxe chaque mois ----------
  let r = await p.evaluate(() => { const t = S.taxes[0], pt = t.parts.find(x => x.montant > 0), b = bail(pt.bailId); b.chargesMode = 'provision'; b.typeBail = 'vide'; b.charges = 38;
    b.teomMensuel = { depuis: (t.annee) + '-01', montant: 8 }; save(); return { t: t.id, b: b.id, an: t.annee }; });
  await p.evaluate(x => teomChoix(x.t, x.b), r); await p.waitForTimeout(150);
  ok('"Que faire ?" : pas d\'avertissement tant que "jamais" n\'est pas choisi', await p.isHidden('#tqJamaisMens'));
  await p.check('input[name=choix][value=jamais]'); await p.waitForTimeout(100);
  ok('"Que faire ?" : avertissement visible quand on choisit "jamais" (il paie déjà chaque mois)', await p.isVisible('#tqJamaisMens'));
  await p.click('#mform button.primary'); await p.waitForTimeout(1200);
  let tt = await toastTxt();
  ok(`message après "jamais" : il paie encore chaque mois + bouton (${tt})`, /paie encore/.test(tt) && /Les retirer de ses charges/.test(tt));
  await p.click('#toast button:has-text("Les retirer de ses charges")'); await p.waitForTimeout(200);
  const av = await p.evaluate(() => ({ motif: document.getElementById('f_motif') && document.getElementById('f_motif').value, ch: +document.querySelector('#mform [name=charges]').value, prec: document.querySelector('#mform [name=precision]').value }));
  const ch0 = await p.evaluate(x => loyerAt(bail(x.b), addM(CUR, 1)).ch, r);
  ok(`l'avenant proposé retire les 8 € des charges (${JSON.stringify(av)}, avant ${ch0})`, av.motif === 'charges' && Math.abs(av.ch - (ch0 - 8)) < 0.01 && /ordures/.test(av.prec));
  await p.click('#mform button.primary'); await p.waitForTimeout(300); await p.evaluate(() => { if (CURDOC) fermerDoc(); closeOverlay(); });
  const fin = await p.evaluate(x => { const b = bail(x.b); return { fin: b.teomMensuel.fin, enCours: teomMensEnCours(b), an: teomMensAn(b, x.an), apres: teomMensAn(b, +addM(CUR, 1).slice(0, 4) + 1) }; }, r);
  ok(`après l'avenant : ordures ménagères plus dans les charges dès le mois prochain (${JSON.stringify(fin)})`, fin.fin === await p.evaluate(() => addM(CUR, 1)) && !fin.enCours && fin.an === true);
  // par le formulaire du bail
  r = await p.evaluate(() => { const b = S.baux.find(x => isActive(x) && x.typeBail !== 'mobilite' && !x.teomMensuel); delete b.sansTeom; b.teomMensuel = { depuis: '2026-01', montant: 5 }; save(); return b.id; });
  await p.evaluate(id => editBail(id), r); await p.waitForTimeout(200);
  await p.evaluate(() => { const d = document.querySelector('#mform .plus-infos'); if (d) d.open = true; });
  await p.check('input[name=sansTeom]'); await p.click('#mform button.primary'); await p.waitForTimeout(1200);
  tt = await toastTxt();
  ok(`formulaire du bail : même avertissement (${tt})`, /paie encore/.test(tt));
  // pas d'avertissement sans mensualisation
  r = await p.evaluate(() => { const b = S.baux.find(x => isActive(x) && x.typeBail !== 'mobilite' && !x.teomMensuel && !x.sansTeom); return b && b.id; });
  if (r) { await p.evaluate(id => { toast(''); teomJamaisBail(id, true); }, r); await p.waitForTimeout(1200); tt = await toastTxt(); ok(`sans mensualisation : pas d'avertissement (${tt})`, !/paie encore/.test(tt)); }

  // ---------- 2. Bail mobilité : jamais de régularisation ----------
  r = await p.evaluate(() => { const b = S.baux.find(x => isActive(x)); b.typeBail = 'mobilite'; b.chargesMode = 'provision'; b.charges = 40; save();
    const yy = TODAY.getFullYear() - 1; b.dateEntree = yy + '-01-01';
    const tache = taches().some(t => t.key === 'regul-' + b.id + '-' + yy);
    regulTous(yy); const liste = document.getElementById('overlay').innerText; closeOverlay(); regulCharges(b.id, yy); const ouvert = !document.getElementById('overlay').hidden && /Charges r[ée]elles/.test(document.getElementById('overlay').innerText); closeOverlay();
    const e = echeance(b, CUR); const lm = e ? lignesMontants(e) : '';
    return { tache, dansListe: liste.includes(b.nom), ouvert, forfait: /Forfait de charges/.test(lm), nom: b.nom }; });
  ok(`bail mobilité en "provision" : pas de tâche de régularisation (${r.tache})`, !r.tache);
  ok(`"Régulariser les charges" ne le propose plus (${r.dansListe})`, !r.dansListe);
  ok(`le décompte ne s'ouvre pas pour lui (${r.ouvert})`, !r.ouvert);
  ok(`quittance / avis : "Forfait de charges" (${r.forfait})`, r.forfait);
  await p.evaluate(() => { S = demo(); save(); render(); });

  // ---------- 3. Part d'ordures ménagères payée par un colocataire, jamais par la CAF ----------
  r = await p.evaluate(() => { const bi = S.biens[0], an = TODAY.getFullYear(); S.baux = S.baux.filter(x => x.bienId !== bi.id); S.taxes = []; S.depenses = S.depenses.filter(d => !d.taxeId);
    S.baux.forEach(x => x.nom = x.nom.replace(/LEROUX|BERNARD/gi, 'Autre'));
    const c = { id: 'coloc', bienId: bi.id, nom: 'Paul LEROUX', colocataires: 'Julie BERNARD', typeBail: 'meuble', dateEntree: an + '-01-01', suiviDepuis: CUR, loyerHC: 600, charges: 40, chargesMode: 'forfait', jourPaiement: 5, revisable: true, revisions: [] };
    S.baux.push(c); enregistrerTaxe(bi.id, an, 800, 120); const t = taxeDe(bi.id, an), pt = t.parts.find(x => x.bailId === 'coloc');
    const d = iso(addDays(TODAY, -2));
    const E = [['k1', d, pt.montant, 'VIR INST JULIE BERNARD'], ['caf1', d, pt.montant, 'VIR CAF DE LA MANCHE LEROUX'], ['z1', d, pt.montant, 'VIR INST INCONNU DUPONT']];
    const ops = E.map(([tx_id, date, montant, libelle]) => ({ tx_id, date, montant, libelle, source: 'enablebanking' }));
    BANQUE = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [], opsTous: ops, ops };
    save(); return { t: t.id, m: pt.montant }; });
  await p.evaluate(x => teomPaye(x.t, 'coloc'), r); await p.waitForTimeout(400);
  let e3 = await p.evaluate(x => { const pt = S.taxes[0].parts.find(y => y.bailId === 'coloc'); return { tx: pt.banqueTx || null }; }, r);
  ok(`"Il a payé" : relié tout seul au virement de la colocataire Julie BERNARD, pas à celui de la CAF (${e3.tx})`, e3.tx === 'k1');
  // annuler le lien, cacher le virement de la colocataire : rien de sûr → lien proposé à la main, CAF jamais proposée
  r = await p.evaluate(x => { const t = S.taxes[0], pt = t.parts.find(y => y.bailId === 'coloc'); delete pt.banqueTx; delete pt.txAutre; delete pt.payeLe;
    BANQUE.ops = BANQUE.ops.filter(o => o.tx_id !== 'k1'); BANQUE.opsTous = BANQUE.ops; save(); return x; }, r);
  await p.evaluate(x => teomPaye(x.t, 'coloc'), r); await p.waitForTimeout(1500);
  e3 = await p.evaluate(() => { const pt = S.taxes[0].parts.find(y => y.bailId === 'coloc'); return { tx: pt.banqueTx || null, poss: virementsPossiblesPart(pt).map(x => x.o.tx_id) }; });
  tt = await toastTxt();
  ok(`virement d'un inconnu : pas relié tout seul (${e3.tx}) ; la CAF n'est jamais proposée (${e3.poss})`, !e3.tx && e3.poss.join() === 'z1');
  ok(`message avec "Choisir le virement" (${tt})`, /Choisir le virement/.test(tt));
  await p.click('#toast button:has-text("Choisir le virement")'); await p.waitForTimeout(250);
  ok('la liste des virements s\'ouvre', await p.isVisible('text=C\'est celui-là'));
  await p.screenshot({ path: __dirname + '/shots146-lien.png' });
  await p.click('button:has-text("C\'est celui-là")'); await p.waitForTimeout(300);
  e3 = await p.evaluate(() => { const pt = S.taxes[0].parts.find(y => y.bailId === 'coloc'); return { tx: pt.banqueTx || null, a: entreesAClasser(TODAY.getFullYear()).map(o => o.tx_id) }; });
  ok(`relié à la main (${e3.tx}), plus "à classer" (${e3.a})`, e3.tx === 'z1' && !e3.a.includes('z1'));
  // la CAF n'est jamais rattachée à une part, même par rapprocherBanque
  r = await p.evaluate(() => { const t = S.taxes[0], pt = t.parts.find(y => y.bailId === 'coloc'); delete pt.banqueTx; rapprocherBanque(); return pt.banqueTx || null; });
  ok(`rapprochement : la part n'est pas reliée au virement de la CAF (${r})`, r !== 'caf1');
  await p.evaluate(() => { BANQUE = { etat: '', ops: [], opsTous: [] }; S = demo(); save(); render(); });

  // ---------- 4. Mois à venir : "Autre montant…" à côté de "Payé d'avance" ----------
  r = await p.evaluate(() => { const b = S.baux.find(x => isActive(x) && !x.caf); const m = addM(CUR, 1); const e = echeance(b, m); return { id: b.id, m, h: actionsEcheance(e) }; });
  ok(`mois à venir : "Payé d'avance" et "Autre montant…", pas de "A payé" (${r.h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')})`, /Payé d'avance/.test(r.h) && /Autre montant…/.test(r.h) && !/>A payé</.test(r.h));
  await p.evaluate(x => saisirPaiement(x.id, x.m), r); await p.waitForTimeout(150);
  await p.fill('#mform [name=montant]', '100'); await p.click('#mform button.primary'); await p.waitForTimeout(200);
  ok('100 € notés sur le mois à venir', await p.evaluate(x => S.paiements.some(q => q.bailId === x.id && q.mois === x.m && q.montant === 100), r));
  // date dans une période clôturée : refus clair, rien d'enregistré
  r = await p.evaluate(x => { S.sci.cloture = addM(CUR, -2); save(); saisirPaiement(x.id, x.m); return x; }, r); await p.waitForTimeout(150);
  await p.fill('#mform [name=date]', await p.evaluate(() => addM(CUR, -2) + '-10')); await p.fill('#mform [name=montant]', '50'); await p.click('#mform button.primary'); await p.waitForTimeout(200);
  tt = await toastTxt();
  ok(`date dans un mois clôturé : refus clair (${tt}), formulaire encore ouvert`, /clôturée/.test(tt) && await p.isVisible('#mform') && !(await p.evaluate(x => S.paiements.some(q => q.bailId === x.id && q.montant === 50), r)));
  await p.evaluate(() => { closeOverlay(); S.sci.cloture = ''; save(); });

  // ---------- 5. "Oui, il a payé" sur un mois devenu clôturé ----------
  r = await p.evaluate(() => { const b = S.baux.find(x => isActive(x) && !x.caf && !x.plan); const m = addM(CUR, -1); b.moisAConfirmer = m; b.suiviDepuis = addM(m, 1);
    S.paiements = S.paiements.filter(q => !(q.bailId === b.id && q.mois === m)); save(); S.sci.cloture = m; save(); const e = echeanceAConfirmer(b); return { id: b.id, m, du: e && e.du }; });
  await p.evaluate(x => reponseMois(x.id, true), r); await p.waitForTimeout(300);
  let e5 = await p.evaluate(x => { const b = bail(x.id), e = echeance(b, x.m), q = S.paiements.filter(y => y.bailId === x.id && y.mois === x.m); return { statut: e.statut, dates: q.map(y => y.date), ouvert: premierJourOuvert(), suivi: b.suiviDepuis, refus: lireRefus().length }; }, r);
  tt = await toastTxt();
  ok(`mois clôturé : paiement noté au 1er jour ouvert (${e5.dates} / ${e5.ouvert}), mois payé (${e5.statut}), pas en retard`, e5.dates.length === 1 && e5.dates[0] === e5.ouvert && e5.statut === 'paye');
  ok(`message clair (${tt})`, /période clôturée/.test(tt));
  // mois ouvert : daté à l'échéance, comme avant
  r = await p.evaluate(() => { S.sci.cloture = ''; const b = S.baux.find(x => isActive(x) && !x.caf && !x.plan); const m = addM(CUR, -1); b.moisAConfirmer = m; b.suiviDepuis = addM(m, 1);
    S.paiements = S.paiements.filter(q => !(q.bailId === b.id && q.mois === m)); save(); const e = echeanceAConfirmer(b); return { id: b.id, m, due: iso(e.dueDate) }; });
  await p.evaluate(x => reponseMois(x.id, true), r); await p.waitForTimeout(300);
  e5 = await p.evaluate(x => S.paiements.filter(y => y.bailId === x.id && y.mois === x.m).map(y => y.date), r);
  ok(`mois ouvert : daté à l'échéance comme avant (${e5} / ${r.due})`, e5.length === 1 && e5[0] === r.due);
  await p.evaluate(() => { S = demo(); save(); render(); });

  // ---------- 6. Connecteur : la révision IRL garde le calcul et la date limite ----------
  r = await p.evaluate(() => { const T = taches().filter(t => t.key.startsWith('rev-') && t.pq); if (!T.length) return null;
    const pq = sansHtml([].concat(T[0].pq).join(' ')); return { pq }; });
  if (r) {
    const src2 = fs.readFileSync(__dirname + '/../index.html', 'utf8');
    ok('connecteur : "pourquoi" ajouté aux tâches publiées', /pourquoi: sansHtml\(\[\]\.concat\(t\.pq\)/.test(src2));
    ok(`la révision a son calcul et sa date limite (${r.pq.slice(0, 120)}…)`, /×/.test(r.pq) && /Possible jusqu'au/.test(r.pq));
  } else ok('pas de révision prête dans la démo : vérif du connecteur sautée', true);

  // ---------- 7. Fenêtre document "haut" : après un échec, le bouton redit "Envoyer" ----------
  r = await p.evaluate(async () => { GMAIL = { adresse: 'moi@test.fr' }; const b = S.baux.find(x => isActive(x)); const e = echeance(b, CUR);
    envoyerMail = async () => false; showDoc('<p>x</p>', { titre: 'Relance', haut: true, to: 'a@b.fr', bailId: b.id, email: { objet: 'o', corps: 'c' } });
    const avant = document.querySelector('#dsend span').textContent; document.getElementById('dsend').click(); document.getElementById('confOui').click(); await new Promise(r => setTimeout(r, 100));
    return { avant, apres: document.querySelector('#dsend span').textContent, dis: document.getElementById('dsend').disabled }; }).catch(e => ({ err: String(e) }));
  ok(`bouton "Envoyer" → échec → "Envoyer" (${JSON.stringify(r)})`, r.avant === 'Envoyer' && r.apres === 'Envoyer' && !r.dis);

  console.log('OK', OK.length); OK.forEach(x => console.log('  ✓', x));
  console.log('KO', KO.length); KO.forEach(x => console.log('  ✗', x));
  console.log('ERRORS', errs);
  await b.close();
  process.exit(KO.length || errs.length ? 1 : 0);
})();
