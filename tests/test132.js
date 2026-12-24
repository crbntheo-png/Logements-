// Repasse "expérience parfaite" (audit du 18/12) mesurée à 390 px, mode local (FAKE de test2) :
// relance (À, tons, Envoyer/Copier/SMS en haut, lettre repliée, titre entier, croix ≥ 40), quittance (actions en haut, focus sur la croix),
// recherche "Rien trouvé" (boutons pour la suite), accueil (bouton principal d'abord, bouton secondaire avec bordure),
// petits boutons ≥ 44 px, fiche locataire ("Loyers mois par mois" sous Loyer/Doit, "Annuler le paiement", "Avis de loyer"),
// À faire (quittances : un seul bouton, dans la carte), liens de retour et "Tout voir" ≥ 40 px, pas de débordement à 390 et 360, aucune erreur JS.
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
  const att = ms => p.waitForTimeout(ms || 300);
  const ids = await p.evaluate(() => { const f = st => { for (const b of S.baux) { const e = echeancesBail(b).find(x => x.statut === st); if (e) return [b.id, e.m]; } return null; }; return { retard: f('retard'), paye: f('paye') }; });
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);

  // 1. Relance
  await p.evaluate(() => { location.hash = '#loyers'; }); await att();
  await p.evaluate(i => relance(i[0], i[1]), ids.retard); await att(500);
  const r = await p.evaluate(() => { const o = document.getElementById('overlay'), top = s => { const e = o.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
    const tt = o.querySelector('.doc-t'), x = o.querySelector('.docbar .fermer').getBoundingClientRect(), d = o.querySelector('details.voir-lettre');
    return { a: top('#maildest'), tons: top('.tons'), send: top('#dsend'), copier: top('.doc-acts button[onclick="copier()"]'), lettre: top('details.voir-lettre > summary'), msg: top('#mailtxt'), replie: d && !d.open, titreEntier: tt.scrollWidth <= tt.clientWidth + 1 && tt.scrollHeight <= tt.clientHeight + 1, titre: tt.innerText, x: [Math.round(x.width), Math.round(x.height)] }; });
  t(r.a !== null && r.a < r.tons && r.tons < r.send, `relance : "À" (${r.a}) puis les tons (${r.tons}) puis Envoyer (${r.send})`);
  t(r.copier !== null && Math.abs(r.copier - r.send) < 30 && r.send < r.msg && r.msg < r.lettre, `relance : Envoyer et Copier sur la même rangée, avant le message et la lettre`);
  t(r.replie, 'relance : la lettre est repliée dans "Voir la lettre"');
  t(r.titreEntier, `relance : titre entier (${r.titre})`);
  t(r.x[0] >= 40 && r.x[1] >= 40, `relance : croix ${r.x.join('×')} (≥ 40)`);
  await p.click('details.voir-lettre > summary'); await att(200);
  t(await p.locator('#paper').isVisible(), 'relance : "Voir la lettre" montre la lettre');
  await p.evaluate(() => closeOverlay()); await att();

  // 2. Quittance
  await p.evaluate(i => quittance(i[0], i[1]), ids.paye); await att(500);
  const q = await p.evaluate(() => { const o = document.getElementById('overlay'), r = s => { const e = o.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
    return { acts: r('.doc-acts'), dsent: r('#dsent'), paper: r('#paper'), focus: document.activeElement && document.activeElement.classList.contains('fermer'), sms: !!o.querySelector('.doc-acts [onclick*="sms"]') }; });
  t(q.acts !== null && q.acts < 300 && q.acts < q.paper, `quittance : actions en haut (${q.acts}) avant la quittance (${q.paper})`);
  t(q.dsent !== null && q.dsent < q.paper, 'quittance : "Déjà envoyée autrement" en haut');
  t(q.focus, 'quittance : le focus est sur la croix à l\'ouverture');
  await p.evaluate(() => closeOverlay()); await att();

  // 3. Recherche "Rien trouvé"
  await p.evaluate(() => ouvrirRecherche()); await att(); await p.fill('#srq', 'zzzzqq'); await p.evaluate(() => majRecherche()); await att(200);
  const s = await p.evaluate(() => [...document.querySelectorAll('.sr-suite button')].map(x => x.innerText.trim()));
  t(s.some(x => /Ajouter un locataire/.test(x)) && s.some(x => /Chercher dans les documents/.test(x)) && s.some(x => /Effacer/.test(x)), `recherche vide : ${s.join(' · ')}`);
  await p.click('.sr-suite button:has-text("Effacer")'); await att(200);
  t(await p.inputValue('#srq') === '' && !(await p.locator('.sr-suite').count()), 'recherche : "Effacer" vide le champ et remontre la liste');
  await p.fill('#srq', 'zzzzqq'); await p.evaluate(() => majRecherche()); await p.click('.sr-suite button:has-text("Chercher dans les documents")'); await att(400);
  t(await p.evaluate(() => location.hash === '#docs' && view.docQ === 'zzzzqq'), 'recherche : "Chercher dans les documents" ouvre Docs avec le mot');

  // 4. Accueil + 13. "Tout voir"
  await p.evaluate(() => { location.hash = '#locataires'; }); await att(500);
  const a = await p.evaluate(() => { const L = [...document.querySelectorAll('.todo .acts-li')].filter(x => x.querySelector('.ghost') && x.querySelector('button:not(.ghost)'));
    const ordre = L.every(x => { const bs = [...x.querySelectorAll('button')]; return bs.findIndex(b => !b.classList.contains('ghost')) < bs.findIndex(b => b.classList.contains('ghost')); });
    const g = document.querySelector('.todo .acts-li button.ghost'), sh = g ? getComputedStyle(g).boxShadow : 'none';
    const m = document.querySelector('a.more'); return { n: L.length, ordre, bord: sh !== 'none', more: m ? Math.round(m.getBoundingClientRect().height) : null }; });
  t(a.n > 0 && a.ordre, `accueil : bouton principal avant le secondaire (${a.n} ligne(s))`);
  t(a.bord, 'accueil : le bouton secondaire a une bordure');
  t(a.more === null || a.more >= 40, `accueil : "Tout voir" ${a.more} px de haut`);

  // 5. Petits boutons ≥ 44 px, pas de débordement
  for (const h of ['#locataires', '#loyers', '#afaire', '#bail-' + ids.paye[0]]) {
    await p.evaluate(h => { location.hash = h; }, h); await att(400);
    const pe = await p.evaluate(() => [...document.querySelectorAll('#app button.small, #app .btn.small')].filter(x => x.offsetParent && !x.closest('details:not([open])')).filter(x => x.getBoundingClientRect().height < 43.5).map(x => x.innerText.trim() + ' ' + Math.round(x.getBoundingClientRect().height)));
    t(!pe.length, `${h} : petits boutons ≥ 44 px ${pe.slice(0, 4).join(' · ')}`);
    t(!(await deborde()), `${h} : rien ne dépasse à 390 px`);
  }

  // 9. Fiche locataire + 13. retour
  await p.evaluate(id => { location.hash = '#bail-' + id; }, ids.paye[0]); await att(500);
  const f = await p.evaluate(() => { const k = document.querySelector('.kpis').getBoundingClientRect(), m = document.querySelector('section.mois-bail'), bk = document.querySelector('a.back');
    const txt = [...document.querySelectorAll('section.mois-bail button')].map(x => x.innerText.trim());
    return { ecart: m ? Math.round(m.getBoundingClientRect().top - k.bottom) : null, fleche: txt.some(x => x === '↺'), annuler: txt.some(x => /Annuler le paiement/.test(x)), avisCourt: txt.some(x => x === 'Avis'), avis: txt.some(x => /Avis de loyer/.test(x)), back: bk ? Math.round(bk.getBoundingClientRect().height) : null }; });
  t(f.ecart !== null && f.ecart >= 0 && f.ecart < 60, `fiche locataire : "Loyers mois par mois" juste sous Loyer/Doit (${f.ecart} px)`);
  t(!f.fleche && f.annuler, 'fiche locataire : "Annuler le paiement" écrit en clair (plus de "↺" seul)');
  t(!f.avisCourt, `fiche locataire : plus de bouton "Avis" seul${f.avis ? ' ("Avis de loyer")' : ''}`);
  t(f.back >= 40, `lien de retour : ${f.back} px de haut`);

  // 10. À faire : quittances une seule fois, bouton dans la carte
  await p.evaluate(() => { location.hash = '#afaire'; }); await att(500);
  const af = await p.evaluate(() => { const q = [...document.querySelectorAll('details.grp-t')].find(d => /quittances à envoyer/.test(d.querySelector('summary').innerText));
    return { banniere: [...document.querySelectorAll('.q-banner')].filter(x => /quittances/.test(x.innerText)).length, carte: !!q, bouton: !!(q && q.parentElement.matches('.grp-w') && q.parentElement.querySelector(':scope > .grp-go')), vieux: /bouton en haut/.test(document.getElementById('app').innerText), n: (document.getElementById('app').innerText.match(/Envoyer les \d+ quittances/g) || []).length }; });
  if (af.carte) { t(af.bouton && !af.banniere && af.n === 1, `À faire : un seul "Envoyer les quittances", dans la carte (bandeau ${af.banniere}, boutons ${af.n})`); }
  else t(af.banniere <= 1 && af.n <= 1, 'À faire : pas de quittances en double');
  t(!af.vieux, 'À faire : plus de "bouton en haut"');
  if (af.carte) { await p.click('.grp-w > .grp-go'); await att(400); t(await p.evaluate(() => !document.getElementById('overlay').hidden || !!document.querySelector('.toast:not([hidden])')), 'À faire : le bouton de la carte lance l\'envoi (aperçu ou message)'); await p.evaluate(() => { try { closeOverlay(); } catch (e) {} }); await att(); }

  // 360 px : rien ne dépasse
  await p.setViewportSize({ width: 360, height: 780 });
  for (const h of ['#locataires', '#loyers', '#afaire', '#bail-' + ids.paye[0], '#compta']) { await p.evaluate(h => { location.hash = h; }, h); await att(400); t(!(await deborde()), `${h} : rien ne dépasse à 360 px`); }
  await p.evaluate(i => relance(i[0], i[1]), ids.retard); await att(400); t(!(await deborde()), 'relance : rien ne dépasse à 360 px'); await p.evaluate(() => closeOverlay());

  t(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
