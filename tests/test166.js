// Mode local, 390 px : premier accueil d'un nouvel inscrit (30/12). "Déjà payé ?" est la chose du jour (même si autre chose avait été
// choisi plus tôt), une question à la fois, la carte des loyers montre le montant à confirmer (pas "0,00 € / 0,00 €"),
// "Plus tard" la laisse passer, le relevé reste devant ; "Enregistrement…" pendant l'envoi, orange seulement si ça traîne ou sans réseau.
const { chromium } = require('playwright'), path = require('path');
let ok = 0, ko = 0; const t = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { ko++; console.log('KO ' + m); } };
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date(2026, 11, 30, 10) });
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500); await p.clock.runFor(3000);
  await p.evaluate(() => { S = blank(); S.sci.nom = 'SCI Test'; S.faits['rel-2026-12'] = '2026-12-05';
    S.biens.push({ id: 'b1', nom: 'T2', adresse: '1 rue A', cp: '35000', ville: 'Rennes' }, { id: 'b2', nom: 'T3', adresse: '2 rue B', cp: '35000', ville: 'Rennes' });
    const x = { typeBail: 'vide', loyerHC: '500', charges: '30', jourPaiement: '5', revisions: [], dateEntree: '2026-06-01', suiviDepuis: '2027-01', moisAConfirmer: '2026-12' };
    S.baux.push({ ...x, id: 'l1', bienId: 'b1', nom: 'Jean Essai' }, { ...x, id: 'l2', bienId: 'b2', nom: 'Lea Deux' });
    save(); ecrireJour({ d: iso(TODAY), k: 'fiches', passes: [], n: 0 }); location.hash = 'locataires'; render(); });
  const vue = () => p.evaluate(() => ({ hero: document.querySelector('.hero').innerText.replace(/\s+/g, ' '), jour: (document.querySelector('.bloc-jour .jour-li') || document.querySelector('.jour-fini') || {}).innerText || '', n: S.paiements.length }));
  let v = await vue();
  t(/1 060,00 € à confirmer/.test(v.hero) && /2 à confirmer/.test(v.hero) && !/0,00 € \/ 0,00 €/.test(v.hero), 'carte des loyers : 1 060 € à confirmer ' + v.hero);
  t(/Jean Essai : déjà payé \?/.test(v.jour) && /puis 1 autre/.test(v.jour) && /Oui, il a payé/.test(v.jour) && /Pas encore/.test(v.jour), '"déjà payé ?" passe devant "fiche à compléter" déjà choisie');
  await p.click('.bloc-jour .jour-li button:has-text("Oui, il a payé")'); await p.clock.runFor(500); v = await vue();
  t(v.n === 1 && /Lea Deux : déjà payé \?/.test(v.jour), 'réponse notée (1 paiement), question suivante : ' + v.jour.slice(0, 60));
  t(/530,00 € \/ 530,00 €/.test(v.hero) && /1 à confirmer/.test(v.hero), 'carte : 530 reçus, 1 encore à confirmer');
  await p.click('.bloc-jour .jour-li button:has-text("Plus tard")'); await p.clock.runFor(300); v = await vue();
  t(v.n === 1 && !/déjà payé/.test(v.jour) && v.jour.length > 5, '"Plus tard" : la question passe, rien n\'est écrit');
  v = await p.evaluate(() => { ecrireJour({ d: iso(TODAY), k: null, passes: [], n: 0 }); delete S.faits['rel-2026-12']; render(); return document.querySelector('.bloc-jour .jour-li').innerText; });
  t(/relevé/.test(v), 'le relevé du mois reste devant (il répond à la question)');
  // sous-titre : gris pendant l'envoi, orange si ça traîne ou sans réseau
  v = await p.evaluate(() => { const sb = SB, es = ESPACE; SB = SB || {}; ESPACE = 'e-test'; const cle = fileCle(), mets = h => localStorage.setItem(cle, JSON.stringify({ 'biens/b1': { v: {}, t: 1, h } })), r = {};
    mets(Date.now()); r.frais = sousTitreEspace(); mets(Date.now() - 6000); r.vieux = sousTitreEspace(); mets(Date.now()); ENVOI_KO = true; r.echec = sousTitreEspace(); ENVOI_KO = false;
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }); r.coupe = sousTitreEspace(); delete navigator.onLine; localStorage.removeItem(cle); r.vide = sousTitreEspace(); SB = sb; ESPACE = es; return r; });
  t(v.frais === 'Enregistrement…' && /1 modif en attente/.test(v.vieux) && /1 modif en attente/.test(v.echec) && /1 modif en attente/.test(v.coupe) && /Synchronisé/.test(v.vide), 'haut de page : "Enregistrement…", puis orange après 4 s, sans réseau ou dès qu\'un envoi échoue');
  t(!errs.length, 'aucune erreur ' + errs.join(' | '));
  console.log(`${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0); })();
