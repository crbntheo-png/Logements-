// Phobie administrative (25/12) : accueil "Une seule chose aujourd'hui" (une tâche, son temps, "Plus tard", "Je l'ai déjà fait",
// puis "C'est tout pour aujourd'hui 🎉"), ce qui coûte de l'argent reste visible, le reste replié ; mots officiels traduits
// (CFE, déclaration d'occupation, bénéficiaires effectifs, amortissements) ; pas de "en retard" rouge pour une démarche sans argent dû ;
// page À faire : "Par où commencer", groupes "D'abord / Ensuite / Quand tu as le temps". 390 px, mode local (FAKE de test2).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = __dirname + '/shots164'; fs.mkdirSync(out, { recursive: true });
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const JEU = () => { S = blank(); Object.assign(S.sci, { nom: 'SCI Réaliste', gerant: 'Théo Martin', siege: '1 place', email: 'p@test.fr', regime: 'IS', associes: [{ nom: 'Théo Martin', parts: 50 }, { nom: 'Gaëlle Martin', parts: 50 }] });
  const B = (id, nom, meuble) => ({ id, nom, type: 'Appartement', adresse: id + ' rue A', cp: '35000', ville: 'Rennes', surface: 40, pieces: 2, meuble: meuble ? 'meuble' : 'vide', dpe: 'D', annee: 1980 });
  S.biens.push(B('b1', 'Studio Gare'), B('b2', 'T2 Centre'), B('b3', 'T3 Parc'), B('b4', 'Meublé Port', 1), B('b5', 'Maison Bourg'));
  const base = { typeBail: 'vide', charges: '30', jourPaiement: '5', revisions: [], dateEntree: '2024-03-01', suiviDepuis: '2026-06', email: 'x@test.fr', assuranceFin: '' };
  S.baux.push({ ...base, id: 'l1', bienId: 'b1', nom: 'Steve Morel', loyerHC: '480' }, { ...base, id: 'l2', bienId: 'b2', nom: 'Anne Durand', loyerHC: '620', assuranceFin: '2027-09-30' }, { ...base, id: 'l3', bienId: 'b3', nom: 'Paul Leroy', loyerHC: '750' }, { ...base, id: 'l4', bienId: 'b4', nom: 'Léa Roux', loyerHC: '550', typeBail: 'meuble' }, { ...base, id: 'l5', bienId: 'b5', nom: 'Famille Petit', loyerHC: '950' });
  for (const m of ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']) S.baux.forEach(b => { if (b.id === 'l3' && m >= '2026-09') return; const e = echeance(b, m); if (e) S.paiements.push({ id: 'p' + b.id + m, bailId: b.id, mois: m, montant: e.du, date: m + '-05', mode: 'virement' }); });
  bail('l3').plan = { dette: 2340, mensualite: 200, debut: '2026-10', jusqua: '2026-12', cree: '2026-10-01' };
  save(); location.hash = ''; render(); };
async function page(b, date, prep, errs) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.clock.install({ time: date }); await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate('(' + prep.toString() + ')()'); await p.waitForTimeout(300); return p;
}
const accueil = p => p.evaluate(() => { const j = document.querySelector('.bloc-jour'); return { h2: j && j.querySelector('h2').innerText, n: document.querySelectorAll('.todo.jour li').length,
  jour: (document.querySelector('.todo.jour li .tx') || {}).innerText || '', bts: [...document.querySelectorAll('.todo.jour li button')].map(x => x.innerText.trim()),
  aussi: [...document.querySelectorAll('.bloc-jour > ul.todo:not(.jour) li')].map(li => li.innerText), reste: document.querySelector('details.reste-jour'), resteOuvert: !!(document.querySelector('details.reste-jour') || {}).open,
  resteTxt: (document.querySelector('details.reste-jour summary') || {}).innerText, fini: (document.querySelector('.jour-fini') || {}).innerText || '',
  greet: document.querySelector('.greet p').innerText, hero: document.querySelector('.hero-stats').innerText, sw: document.documentElement.scrollWidth }; });
(async () => {
  const b = await chromium.launch(); const errs = [];
  let p = await page(b, new Date(2026, 11, 25, 10), JEU, errs);
  let a = await accueil(p); await p.screenshot({ path: out + '/t-accueil.png', fullPage: true });
  t(a.h2 === "Une seule chose aujourd'hui" && a.n === 1, 'accueil : "Une seule chose aujourd\'hui", une seule tâche mise en avant');
  t(/Donne ton relevé/.test(a.jour) && a.bts[0] === 'Donner mon relevé' && a.bts.includes('Plus tard'), 'la chose du jour a son bouton et "Plus tard" ' + JSON.stringify(a.bts));
  t(!/choses? à faire/.test(a.greet) && /une chose à la fois/.test(a.greet), 'en-tête sans "18 choses à faire" : ' + a.greet);
  t(!/en retard/.test(a.hero), 'loyers du mois : pas de "0 en retard" en rouge');
  t(a.aussi.some(x => /Payer l'impôt local de la SCI \(CFE 2026\)/.test(x) && /Pas concernée/.test(x)), 'CFE (argent dû) reste visible, en mots simples, avec "Pas concernée"');
  t(a.reste && !a.resteOuvert && /Le reste, quand tu as le temps \(\d+\)/.test(a.resteTxt), 'le reste est replié : ' + a.resteTxt);
  t(a.sw <= 390, '390 px : rien ne dépasse (' + a.sw + ')');
  t(await p.evaluate(() => { const s = document.querySelector('.tile-state .tile-etat'); return !!s && [...document.querySelectorAll('.tile-state')].every(x => x.getBoundingClientRect().height < 110); }), 'carte du locataire étalé : le texte ne s\'écrase plus en colonnes');
  // Plus tard -> la suivante
  await p.click('.todo.jour .jour-tard'); await p.waitForTimeout(250); a = await accueil(p);
  t(/Payer l'impôt local/.test(a.jour) && a.bts.some(x => /Je l'ai déjà fait/.test(x)) && a.bts.includes('Pas concernée') && /Environ 5 min/.test(a.jour), '"Plus tard" : la suivante (CFE), avec son temps, "Je l\'ai déjà fait" et "Pas concernée" ' + JSON.stringify(a.bts));
  const avant = await p.evaluate(() => JSON.stringify([S.paiements, S.baux.map(b => b.plan)]));
  await p.click('.todo.jour button:has-text("Je l\'ai déjà fait")'); await p.waitForTimeout(300); a = await accueil(p);
  await p.screenshot({ path: out + '/t-fini.png' });
  t(/C'est tout pour aujourd'hui/.test(a.fini) && a.h2 === "Pour aujourd'hui" && a.n === 0, '"Je l\'ai déjà fait" : "C\'est tout pour aujourd\'hui 🎉"');
  t(await p.evaluate(() => !!S.faits['fisc-cfe-2026']), 'la CFE est notée faite');
  t(await p.evaluate(() => JSON.stringify([S.paiements, S.baux.map(b => b.plan)])) === avant, 'aucun paiement ni étalement touché');
  t(a.aussi.some(x => /Étalement pas suivi/.test(x)), 'l\'argent dû par un locataire reste visible même après');
  await p.evaluate(() => render()); a = await accueil(p); t(/C'est tout pour aujourd'hui/.test(a.fini), 'reste "C\'est tout" après un nouvel affichage (même jour)');
  await p.click('.jour-fini button'); await p.waitForTimeout(250); a = await accueil(p);
  t(a.n === 1 && !/Payer l'impôt local/.test(a.jour), '"Encore une chose" : une nouvelle tâche ' + a.jour.split('\n')[0]);
  // le lendemain : on repart de zéro
  await p.evaluate(() => { const k = cleJour(), j = JSON.parse(localStorage.getItem(k)); j.d = '2026-12-24'; localStorage.setItem(k, JSON.stringify(j)); render(); }); a = await accueil(p);
  t(a.h2 === "Une seule chose aujourd'hui" && /Donne ton relevé/.test(a.jour), 'un autre jour : on repart de la tâche la plus utile');
  // textes officiels traduits
  let v = await p.evaluate(() => { S.faits = {}; const T = taches(), g = k => T.find(x => x.key.startsWith(k)) || {}; return { cfe: g('fisc-cfe'), be: g('be-'), am: g('amort-') }; });
  t(/C'était avant le 15 décembre 2026 : à faire dès que possible/.test(v.cfe.d) && v.cfe.prio === 'urgent' && /Payer sur impots\.gouv/.test(v.cfe.acts[0][0]), 'CFE après la date : "à faire dès que possible", reste en tête (argent dû), bouton "Payer sur impots.gouv"');
  t(/associés de la SCI sont déclarés au registre/.test(v.be.t) && v.be.acts[0][1] === 'beFait()' && /Oui, c'est déjà fait/.test(v.be.acts[0][0]), 'bénéficiaires effectifs : "Les associés … déclarés au registre ?" + "Oui, c\'est déjà fait"');
  t(/Faire baisser l'impôt de la SCI/.test(v.am.t), 'amortissements : "Faire baisser l\'impôt de la SCI"');
  // À faire
  await p.evaluate(() => { location.hash = 'afaire'; render(); }); await p.waitForTimeout(300);
  v = await p.evaluate(() => ({ g: [...document.querySelectorAll('.group-title')].map(x => x.textContent.trim()), po: (document.querySelector('.par-ou') || {}).innerText || '', bt: (document.querySelector('.par-ou button') || {}).innerText }));
  await p.screenshot({ path: out + '/t-afaire.png' });
  t(v.g.some(x => /^D'abord/.test(x)) && v.g.some(x => /^Ensuite/.test(x)) && v.g.some(x => /^Quand tu as le temps/.test(x)) && !v.g.some(x => /^Urgent/i.test(x)), 'À faire : "D\'abord / Ensuite / Quand tu as le temps" ' + JSON.stringify(v.g));
  t(/Par où commencer/.test(v.po) && !!v.bt, 'À faire : "Par où commencer" avec un bouton (' + v.bt + ')');
  await p.close();
  // déclaration d'occupation dépassée : mots simples, pas de "en retard", mais dans "argent en jeu" (amende 150 €/logement, choix de Théo 29/12)
  p = await page(b, new Date(2027, 6, 5, 10), () => { S = demo(); save(); location.hash = ''; render(); }, errs);
  v = await p.evaluate(() => { const x = taches().find(t => t.key.startsWith('gmbi-')); return x && { t: x.t, prio: x.prio }; });
  t(v && /Dire aux impôts qui habite tes logements, pour éviter l'amende/.test(v.t) && !/en retard/.test(v.t) && v.prio === 'urgent', 'déclaration d\'occupation après le 30 juin : mots simples, dans "argent en jeu" ' + JSON.stringify(v));
  await p.close();
  t(!errs.length, 'aucune erreur ' + errs.join(' | '));
  await b.close();
  console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
