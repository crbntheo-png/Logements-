// Parcours "propriétaire novice" (audit du 18/12), mode local (FAKE de test2), à 390 px, date fixée au 18/12/2026 :
// espace vide (À faire : "+ Ajouter mon premier logement") → logement ("Mettre le locataire" en bouton vert, "Plus tard" discret)
// → locataire (formulaire court, "Plus d'infos" replié, durée mobilité seulement en bail mobilité) → "Décembre déjà payé ?"
// (ni rouge ni retard avant la réponse) → "Oui" = décembre payé ; fiche : le 1er bouton vert n'est jamais un mois à venir
// ("Payé d'avance" discret) ; tâches : déclaration d'occupation "À vérifier" (pas URGENT) si saisie récente, révision IRL
// en une phrase (l'indice dans le "Pourquoi ?") ; ancien bail : rien ne change ; aucune erreur JS ; pas de débordement.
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
  await p.clock.install({ time: new Date(2026, 11, 18, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(700);
  const att = ms => p.waitForTimeout(ms || 300);
  const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  await p.evaluate(() => { S = blank(); S.sci = { nom: 'Moi', gerant: 'Moi' }; save(); render(); }); await att();

  // 1. À faire sur un espace vide
  await p.evaluate(() => { location.hash = '#afaire'; render(); }); await att();
  const vide = await p.evaluate(() => { const bt = [...document.querySelectorAll('#app button')].find(x => /Ajouter mon premier logement/.test(x.innerText)); return { bt: !!bt, cls: bt && bt.className }; });
  t(vide.bt && /primary/.test(vide.cls), 'À faire vide : bouton vert "+ Ajouter mon premier logement"');
  t(!await deborde(), 'À faire vide : pas de débordement à 390 px');

  // 2. Logement ajouté → "Mettre le locataire" en bouton vert principal, "Plus tard" discret
  const bid = await p.evaluate(() => { const id = uid(); S.biens.push({ id, nom: 'Appart Lyon', type: 'Appartement', meuble: 'vide', adresse: '12 rue des Lilas', cp: '69003', ville: 'Lyon', surface: 40 }); save(); render(); apresNouveauBien(id); return id; }); await att();
  const ap = await p.evaluate(() => { const o = document.getElementById('overlay'), bs = [...o.querySelectorAll('button')]; const m = bs.find(x => /Mettre le locataire/.test(x.innerText)), pt = bs.find(x => /Plus tard/.test(x.innerText));
    const prim = bs.filter(x => /\bprimary\b/.test(x.className)); return { m: m && m.className, pt: pt && pt.className, premierVert: prim[0] && prim[0].innerText }; });
  t(/primary/.test(ap.m || ''), `"Logement ajouté" : "Mettre le locataire" en bouton vert (${ap.m})`);
  t(/ghost/.test(ap.pt || '') && !/primary/.test(ap.pt || ''), `"Logement ajouté" : "Plus tard" discret (${ap.pt})`);
  t(/Mettre le locataire/.test(ap.premierVert || ''), `"Logement ajouté" : le 1er bouton vert est "Mettre le locataire"`);

  // 3. Formulaire "Nouveau locataire" : court
  await p.evaluate(() => { [...document.querySelectorAll('#overlay button')].find(x => /Mettre le locataire/.test(x.innerText)).click(); }); await att();
  const f = await p.evaluate(() => { const o = document.getElementById('overlay'), vis = el => el.checkVisibility();
    const champs = [...o.querySelectorAll('input,select,textarea')].filter(x => x.name && x.type !== 'file' && vis(x)).map(x => x.name);
    const pi = o.querySelector('details.plus-infos'), tous = [...o.querySelectorAll('input,select,textarea')].filter(x => x.name).map(x => x.name);
    return { champs, ouvert: pi && pi.open, tous, mob: vis(o.querySelector('[name=dureeMobilite]')), titre: o.querySelector('h2').innerText }; });
  t(f.titre === 'Nouveau locataire', 'formulaire : "Nouveau locataire"');
  const attendus = ['nom', 'email', 'tel', 'bienId', 'typeBail', 'dateEntree', 'loyerHC', 'charges', 'jourPaiement'];
  t(attendus.every(k => f.champs.includes(k)) && f.champs.length <= 9, `formulaire court : ${f.champs.length} cases visibles (${f.champs.join(', ')})`);
  t(f.ouvert === false, '"Plus d\'infos" replié pour un nouveau locataire');
  t(['depot', 'suiviDepuis', 'garantNom', 'assuranceFin', 'colocataires', 'adressePrec', 'dateSortie', 'irlTrimestre', 'clauses', 'notes', 'chargesMode', 'depotRestitue', 'visale', 'edlEntree', 'sansQuittance', 'sansTeom', 'revisable', 'dureeMobilite'].every(k => f.tous.includes(k)), 'aucun champ perdu (tous dans "Plus d\'infos")');
  t(!f.mob, '"Durée bail mobilité" cachée en location vide');
  await p.selectOption('#overlay [name=typeBail]', 'mobilite'); await att(100);
  t(await p.evaluate(() => document.querySelector('#overlay [name=dureeMobilite]').checkVisibility()), '"Durée bail mobilité" visible en bail mobilité');
  await p.selectOption('#overlay [name=typeBail]', 'vide'); await att(100);
  t(await p.evaluate(() => document.querySelector('#overlay [name=suiviDepuis]').value) === '2026-12', 'suivi des loyers : mois en cours (décembre) par défaut, même après le 5');
  t(!await deborde(), 'formulaire : pas de débordement à 390 px');
  await p.fill('#overlay [name=nom]', 'Steve Martin'); await p.fill('#overlay [name=email]', 'steve@exemple.fr');
  await p.fill('#overlay [name=dateEntree]', '2025-09-01'); await p.fill('#overlay [name=loyerHC]', '650'); await p.fill('#overlay [name=charges]', '50');
  await p.evaluate(() => document.querySelector('#overlay #mform').requestSubmit()); await att(700);

  // 4. Juste après : "Déjà payé ?" (pas de retard rouge avant la réponse)
  const q = await p.evaluate(() => { const o = document.getElementById('overlay'), b = S.baux[0];
    return { ouvert: !o.hidden, txt: o.innerText, suivi: b.suiviDepuis, conf: b.moisAConfirmer, cree: b.creeLe, dette: detteBail(b), hash: location.hash, retards: echeancesBail(b).filter(e => e.statut === 'retard').length }; });
  t(q.ouvert && /déjà payé/.test(q.txt) && /Oui, il a payé/.test(q.txt) && /Pas encore/.test(q.txt), 'après l\'enregistrement : "Steve a déjà payé 700,00 € ?" Oui / Pas encore');
  t(q.conf === '2026-12' && q.suivi === '2027-01' && q.dette === 0 && q.retards === 0, `pas encore répondu : décembre pas compté (dette ${q.dette}, ${q.retards} retard)`);
  t(q.cree === '2026-12-18', 'date de création notée sur le bail');
  // fermé sans répondre : la question reste sur l'accueil, la fiche et À faire, sans rouge
  await p.evaluate(() => closeOverlay()); await att();
  const sans = await p.evaluate(() => { location.hash = '#locataires'; render(); const tile = document.querySelector('#app article.tile'); const fiche = (location.hash = '#bail-' + S.baux[0].id, render(), document.querySelector('.mois-bail').innerText);
    return { tile: tile && tile.innerText, cls: tile && tile.className, fiche, tache: taches().find(x => x.key.startsWith('conf-')) }; });
  t(/déjà payé/.test(sans.tile || '') && !/\bbad\b/.test(sans.cls) && !/retard/i.test(sans.tile), `accueil : "Loyer de décembre 2026 : déjà payé ?", pas de rouge (${sans.cls})`);
  t(/Déjà payé/.test(sans.fiche) && /À confirmer/.test(sans.fiche), 'fiche : la question en tête des loyers');
  t(sans.tache && sans.tache.prio === 'soon', 'À faire : "déjà payé ?" (pas urgent)');

  // 5. Fiche : le 1er bouton vert n'est jamais un mois à venir ; "Payé d'avance" discret
  const fi = await p.evaluate(() => { const s = document.querySelector('.mois-bail'); const prim = [...s.querySelectorAll('button.primary')]; const li = prim[0] && prim[0].closest('li');
    const fut = s.querySelector('.lr-futur'); return { premier: prim[0] && prim[0].innerText, mois: li && li.querySelector('b').innerText, fut: fut && fut.innerText, futVert: fut ? fut.querySelectorAll('button.primary').length : -1 }; });
  t(/oui/i.test(fi.premier || '') && /décembre/i.test(fi.mois || ''), `fiche : 1er bouton vert = décembre (${fi.premier} · ${fi.mois})`);
  t(/janvier 2027/i.test(fi.fut || '') && /Payé d'avance/.test(fi.fut || '') && fi.futVert === 0, 'fiche : janvier 2027 en dessous, "Payé d\'avance" discret, aucun bouton vert');
  t(!await deborde(), 'fiche : pas de débordement à 390 px');
  // "Oui, il a payé" → décembre payé (le bon mois)
  await p.evaluate(() => [...document.querySelectorAll('.mois-bail button')].find(x => /Oui, il a payé/.test(x.innerText)).click()); await att(500);
  const pay = await p.evaluate(() => ({ pays: S.paiements.map(x => x.mois + ':' + x.montant), b: S.baux[0], dec: echeance(S.baux[0], '2026-12').statut, jan: echeance(S.baux[0], '2027-01').statut }));
  t(pay.pays.join() === '2026-12:700' && pay.dec === 'paye' && pay.jan === 'avenir' && !pay.b.moisAConfirmer && pay.b.suiviDepuis === '2026-12', `"Oui" : décembre payé (${pay.pays.join()}), janvier à venir`);
  const fi2 = await p.evaluate(() => { render(); const s = document.querySelector('.mois-bail'); const prim = [...s.querySelectorAll('button.primary')]; return { prem: prim[0] ? prim[0].closest('li').querySelector('b').innerText : '', fut: [...s.querySelectorAll('.lr-futur button.primary')].length }; });
  t(!/janvier/i.test(fi2.prem) && fi2.fut === 0, `fiche après paiement : aucun bouton vert sur janvier (1er vert : ${fi2.prem || 'aucun'})`);

  // 6. "Pas encore" : décembre compté normalement (le propriétaire l'a dit)
  await p.evaluate(() => { const b = S.baux[0]; S.paiements = []; b.suiviDepuis = '2027-01'; b.moisAConfirmer = '2026-12'; save(); reponseMois(b.id, false); });
  const pe = await p.evaluate(() => ({ s: echeance(S.baux[0], '2026-12').statut, c: S.baux[0].moisAConfirmer, suivi: S.baux[0].suiviDepuis }));
  t(pe.s === 'retard' && !pe.c && pe.suivi === '2026-12', '"Pas encore" : décembre compté (en retard), plus de question');
  // fiche avec décembre en retard : le 1er bouton vert est décembre, pas janvier
  const fi3 = await p.evaluate(() => { location.hash = '#bail-' + S.baux[0].id; render(); const s = document.querySelector('.mois-bail'); const prim = [...s.querySelectorAll('button.primary')]; return { prem: prim[0] ? prim[0].closest('li').querySelector('b').innerText : '', txt: prim[0] && prim[0].innerText }; });
  t(/décembre/i.test(fi3.prem) && /A payé/.test(fi3.txt || ''), `fiche (décembre en retard) : 1er bouton vert "A payé" = ${fi3.prem}`);

  // 7. Locataire dont le loyer n'est pas encore dû (payé le 20) : mois en cours suivi, pas de question
  const b2 = await p.evaluate(bid => { const nb = suiviInitial({ id: uid(), bienId: bid, nom: 'Julie Petit', typeBail: 'vide', dateEntree: '2024-03-01', suiviDepuis: CUR, loyerHC: '500', charges: '10', jourPaiement: '20', revisions: [] }); S.baux.push(nb); save(); return { s: nb.suiviDepuis, c: nb.moisAConfirmer || '', st: echeance(nb, CUR).statut }; }, bid);
  t(b2.s === '2026-12' && !b2.c && b2.st === 'avenir', 'loyer pas encore dû : décembre suivi tout de suite, "à venir", pas de question');

  // 8. Tâches : déclaration d'occupation "À vérifier" pour une saisie récente ; IRL en une phrase
  const ta = await p.evaluate(() => { const T = taches(), g = T.find(x => x.key.startsWith('gmbi-')), r = T.find(x => x.key.startsWith('rev-') && x.acts.length); return { g: g && { t: g.t, prio: g.prio, acts: g.acts.map(a => a[0]) }, r: r && { t: r.t, d: r.d, pq: r.pq } }; });
  t(ta.g && /Déjà dit aux impôts/.test(ta.g.t) && ta.g.prio !== 'urgent' && !/retard/i.test(ta.g.t) && ta.g.acts.join() === "Oui, c'est fait,Montre-moi comment", `déclaration d'occupation (saisie récente) : "${ta.g && ta.g.t}" (${ta.g && ta.g.prio}) · ${ta.g && ta.g.acts.join(' / ')}`);
  t(ta.r && /^Tu peux augmenter le loyer de [A-Z][a-z]+ [A-Z][a-z]+ de [\d,]+ €\/mois$/.test(ta.r.t.replace(/\u202f|\u00a0/g, ' ')) && !/IRL|indice/i.test(ta.r.t + ta.r.d), `révision : "${ta.r && ta.r.t}" · "${ta.r && ta.r.d}"`);
  t(ta.r && /IRL/.test(ta.r.pq[0]) && /=/.test(ta.r.pq[0]), 'révision : l\'indice et le calcul sont dans le "Pourquoi ?"');
  await p.evaluate(() => { location.hash = '#afaire'; render(); }); await att();
  const af = await p.evaluate(() => { const el = [...document.querySelectorAll('.task')].find(x => /Déjà dit aux impôts/.test(x.innerText)); return { cls: el && el.className, rouge: [...document.querySelectorAll('.task.urgent')].some(x => /occupation/.test(x.innerText)) }; });
  t(af.cls && !/urgent/.test(af.cls) && !af.rouge, `À faire : "À vérifier" pas dans URGENT (${af.cls})`);
  await p.evaluate(() => commentGmbi()); await att();
  t(await p.evaluate(() => /Biens immobiliers/.test(document.getElementById('overlay').innerText) && [...document.querySelectorAll('#overlay button')].some(x => /impots\.gouv/.test(x.innerText))), '"Montre-moi comment" : les étapes et le bouton impots.gouv');
  await p.evaluate(() => closeOverlay());
  // un vieux bail (pas de date de création) : la tâche reste comme avant (URGENT, en retard)
  const vieux = await p.evaluate(() => { S.baux.forEach(b => delete b.creeLe); const g = taches().find(x => x.key.startsWith('gmbi-')); return g && { t: g.t, prio: g.prio }; });
  t(vieux && vieux.prio === 'urgent' && /éviter l'amende/.test(vieux.t), `ancien bail : déclaration d'occupation en retard dans "argent en jeu" (amende, 29/12) ("${vieux && vieux.t}")`);
  // accueil : la révision en une phrase
  await p.evaluate(() => { location.hash = '#locataires'; render(); }); await att();
  t(await p.evaluate(() => /Tu peux augmenter le loyer de Steve de/.test(document.getElementById('app').textContent)), 'accueil : "Tu peux augmenter le loyer de Steve de … €/mois"');
  t(!await deborde(), 'accueil : pas de débordement à 390 px');

  // 9. Modifier un bail existant : "Plus d'infos" ouvert s'il contient des valeurs, données gardées
  await p.evaluate(() => { const b = S.baux[0]; b.depot = 650; b.garantNom = 'Papa'; save(); editBail(b.id); }); await att();
  const ed = await p.evaluate(() => ({ open: document.querySelector('#overlay details.plus-infos').open, dep: document.querySelector('#overlay [name=depot]').value, g: document.querySelector('#overlay [name=garantNom]').value }));
  t(ed.open && ed.dep === '650' && ed.g === 'Papa', 'modifier : "Plus d\'infos" ouvert, dépôt et garant gardés');
  await p.evaluate(() => document.querySelector('#overlay #mform').requestSubmit()); await att(400);
  t(await p.evaluate(() => S.baux[0].depot == 650 && S.baux[0].garantNom === 'Papa' && S.baux[0].nom === 'Steve Martin'), 'modifier puis enregistrer : rien de perdu');

  t(!errs.length, 'aucune erreur JS' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  await b.close();
  console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
