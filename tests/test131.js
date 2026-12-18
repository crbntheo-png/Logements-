// Navigation : "retour" = exactement là où on était (position dans la page, onglet de la compta), fenêtre fermée à la croix
// sans "retour" mort, lien "← Page d'avant" = vrai retour, rechargement = même position. Mode local (FAKE de test2), 390 px.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 700 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route(/accounts\.google\.com\/gsi|unpkg|jsdelivr|cdnjs|geopf/, r => r.abort());
  await p.addInitScript(FAKE);
  await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#app{min-height:4000px}'; document.head.appendChild(st); }));
  const url = 'file://' + path.join(__dirname, '..', 'index.html');
  await p.goto(url); await p.waitForTimeout(600);
  await p.evaluate(() => { S = demo(); save(); location.hash = '#afaire'; });
  await p.waitForTimeout(300);
  const y = () => p.evaluate(() => Math.round(window.scrollY));
  const att = ms => p.waitForTimeout(ms || 250);

  // 1. Page longue, on descend, on ouvre une autre page, retour : même position
  await p.evaluate(() => window.scrollTo(0, 900)); await att();
  const bid = await p.evaluate(() => S.baux[0].id);
  await p.evaluate(id => { location.hash = '#bail-' + id; }, bid); await att();
  t(await y() === 0, `nouvelle page : en haut (${await y()})`);
  await p.evaluate(() => window.scrollTo(0, 300)); await att();
  await p.goBack(); await att(400);
  t(await p.evaluate(() => location.hash) === '#afaire' && Math.abs(await y() - 900) <= 2, `retour : de nouveau sur À faire, à la même hauteur (${await y()})`);
  await p.goForward(); await att(400);
  t(Math.abs(await y() - 300) <= 2, `avant : la fiche du locataire, à la même hauteur (${await y()})`);

  // 2. Onglets de la compta : changer d'onglet ajoute une étape ; retour = l'onglet d'avant, sur la même page
  await p.evaluate(() => { location.hash = '#compta'; }); await att();
  const o1 = await p.evaluate(() => view.comptaOnglet || '');
  await p.evaluate(() => window.scrollTo(0, 500)); await att();
  const autre = await p.evaluate(o => { const L = [...document.querySelectorAll('.c-onglets [role=tab]')]; const x = L.find(e => e.getAttribute('aria-selected') !== 'true'); if (x) x.click(); return view.comptaOnglet; }, o1);
  await att();
  t(autre && autre !== o1, `onglet changé : ${o1 || '(défaut)'} → ${autre}`);
  await p.goBack(); await att(400);
  const r2 = await p.evaluate(() => ({ h: location.hash, o: view.comptaOnglet || '', sel: (document.querySelector('.c-onglets [aria-selected=true]') || {}).textContent || '' }));
  t(r2.h === '#compta' && r2.o === o1, `retour : toujours sur Compta, onglet d'avant (${JSON.stringify(r2)})`);
  t(Math.abs(await y() - 500) <= 2, `… et à la même hauteur (${await y()})`);
  await p.goForward(); await att(400);
  t(await p.evaluate(() => view.comptaOnglet) === autre, 'avant : l\'onglet choisi revient');

  // 3. Fenêtre fermée à la croix : le "retour" suivant ne doit pas être mort
  await p.evaluate(id => { location.hash = '#bail-' + id; }, bid); await att();
  await p.evaluate(() => { location.hash = '#biens'; }); await att();
  await p.evaluate(() => { modal('Essai', '<p class="full">Bonjour</p>', () => {}, {}); }); await att();
  t(await p.evaluate(() => !document.getElementById('overlay').hidden), 'fenêtre ouverte');
  await p.evaluate(() => closeOverlay()); await att(400);
  await p.goBack(); await att(400);
  t(await p.evaluate(() => location.hash) === '#bail-' + bid, `fenêtre fermée par la croix puis retour : on revient bien à la page d'avant (${await p.evaluate(() => location.hash)})`);
  // fenêtre fermée par le retour : la page ne change pas
  await p.evaluate(() => { modal('Essai', '<p class="full">Bonjour</p>', () => {}, {}); }); await att();
  await p.goBack(); await att(400);
  t(await p.evaluate(() => document.getElementById('overlay').hidden && location.hash) === '#bail-' + bid, 'retour avec une fenêtre ouverte : la fenêtre se ferme, on reste sur la page');

  // 4. Lien "← …" en haut de la fiche : vrai retour, position gardée
  await p.evaluate(() => { location.hash = '#afaire'; }); await att();
  await p.evaluate(() => window.scrollTo(0, 700)); await att();
  await p.evaluate(id => { location.hash = '#bail-' + id; }, bid); await att();
  const lien = await p.evaluate(() => { const a = document.querySelector('#app a.back'); return a && a.getAttribute('href'); });
  if (lien === '#afaire') {
    await p.click('#app a.back'); await att(400);
    t(await p.evaluate(() => location.hash) === '#afaire' && Math.abs(await y() - 700) <= 2, `lien "← À faire" : retour à la même hauteur (${await y()})`);
  } else t(true, `lien du haut vers ${lien} (pas la page d'avant) : lien normal`);

  // 4b. Bouton qui change d'onglet ET de page d'un coup (ex. "Voir" d'une tâche) : la page d'avant garde sa hauteur
  await p.evaluate(() => { location.hash = '#afaire'; }); await att();
  await p.evaluate(() => window.scrollTo(0, 800)); await att();
  await p.evaluate(() => { view.comptaOnglet = 'depenses'; location.hash = 'compta'; render(); }); await att(400);
  t(await p.evaluate(() => location.hash === '#compta' && view.comptaOnglet === 'depenses'), 'bouton "Voir" : Compta › Dépenses');
  await p.goBack(); await att(400);
  t(await p.evaluate(() => location.hash) === '#afaire' && Math.abs(await y() - 800) <= 2, `retour : À faire à la même hauteur (${await y()})`);
  await p.goForward(); await att(400);
  t(await p.evaluate(() => location.hash === '#compta' && view.comptaOnglet === 'depenses'), 'avant : Compta › Dépenses de nouveau');

  // 5. Rechargement : même page, même hauteur
  await p.evaluate(() => { location.hash = '#compta'; }); await att();
  await p.evaluate(() => window.scrollTo(0, 650)); await att(400);
  await p.reload(); await att(1200);
  t(await p.evaluate(() => location.hash) === '#compta' && Math.abs(await y() - 650) <= 2, `rechargement : même page, même hauteur (${await y()})`);

  t(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})();
