// Assistant "là où ça fait sens" (18/12), mode local (FAKE de test2), fnIA simulée :
// petite entrée "💬 Une question sur … ?" + 2 questions toutes prêtes sur la fiche locataire, la fiche logement, Compta (résumé) et À faire,
// seulement si peutQuestion() ; placée en bas (après les actions) ; le contexte envoyé contient la page et l'id ;
// recherche "qui me doit ?" → "Demander à l'assistant" en tête ; "Rien trouvé" → bouton assistant ; questions épuisées → message + suite ;
// pas de débordement à 390 et 360 px ; aucune erreur JS.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route(/accounts\.google\.com|unpkg|jsdelivr|cdnjs|geopf|insee/, r => r.abort());
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(700);
  await p.evaluate(() => { S = demo(); save(); render(); }); await p.waitForTimeout(300);
  const att = ms => p.waitForTimeout(ms || 350);
  const ids = await p.evaluate(() => ({ bail: (S.baux.find(b => detteBail(b) > 0) || S.baux.find(b => isActive(b))).id, bien: S.biens.find(x => !x.immeuble).id }));
  const PAGES = [['#bail-' + ids.bail, 'bail'], ['#bien-' + ids.bien, 'bien'], ['#compta', 'compta'], ['#afaire', 'afaire']];
  const aller = async h => { await p.evaluate(h => { closeOverlay && !document.getElementById('overlay').hidden && closeOverlay(); view.comptaOnglet = 'resume'; location.hash = h; }, h); await att(500); };
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

  // 1. Sans droit à l'assistant (mode local, pas connecté) : rien
  for (const [h] of PAGES) { await aller(h); t(!(await p.locator('.q-ici').count()), `${h} : pas d'entrée assistant quand peutQuestion() est faux`); }

  // 2. Propriétaire connecté (simulé) : l'entrée apparaît
  await p.evaluate(() => {
    const ch = () => new Proxy(function () {}, { get: (o, k) => k === 'then' ? (res => res({ data: [], error: null })) : ch(), apply: () => ch() });
    MCP = null; SB = ch(); SB_USER = { id: 'u1' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }] };
    window.__mode = 'ok'; window.__envois = [];
    window.fnIA = async c => { window.__envoye = c; window.__envois.push(c);
      if (window.__mode === 'jour') { IA.credits = { q_restantes: 0 }; const e = new Error("Tu as posé tes 5 questions d'aujourd'hui. Reviens demain."); e.raison = 'jour'; throw e; }
      return { reponse: 'Réponse simulée.', boutons: [{ texte: 'Voir À faire', page: 'afaire' }] }; };
  });
  t(await p.evaluate(() => peutQuestion()), 'peutQuestion() vrai (propriétaire simulé)');
  for (const [h, pg] of PAGES) {
    await aller(h);
    const r = await p.evaluate(() => { const q = document.querySelector('.q-ici'); if (!q) return null;
      const top = q.getBoundingClientRect().top + scrollY, prim = [...document.querySelectorAll('#app button.primary')].filter(x => !q.contains(x) && x.offsetParent)[0];
      return { chips: [...q.querySelectorAll('.chip')].map(x => x.innerText.trim()), titre: q.querySelector('.pose-q').innerText.trim(), apres: !prim || prim.getBoundingClientRect().top + scrollY < top,
        petits: [...q.querySelectorAll('button')].filter(x => x.getBoundingClientRect().height < 44).length };
    });
    t(r && r.chips.length === 2 && /^💬?\s*Une question sur .+ \?$/.test(r.titre), `${h} : "${r && r.titre}" + ${r && r.chips.join(' | ')}`);
    t(r && r.apres, `${h} : l'entrée est sous les actions importantes`);
    t(r && !r.petits, `${h} : boutons de l'entrée ≥ 44 px`);
    t(!(await deborde()), `${h} : rien ne dépasse à 390 px`);
    // une question toute prête part avec le contexte de la page
    await p.locator('.q-ici .chip').first().click(); await att(500);
    const e = await p.evaluate(() => { const c = window.__envoye || {}, d = (c.contexte || {}).question_posee_depuis || {}, j = JSON.stringify(c.contexte || {});
      return { action: c.action, q: c.question, page: d.page || '', id: d.locataire_id || d.logement_id || '', annee: d.annee, cles: Object.keys(c.contexte || {})[0], taille: j.length, iban: /iban|FR76/i.test(j),
        rep: (document.querySelector('.q-rep') || {}).innerText || '', titre: (document.querySelector('.modal h2, .modal .mh h2, #mtitle') || {}).innerText || '' }; });
    t(e.action === 'question' && e.cles === 'question_posee_depuis', `${pg} : contexte envoyé, la page en premier (${e.page})`);
    if (pg === 'bail') t(e.id === ids.bail && /locataire/.test(e.page), 'bail : contexte = id du locataire');
    if (pg === 'bien') t(e.id === ids.bien && /logement/.test(e.page), 'bien : contexte = id du logement');
    if (pg === 'compta') t(e.annee > 2000 && /compta/.test(e.page), `compta : contexte = année ${e.annee}`);
    if (pg === 'afaire') t(/faire/i.test(e.page), 'afaire : contexte = liste À faire');
    t(e.taille < 60000 && !e.iban, `${pg} : contexte de ${e.taille} caractères, sans IBAN`);
    t(/Réponse simulée/.test(e.rep), `${pg} : la réponse s'affiche dans la fenêtre`);
    await p.evaluate(() => closeOverlay()); await att(200);
  }
  // SCI à l'IS : la compta envoie résultat, impôt, déficits, amortissements
  const is = await p.evaluate(() => { const r0 = S.sci.regime; S.sci.regime = 'IS'; MEMO = null; try { return contexteQuestion({ page: 'compta', annee: TODAY.getFullYear() }).question_posee_depuis; } finally { S.sci.regime = r0; } });
  t(is && is.compte_de_resultat && is.impot_sur_les_societes && 'impot_estime' in is.impot_sur_les_societes && 'deficits_restant_a_reporter' in is.impot_sur_les_societes && 'amortissements_de_l_annee' in is.compte_de_resultat, 'compta IS : résultat, impôt estimé, déficits, amortissements dans le contexte');
  // le bouton "Une question sur …" ouvre la fenêtre avec les questions de la page
  await aller('#bien-' + ids.bien); await p.click('.q-ici .pose-q'); await att(400);
  t(await p.evaluate(() => [...document.querySelectorAll('#overlay .q-ex .chip')].some(x => /rentable/.test(x.innerText)) && !document.querySelector('.q-moi')), 'fiche logement : "Une question sur…" ouvre la fenêtre avec ses questions, sans rien envoyer');
  await p.evaluate(() => closeOverlay()); await att(200);
  // l'accueil reste général (pas de contexte de page)
  await p.evaluate(() => poserQuestion('Combien j\'ai encaissé cette année ?')); await att(400);
  t(await p.evaluate(() => !('question_posee_depuis' in window.__envoye.contexte)), 'accueil : pas de page dans le contexte');
  await p.evaluate(() => closeOverlay()); await att(200);

  // 3. Recherche
  await p.evaluate(() => ouvrirRecherche()); await att(); await p.fill('#srq', 'qui me doit ?'); await p.evaluate(() => majRecherche()); await att(200);
  const s1 = await p.evaluate(() => (document.querySelector('#srres li') || {}).innerText || '');
  t(/Demander à l'assistant/.test(s1) && /qui me doit \?/.test(s1), `recherche "qui me doit ?" : en tête "${s1.replace(/\n/g, ' ')}"`);
  await p.press('#srq', 'Enter'); await att(500);
  t(await p.evaluate(() => window.__envoye.question === 'qui me doit ?' && /qui me doit/.test(document.querySelector('.q-moi').innerText)), 'Entrée : la question part à l\'assistant');
  await p.evaluate(() => closeOverlay()); await att(200);
  await p.evaluate(() => ouvrirRecherche()); await att(); await p.fill('#srq', 'combien pour Agon'); await p.evaluate(() => majRecherche()); await att(200);
  t(/Demander à l'assistant/.test(await p.evaluate(() => (document.querySelector('#srres li') || {}).innerText || '')), 'recherche "combien …" (sans ?) : assistant en tête');
  await p.fill('#srq', 'Lucas'); await p.evaluate(() => majRecherche()); await att(200);
  t(!/Demander à l'assistant/.test(await p.evaluate(() => document.getElementById('srres').innerText)), 'recherche "Lucas" : pas d\'assistant (pas une question, on trouve le locataire)');
  await p.fill('#srq', 'zzzzqq'); await p.evaluate(() => majRecherche()); await att(200);
  t(await p.locator('.sr-suite .sr-ia').count() === 1, '"Rien trouvé" : bouton "Demander à l\'assistant"');
  await p.click('.sr-suite .sr-ia'); await att(500);
  t(await p.evaluate(() => window.__envoye.question === 'zzzzqq' && document.getElementById('focus').hidden), '"Rien trouvé" : le bouton pose la question');
  await p.evaluate(() => closeOverlay()); await att(200);

  // 4. Questions épuisées : message clair + la suite en un geste
  await p.evaluate(() => { window.__mode = 'jour'; }); await aller('#afaire'); await p.locator('.q-ici .chip').first().click(); await att(500);
  const bl = await p.evaluate(() => ({ msg: (document.querySelector('#q_rep .gros-msg') || {}).innerText || '', btn: [...document.querySelectorAll('#q_rep button')].map(x => x.innerText.trim()) }));
  t(/5 questions/.test(bl.msg) && bl.btn.some(x => /Voir ce qu'il y a à faire/.test(x)), `épuisé : "${bl.msg.split('\n')[0]}" + ${bl.btn.join(' · ')}`);
  await p.evaluate(() => closeOverlay()); await att(200);
  await p.evaluate(() => poserQuestion()); await att(300);
  t(await p.evaluate(() => !!document.querySelector('#q_rep .gros-msg')), 'épuisé : dit dès l\'ouverture de la fenêtre');
  await p.click('#q_rep button.primary'); await att(400);
  t(await p.evaluate(() => location.hash === '#afaire' && document.getElementById('overlay').hidden), 'épuisé : "Voir ce qu\'il y a à faire" y mène');

  // 5. 360 px
  await p.setViewportSize({ width: 360, height: 780 });
  for (const [h] of PAGES) { await aller(h); t(!(await deborde()) && await p.locator('.q-ici').count() === 1, `${h} : rien ne dépasse à 360 px`); }
  fs.mkdirSync(__dirname + '/shots133', { recursive: true });
  await aller('#bail-' + ids.bail); await p.evaluate(() => document.querySelector('.q-ici').scrollIntoView({ block: 'center' })); await att(200); await p.screenshot({ path: __dirname + '/shots133/bail-360.png' });

  t(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
