// Virement relié à une part d'ordures ménagères (mode local, banque simulée) — cas réel GTP : virement de 598 € d'Antoine le 03/12/2026
// = loyer 500 € + sa part TEOM 2026. Liaison à "payée", virement pas reproposé, paiement de 500 € supprimé → 500 € de loyer seulement
// (pas 98 € d'avance), compta sans double comptage, contrôle "écart de X €", avance déjà créée → proposée (jamais retirée seule), 390 px.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const OUT = __dirname + '/shots126'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.route(/accounts\.google\.com\/gsi|unpkg|jsdelivr|cdnjs/, r => r.abort());
  await p.clock.install({ time: new Date(2026, 11, 11, 10) }); await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  // Mise en place : Antoine (500 € par mois, novembre payé), taxe 2026 de son logement (part calculée 97 €), la banque (2 sources)
  await p.evaluate(() => {
    window.prep = (o = {}) => {
      MCP = null; S = demo(); S.sci.forme = 'sci'; const bi = S.biens[0];
      S.baux = S.baux.filter(x => x.bienId !== bi.id); S.baux.forEach(x => x.nom = x.nom.replace(/Durand/i, 'Martin')); /* un seul DURAND */ S.taxes = []; S.depenses = S.depenses.filter(d => !d.taxeId); S.paiements = S.paiements.filter(x => S.baux.some(b => b.id === x.bailId));
      const ant = { id: 'antoine', bienId: bi.id, nom: 'Antoine DURAND', typeBail: 'vide', dateEntree: '2026-02-28', suiviDepuis: '2026-11', loyerHC: 470, charges: 30, chargesMode: 'provision', jourPaiement: 5, revisable: true, revisions: [] };
      S.baux.push(ant); S.paiements.push({ id: 'pnov', bailId: 'antoine', mois: '2026-11', montant: 500, date: '2026-11-04', mode: 'virement' });
      enregistrerTaxe(bi.id, 2026, 504.98, 115.33); const t = taxeDe(bi.id, 2026), pt = t.parts.find(x => x.bailId === 'antoine');
      if (o.part) pt.montant = o.part; if (o.payeLe) pt.payeLe = o.payeLe;
      if (o.lie500) S.paiements.push({ id: 'txe1-2026-12', bailId: 'antoine', mois: '2026-12', montant: 500, date: '2026-12-03', mode: 'virement', tx: 'e1', lot: 'txe1' });
      if (o.avance) S.paiements.push({ id: 'txe1-2027-01', bailId: 'antoine', mois: '2027-01', montant: 98, date: '2026-12-03', mode: 'virement', tx: 'e1', lot: 'txe1' });
      const E = [['e1', '2026-12-03', 598, 'VIR INST M. DURAND ANTOINE', 'enablebanking'], ['p1', '2026-12-03', 598, 'VIR INST M. DURAND ANTOINE', 'pennylane'], ['e0', '2026-11-04', 500, 'VIR INST M. DURAND ANTOINE', 'enablebanking']].concat(o.ops || []);
      const ops = E.map(([tx_id, date, montant, libelle, source]) => ({ tx_id, date, montant, libelle, source }));
      S.paiements.find(x => x.id === 'pnov').tx = 'e0';
      BANQUE = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [], opsTous: ops, ops: ops.filter(x => x.source === 'enablebanking') };
      save(); return { t, pt, bi };
    };
    window.etat = () => { const t = S.taxes[0], pt = t.parts.find(x => x.bailId === 'antoine'), pai = S.paiements.filter(x => x.bailId === 'antoine' && x.mois >= '2026-12').map(x => x.mois + ':' + x.montant).sort();
      const rec = recettes(2026)[t.bienId] || {}; return { banqueTx: pt.banqueTx || null, txAutre: pt.txAutre || null, montant: pt.montant, payeLe: pt.payeLe || null, pai,
        aClasser: entreesAClasser(2026).map(o => o.tx_id), etat: etatClassement(2026).e, reste: resteAVerifier('2026-12').join(' | '), debl: deblocagesBanque(2026).map(o => o.tx_id), rb: recettesBanque(2026).map(x => x.o.tx_id),
        recettes: Math.round(((rec.loyers || 0) + (rec.charges || 0)) * 100) / 100, ecarts: ecartsVirements().map(x => x.ecart) }; };
  });

  // ---------- 1. Données GTP telles quelles : paiement 500 relié, part 98 € payée le 03/12, pas reliée → reliée au chargement (saveAuto) ----------
  let r = await p.evaluate(() => { prep({ part: 98, payeLe: '2026-12-03', lie500: true }); const avant = etat(); window.__AUTO = []; const s0 = saveAuto; saveAuto = () => { window.__AUTO.push(1); s0(); };
    const sv = save; let nSave = 0; save = () => { if (!AUTO) nSave++; sv(); }; rapprocherBanque(); save = sv; saveAuto = s0; return { avant, apres: etat(), auto: window.__AUTO.length, nSave }; });
  ok(`avant : la part n'a pas de virement, pas d'écart (${JSON.stringify(r.avant.banqueTx)})`, !r.avant.banqueTx);
  ok(`au chargement, la part est reliée au virement e1 et à sa jumelle Pennylane p1 (${r.apres.banqueTx}/${r.apres.txAutre})`, r.apres.banqueTx === 'e1' && r.apres.txAutre === 'p1');
  ok(`écrit par saveAuto, jamais save (${r.auto} saveAuto, ${r.nSave} save)`, r.auto === 1 && r.nSave === 0);
  ok(`500 + 98 = 598, aucun écart signalé (${r.apres.ecarts})`, r.apres.ecarts.length === 0);
  ok(`paiements inchangés : 500 € en décembre, rien en janvier (${r.apres.pai})`, r.apres.pai.join(',') === '2026-12:500');
  ok(`compta : loyers + charges du logement = 500 (nov.) + 500 (déc.) + 98 (part) = 1 098 € (${r.apres.recettes})`, r.apres.recettes === 1098);

  // ---------- 2. Part calculée par l'appli : 97 € pour un virement de 598 € → reliée quand même, écart de 1 € signalé ----------
  r = await p.evaluate(() => { const { pt } = prep({ lie500: true }); const m = pt.montant; rapprocherBanque(); return { m, e: etat() }; });
  ok(`la part calculée vaut 97 € (${r.m})`, r.m === 97);
  // "Il a payé" (À faire / Faire le point) : 11/12, à 8 jours du virement
  r = await p.evaluate(() => { const { t } = prep({ lie500: true }); teomPaye(t.id, 'antoine'); return etat(); });
  ok(`"Il a payé" relie la part au virement du 03/12 (${r.banqueTx}, payée le ${r.payeLe})`, r.banqueTx === 'e1' && r.txAutre === 'p1' && r.payeLe === '2026-12-11');
  ok(`contrôle : écart de 1 € sur ce virement (${r.ecarts})`, r.ecarts.length === 1 && r.ecarts[0] === 1);
  ok(`le virement n'est plus proposé à classer ni "pas relié" (${r.aClasser} · ${r.etat} · "${r.reste}")`, !r.aClasser.includes('e1') && r.etat === 0 && !/pas reli/.test(r.reste));
  ok(`ni déblocage de prêt, ni loyer lu dans la banque (${r.debl} · ${r.rb})`, !r.debl.includes('e1') && !r.rb.includes('e1'));
  ok(`compta : la part comptée une seule fois : 500 + 500 + 97 = 1 097 € (${r.recettes})`, r.recettes === 1097);
  // la tâche, son texte, le bouton "Ouvrir"
  r = await p.evaluate(() => { const T = taches().filter(t => /^Écart de/.test(t.t)); return T.map(t => ({ t: t.t, d: t.d, a: t.acts.map(a => a[0] + '|' + a[1]).join(';'), bailId: t.bailId, done: t.done })); });
  ok(`tâche "Écart de 1,00 € sur le virement du 03/12" (${r.map(x => x.t + ' — ' + x.d).join(' / ')})`, r.length === 1 && /^Écart de 1(,00)?\s*€ sur le virement du 03\/12$/.test(r[0].t.replace(/ | /g, ' ')) && /598/.test(r[0].d) && /97/.test(r[0].d));
  ok(`bouton "Ouvrir" vers la fiche d'Antoine, et "C'est fait" (${r[0] && r[0].a})`, r[0] && /^Ouvrir\|go\('bail-antoine'\)/.test(r[0].a) && r[0].done);
  // par "Que faire ?" › "Il l'a déjà payée" avec une date
  r = await p.evaluate(async () => { const { t } = prep({ lie500: true }); teomChoix(t.id, 'antoine'); await new Promise(r => setTimeout(r, 100));
    document.querySelector('input[name=choix][value=paye]').click(); document.querySelector('#mform [name=payeLe]').value = '2026-12-04'; document.querySelector('#mform button.primary').click(); await new Promise(r => setTimeout(r, 200)); return etat(); });
  ok(`"Que faire ?" › "Il l'a déjà payée" le 04/12 : reliée aussi (${r.banqueTx}, ${r.payeLe})`, r.banqueTx === 'e1' && r.payeLe === '2026-12-04');
  // trop loin (plus de 12 jours) : pas reliée
  r = await p.evaluate(async () => { const { t } = prep({ lie500: true }); teomChoix(t.id, 'antoine'); await new Promise(r => setTimeout(r, 100));
    document.querySelector('input[name=choix][value=paye]').click(); document.querySelector('#mform [name=payeLe]').value = '2026-11-15'; document.querySelector('#mform button.primary').click(); await new Promise(r => setTimeout(r, 200)); return etat(); });
  ok(`payée le 15/11 (18 jours avant) : pas reliée (${r.banqueTx})`, !r.banqueTx);

  // ---------- 3. Le paiement de 500 € supprimé : il revient 500 € en loyer de décembre, PAS 98 € d'avance de janvier ----------
  for (const part of [98, 97]) {
    r = await p.evaluate(part => { prep({ part, payeLe: '2026-12-03', lie500: true }); rapprocherBanque(); const lie = etat().banqueTx;
      S.paiements = S.paiements.filter(x => x.id !== 'txe1-2026-12'); save(); const n = rapprocherBanque(); return { lie, n, e: etat() }; }, part);
    ok(`part ${part} € reliée, paiement supprimé → rapprochement : ${r.e.pai} (attendu 2026-12:500 seulement)`, r.lie === 'e1' && r.e.pai.join(',') === '2026-12:500');
    ok(`part ${part} € : compta 500 + 500 + ${part} = ${1000 + part} € (${r.e.recettes}), écart ${part === 98 ? 'aucun' : 'de 1 €'} (${r.e.ecarts})`, r.e.recettes === 1000 + part && r.e.ecarts.length === (part === 98 ? 0 : 1));
    // part payée mais pas encore reliée, virement relié à rien
    r = await p.evaluate(part => { prep({ part, payeLe: '2026-12-03' }); const n = rapprocherBanque(); return { n, e: etat() }; }, part);
    ok(`part ${part} € pas reliée + virement relié à rien → part reliée et ${r.e.pai} (pas d'avance)`, r.e.banqueTx === 'e1' && r.e.pai.join(',') === '2026-12:500');
  }
  // sans part payée : comportement d'avant (500 en décembre + 98 d'avance en janvier)
  r = await p.evaluate(() => { prep({ part: 98 }); rapprocherBanque(); return etat(); });
  ok(`sans part payée : comme avant, 500 en décembre + 98 en janvier (${r.pai})`, r.pai.join(',') === '2026-12:500,2027-01:98' && !r.banqueTx);
  // virement de la part seule (97 €) : reliée, pas mise en loyer
  r = await p.evaluate(() => { prep({ payeLe: '2026-12-08', lie500: true, ops: [['e9', '2026-12-08', 97, 'VIR INST M. DURAND ANTOINE TEOM', 'enablebanking']] }); BANQUE.opsTous = BANQUE.opsTous.filter(o => o.tx_id !== 'e1' && o.tx_id !== 'p1'); BANQUE.ops = BANQUE.ops.filter(o => o.tx_id !== 'e1');
    S.paiements = S.paiements.filter(x => x.tx !== 'e1'); S.paiements.push({ id: 'pdec', bailId: 'antoine', mois: '2026-12', montant: 500, date: '2026-12-03', mode: 'virement' }); rapprocherBanque(); return etat(); });
  ok(`virement de 97 € seul : relié à la part, pas mis en loyer (${r.banqueTx} · ${r.pai})`, r.banqueTx === 'e9' && r.pai.join(',') === '2026-12:500' && r.ecarts.length === 0);
  // faux positif (relecteur) : part de 490 € payée en espèces, puis le loyer de 500 € arrive : c'est le loyer, pas la part
  r = await p.evaluate(() => { prep({ part: 490, payeLe: '2026-12-05', ops: [['e6', '2026-12-08', 500, 'VIR INST M. DURAND ANTOINE', 'enablebanking']] }); BANQUE.opsTous = BANQUE.opsTous.filter(o => o.tx_id !== 'e1' && o.tx_id !== 'p1'); BANQUE.ops = BANQUE.ops.filter(o => o.tx_id !== 'e1');
    rapprocherBanque(); return etat(); });
  ok(`loyer de 500 € à 3 jours d'une part de 490 € payée : mis en loyer, pas pris pour la part (${r.banqueTx} · ${r.pai})`, !r.banqueTx && r.pai.join(',') === '2026-12:500');
  // deux virements possibles : rien relié
  r = await p.evaluate(() => { prep({ payeLe: '2026-12-05', ops: [['e8', '2026-12-07', 97, 'VIR INST M. DURAND ANTOINE', 'enablebanking'], ['e7', '2026-12-02', 97, 'VIR INST M. DURAND ANTOINE', 'enablebanking']], lie500: true }); relierPartsPayees(); return etat(); });
  ok(`deux virements de 97 € possibles : rien relié (${r.banqueTx})`, !r.banqueTx);

  // ---------- 4. Le virement a déjà fait 98 € d'avance : proposé, jamais retiré tout seul ----------
  r = await p.evaluate(async () => { const { t } = prep({ part: 98, lie500: true, avance: true }); rapprocherBanque(); const a0 = etat().pai; teomPaye(t.id, 'antoine'); const a1 = etat();
    await new Promise(r => setTimeout(r, 1400)); const msg = (document.getElementById('toast') || {}).innerText || ''; return { a0, a1, msg }; });
  ok(`"Il a payé" ne retire rien tout seul (${r.a1.pai}), part pas reliée`, r.a1.pai.join(',') === '2026-12:500,2027-01:98' && !r.a1.banqueTx);
  ok(`il propose : "${r.msg.replace(/\s+/g, ' ')}"`, /98.*d'avance de loyer : c'est sa part \?/.test(r.msg) && /Oui, c'est sa part/.test(r.msg));
  await p.click('#toast button:has-text("Oui, c\'est sa part")'); await p.waitForTimeout(200);
  r = await p.evaluate(() => etat());
  ok(`"Oui, c'est sa part" : avance retirée, part reliée, 500 € en décembre (${r.pai} · ${r.banqueTx})`, r.pai.join(',') === '2026-12:500' && r.banqueTx === 'e1' && r.recettes === 1098);

  // ---------- 5. Écran : téléphone 390 px, la tâche, Ouvrir, la liste de la banque ----------
  await p.evaluate(() => { prep({ lie500: true, part: 97, payeLe: '2026-12-03' }); rapprocherBanque(); SB = {}; SB_USER = { id: 'u1' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }] }; location.hash = 'afaire'; render(); });
  await p.waitForTimeout(400); await p.evaluate(() => document.querySelectorAll('#app details').forEach(d => d.open = true)); await p.waitForTimeout(200); await p.screenshot({ path: OUT + '/1-afaire.png', fullPage: true });
  const sw = () => p.evaluate(() => document.documentElement.scrollWidth);
  ok(`À faire : la tâche "Écart de 1 €" est là, pas de débordement (${await sw()} px)`, await p.evaluate(() => /Écart de 1/.test(document.getElementById('app').innerText)) && await sw() <= 390);
  await p.evaluate(() => { const t = [...document.querySelectorAll('#app .task')].find(x => /Écart de 1/.test(x.innerText)); [...t.querySelectorAll('button')].find(x => x.textContent.trim() === 'Ouvrir').click(); });
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/2-fiche.png', fullPage: true });
  ok(`"Ouvrir" mène à la fiche d'Antoine, qui montre l'écart (${await p.evaluate(() => location.hash)})`, await p.evaluate(() => location.hash === '#bail-antoine' && /Écart de 1/.test(document.getElementById('app').innerText)) && await sw() <= 390);
  await p.evaluate(() => { view.comptaOnglet = 'banque'; location.hash = 'compta'; render(); }); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/3-banque.png', fullPage: true });
  const lien = await p.evaluate(() => [...document.querySelectorAll('.lien')].map(x => x.innerText).join(' / '));
  ok(`liste de la banque : "${lien}"`, /Loyer \+ ordures ménagères Antoine/.test(lien) && await sw() <= 390);
  await p.evaluate(() => { SB = null; SB_USER = null; MEMBRES = null; });

  ok(`aucune erreur JS (${errs.join(' | ')})`, !errs.length);
  console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); await b.close(); process.exit(KO ? 1 : 0);
})();
