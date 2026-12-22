// Lot "remplacer le comptable" B (mode local, horloge fixée, chiffres refaits à la main) : déclarer en ligne pas à pas (cases de la liasse, arrondis, cases cochées gardées),
// comparaison case par case avec la déclaration du comptable (vert < 10 €, rouge sinon, cause et geste), rapport du gérant, convocation des associés (délai), registre.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ');
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date(2027, 3, 20, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  /* Même SCI que test119 : 1 050 €/mois (1 000 + 50), produits 2026 = 12 600 ; charges 242 = 800, 244 = 1 200, 294 = 2 000, dotations 2 250 ;
     avant impôt 6 350 ; déficit 2 000 imputé ; IS 15 % × 4 350 = 652,50 → 653 ; acomptes 4 000 → trop versé 3 347 ; net 5 697 ; banque 5 600 ; bilan 100 747. */
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123456789', siege: '1 rue Test, 75001 Paris', ville: 'Paris', gerant: 'Camille',
      associes: [{ nom: 'Camille', parts: 60, email: 'camille@exemple.fr' }, { nom: 'Dominique', parts: 40, email: 'dominique@exemple.fr' }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }];
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide' }];
    for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
    const d = (id, date, montant, categorie) => S.depenses.push({ id, date, montant, categorie, bienId: 'b1', libelle: categorie });
    d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
    d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
    S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 5000, resultat: 3000, emprunts: 70000, cca: 20000, dettes: 0, creances: 0, dispo: 12000, deficits: 2000, is: 4000 };
    S.sci.dispoFin = { 2026: 5600 }; save(); view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); });
  await p.waitForTimeout(300);
  let r = await p.evaluate(() => { const b = bilanIS(2026); return [b.ecart, impotIS(2026).net]; });
  ok(`départ identique à test119 : bilan équilibré, net 5 697 (${r})`, r[0] === 0 && r[1] === 5697);

  // ---------- 1. Les cases de la liasse, dans l'ordre du site ----------
  ok('arrondi fiscal : 2,5 → 3 ; −2,5 → −3 ; 1 234,49 → 1 234 ; 652,50 → 653', await p.evaluate(() => arrondiFiscal(2.5) === 3 && arrondiFiscal(-2.5) === -3 && arrondiFiscal(1234.49) === 1234 && arrondiFiscal(652.5) === 653));
  r = await p.evaluate(() => { const L = casesLiasse(2026), g = k => { const x = L.find(i => i.k === k); return x ? (x.v !== undefined ? x.v : x.t) : 'absent'; };
    return { forms: [...new Set(L.map(x => x.f))], A: [g('2033-A:028'), g('2033-A:030'), g('2033-A:084'), g('2033-A:173'), g('2033-A:180')], tot180: L.find(i => i.k === '2033-A:180').total, B: [g('2033-B:218'), g('2033-B:242'), g('2033-B:244'), g('2033-B:254'), g('2033-B:294'), g('2033-B:306'), g('2033-B:310'), g('2033-B:312'), g('2033-B:360'), g('2033-B:370')],
      C: [g('2033-C:430'), g('2033-C:436'), g('2033-C:452'), g('2033-C:456'), g('2033-C:520'), g('2033-C:522'), g('2033-C:526')], D: [g('2033-D:982'), g('2033-D:983'), g('2033-D:870')], F: [g('2033-F:905'), g('2033-F:906')],
      c15: (L.find(i => i.f === '2065' && i.c === 'C1' && /15 %/.test(i.l)) || {}).v, cN: (L.find(i => i.f === '2065' && i.c === 'C1' && /normal/.test(i.l)) || {}).v,
      p2572: L.filter(i => i.f === '2572').map(i => i.l + '=' + i.v) }; });
  ok(`ordre du site : annexes d'abord, puis 2065-BIS, 2065, paiement 2572 (${r.forms.join(' ')})`, /^2033-A 2033-B 2033-C 2033-D (2033-E )?2033-F (2033-G )?2065-BIS 2065 2572$/.test(r.forms.join(' ')));
  ok(`2033-A : 028 = 105 000, 030 = 14 250, 084 = 5 600, 173 = 20 000, 180 = 100 747 (total) (${r.A})`, r.A.join() === '105000,14250,5600,20000,100747' && r.tot180);
  ok(`2033-B : 218 = 12 600, 242 = 800, 244 = 1 200, 254 = 2 250, 294 = 2 000, 306 = 653, 310 = 5 697, 312 = 6 350, 360 = 2 000, 370 = 4 350 (${r.B})`, r.B.join() === '12600,800,1200,2250,2000,653,5697,6350,2000,4350');
  ok(`2033-C : constructions 430 = 100 000 début, 436 = 100 000 fin ; agencements 452 = 5 000 ajoutés, 456 = 5 000 ; amortissements 520 = 12 000, 522 = 2 000, 526 = 14 000 (${r.C})`, r.C.join() === '100000,100000,5000,5000,12000,2000,14000');
  ok(`2033-D : 982 = 2 000, 983 = 2 000, 870 = 0 ; 2033-F : 2 associés, 100 parts (${r.D} ; ${r.F})`, r.D.join() === '2000,2000,0' && r.F.join() === '2,100');
  ok(`2065 C1 : 4 350 à 15 %, 0 au taux normal (${r.c15}, ${r.cN})`, r.c15 === 4350 && r.cN === 0);
  ok(`paiement 2572 : impôt 653, acomptes 4 000, trop versé 3 347 (${r.p2572.join(' | ')})`, r.p2572.some(x => /^Impôt sur les sociétés.*=653$/.test(x)) && r.p2572.some(x => /^Acomptes déjà dus.*=4000$/.test(x)) && r.p2572.some(x => /^Trop versé.*=3347$/.test(x)));

  // ---------- 2. L'écran "Déclarer en ligne, pas à pas" ----------
  let t = txt(await p.locator('#comptesIS').innerText());
  ok('carte Comptes 2026 : "🖥️ Déclarer en ligne, pas à pas" et "🔎 Comparer avec le comptable"', /Déclarer en ligne, pas à pas/.test(t) && /Comparer avec le comptable/.test(t));
  r = await p.evaluate(() => { const T = taches().find(x => x.key === 'fisc-2072-2027'); return T && T.acts.map(a => a[1]); });
  ok(`tâche de la 2065 : 1er bouton inchangé (liasse), puis "Déclarer pas à pas" (${r})`, r && r[0] === 'liasseIS(2026)' && r[1] === 'declarerEnLigne(2026)');
  await p.evaluate(() => declarerEnLigne(2026)); await p.waitForTimeout(250);
  t = txt(await p.evaluate(() => document.getElementById('overlay').textContent));
  r = await p.evaluate(() => ({ lien: (document.querySelector('#overlay a.btn.primary') || {}).href, n: document.querySelectorAll('#overlay .efi-l').length, sec: document.querySelectorAll('#overlay .efi-f').length }));
  ok(`écran : lien vers l'espace professionnel, chemin "Déclarer et payer › Résultat › Déclarer", ${r.sec} formulaires, ${r.n} cases à taper`, /cfspro\.impots\.gouv\.fr/.test(r.lien) && /Déclarer et payer › Résultat › Déclarer/.test(t) && r.sec >= 9 && r.n >= 25);
  ok(`téléphone 390 px : pas de défilement de côté (${await p.evaluate(() => document.documentElement.scrollWidth)})`, await p.evaluate(() => document.documentElement.scrollWidth <= 390 && [...document.querySelectorAll('#overlay .efi-l')].filter(e => e.offsetParent).every(e => e.scrollWidth <= e.clientWidth + 1)));
  if (process.env.SHOT) console.log(await p.evaluate(() => [...document.querySelectorAll('#overlay .efi-l')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 40) + ' ' + e.scrollWidth + '/' + e.clientWidth)));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/efi.png' });
  ok('pièges : arrondis, case vide = 0 / Néant, brouillon pas un dépôt, certificat, solde 2572 ; pourquoi pas d\'envoi direct (EDI)', /arrondis à l'euro le plus proche/.test(t) && /Néant/.test(t) && /brouillon 2 mois/.test(t) && /certificat de dépôt/.test(t) && /2572/.test(t) && /partenaires agréés/.test(t));
  ok('2033-G sans rien : "Rien à taper … Néant" ; cases à 0 regroupées (laisse vide)', await p.evaluate(() => { const s = [...document.querySelectorAll('#overlay .efi-f')].find(x => /2033-G/.test(x.querySelector('summary').textContent)); return s && /Rien à taper/.test(s.textContent) && /Néant/.test(s.textContent); }) && /laisse/.test(t));
  await p.evaluate(() => { const bt = document.querySelector('#overlay .efi-l button[data-k="2033-B:218"]'); bt.click(); }); await p.waitForTimeout(150);
  r = await p.evaluate(() => ({ coche: document.querySelector('#overlay input[data-k="2033-B:218"]').checked, s: (S.sci.efi || {})[2026], prog: document.getElementById('efiProg').textContent, v: document.querySelector('#overlay button[data-k="2033-B:218"]').dataset.v }));
  ok(`"📋 Copier" sur la case 218 : copie "12600" sans espace ni centimes, la case se coche et c'est gardé (${JSON.stringify(r.s)}, "${r.prog}")`, r.coche && r.v === '12600' && r.s && r.s['2033-B:218'] === 1 && /^1 case faite sur \d+/.test(r.prog));
  await p.evaluate(() => { closeOverlay(); declarerEnLigne(2026); }); await p.waitForTimeout(200);
  ok('rouvert plus tard : la case 218 est toujours cochée', await p.evaluate(() => document.querySelector('#overlay input[data-k="2033-B:218"]').checked && !document.querySelector('#overlay input[data-k="2033-B:242"]').checked));
  await p.evaluate(() => { document.querySelector('#overlay input[data-k="2033-B:218"]').click(); }); await p.waitForTimeout(100);
  ok('décocher : retiré', await p.evaluate(() => !((S.sci.efi || {})[2026] || {})['2033-B:218']));
  await p.evaluate(() => declarationDeposee(2026)); await p.waitForTimeout(150);
  ok('"✓ C\'est déposé" : la tâche de la 2065 est faite, bouton "Ranger le certificat" proposé', await p.evaluate(() => !!S.faits['fisc-2072-2027'] && !taches().some(x => x.key === 'fisc-2072-2027' && !x.done)) && /Ranger le certificat/.test(txt(await p.locator('body').innerText())));

  // ---------- 3. Comparer avec la déclaration du comptable ----------
  /* Texte du PDF du comptable simulé (lignes pdf.js : libellé, case, montant) à partir de la liasse de l'appli, avec 3 différences :
     242 = 1 300 (appli 800 : écart −500, rouge), 084 = 5 605 (écart −5, vert), 040 = 15 (case que l'appli n'a pas : rouge, 15 ≥ 10). */
  r = await p.evaluate(() => { const A = casesLiasse(2026), num = v => String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), L = [['Exercice N clos le 31/12/2026']];
    A.filter(x => /^\d{3}$/.test(x.c) && x.v !== undefined && x.v !== 0).forEach(x => { const v = x.c === '242' ? 1300 : x.c === '084' ? 5605 : x.v; L.push([x.l.slice(0, 40), x.c, v < 0 ? '(' + num(v) + ')' : num(v)]); });
    L.push(['Immobilisations financières', '040', '15']);
    const lu = lireLiasseLignes(L, A.map(x => x.c).filter(c => /^\d{3}$/.test(c))), R = ecartsLiasse(A, lu.cases), g = c => R.find(x => x.c === c) || {};
    afficherComparaison(2026, A, lu, 'Liasse 2026 du comptable.pdf');
    return { an: lu.an, r242: g('242'), r084: g('084'), r040: g('040'), r218: g('218'), r180: g('180'), rouges: R.filter(x => !x.ok).map(x => x.c), html: document.getElementById('overlay').innerText }; });
  ok(`PDF lu : exercice 2026 ; 218 = 12 600 des deux côtés (écart 0, vert) (${JSON.stringify(r.r218)})`, r.an === 2026 && r.r218.cpt === 12600 && r.r218.ecart === 0 && r.r218.ok);
  ok(`242 : appli 800, comptable 1 300, écart −500 rouge ; 084 : écart −5 vert (< 10 €) ; 040 : 15 € seulement chez le comptable, rouge`, r.r242.app === 800 && r.r242.cpt === 1300 && r.r242.ecart === -500 && !r.r242.ok && r.r084.ecart === -5 && r.r084.ok && r.r040.cpt === 15 && !r.r040.ok);
  ok(`seulement 242 et 040 en rouge (${r.rouges})`, r.rouges.sort().join() === '040,242');
  t = txt(r.html);
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '/cmp.png' });
  ok(`comparaison sur téléphone : pas de défilement de la page (${await p.evaluate(() => document.documentElement.scrollWidth)})`, await p.evaluate(() => document.documentElement.scrollWidth <= 390));
  ok('tableau : "2 écarts à regarder", cause probable de 242 (une facture manque…) et geste "Voir les dépenses"', /2 écarts à regarder/.test(t) && /Autres charges : une facture manque/.test(t) && /Voir les dépenses/.test(t));
  await p.evaluate(() => { const bt = [...document.querySelectorAll('#overlay .cmp-l button')].find(x => /Voir les dépenses/.test(x.textContent)); bt.click(); }); await p.waitForTimeout(300);
  ok('le geste ouvre Compta › Dépenses 2026', await p.evaluate(() => location.hash === '#compta' && view.comptaOnglet === 'depenses' && view.comptaAnnee === 2026 && document.getElementById('overlay').hidden));
  r = await p.evaluate(() => { const A = casesLiasse(2026), L = [['clos le 31/12/2026'], ...A.filter(x => /^\d{3}$/.test(x.c) && x.v).map(x => [x.l, x.c, String(Math.abs(x.v))])]; const lu = lireLiasseLignes(L, A.map(x => x.c));
    const R = afficherComparaison(2026, A, lu, 'x.pdf'), t1 = document.getElementById('overlay').innerText; closeOverlay();
    afficherComparaison(2026, A, { cases: lu.cases, an: 2025 }, 'x.pdf'); const t2 = document.getElementById('overlay').innerText; closeOverlay(); return [R.every(x => x.ok), t1, t2]; });
  ok('tout pareil : "✅ Tout concorde", "Tu peux faire 2027 sans lui"', r[0] && /Tout concorde/.test(r[1]) && /faire 2027 sans lui/.test(txt(r[1])));
  ok('PDF d\'un autre exercice : "Ce PDF est l\'exercice 2025, pas 2026"', /Ce PDF est l'exercice 2025, pas 2026/.test(r[2]));
  ok('SCI à l\'IR : pas de comparaison de liasse', await p.evaluate(async () => { S.sci.regime = 'IR'; await comparerComptable(2026); const o = document.getElementById('overlay').hidden; S.sci.regime = 'IS'; return o; }));

  // ---------- 4. Assemblée : convocation, rapport du gérant, PV, registre ----------
  await p.evaluate(() => { view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); }); await p.waitForTimeout(200);
  t = txt(await p.locator('#carteAG').innerText());
  ok(`carte Assemblée générale : avant le 30 juin 2027, gros bouton "✉️ Convoquer les associés" (${t.split('\n').slice(0, 3).join(' / ')})`, /Avant le 30 juin 2027/.test(t) && /Convoquer les associés/.test(t));
  r = await p.evaluate(() => { S.sci.agAvant = '05-31'; MEMO = null; const T = taches().find(x => x.key === 'fisc-ag-2027'); delete S.sci.agAvant; MEMO = null; return T && T.acts.map(a => a[0] + '|' + a[1]); });
  ok(`tâche AG (statuts : avant le 31/05, donc dès le 01/04) : "✉️ Convoquer les associés" d'abord, "Préparer le procès-verbal" toujours là (${r})`, r && /Convoquer les associés\|preparerAG\(2026\)/.test(r[0]) && r.some(a => /pvAG\(2026\)/.test(a)));
  await p.evaluate(() => preparerAG(2026)); await p.waitForTimeout(200);
  r = await p.evaluate(() => document.querySelector('#mform [name=date]').value);
  ok(`date proposée : aujourd'hui + 15 jours + 1 = 06/05/2027 (${r})`, r === '2027-05-06');
  await p.fill('#mform [name=date]', '2027-04-30'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(200);
  ok('AG le 30/04 (10 jours) : refusé, "Trop tôt … au plus tôt le 5 mai 2027", rien d\'enregistré', /Trop tôt/.test(txt(await p.locator('body').innerText())) && /5 mai 2027/.test(txt(await p.locator('body').innerText())) && await p.evaluate(() => !S.sci.ag));
  await p.fill('#mform [name=date]', '2027-05-10'); await p.fill('#mform [name=delai]', '30'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(200);
  ok('statuts à 30 jours : le 10/05 est refusé aussi', /Trop tôt : il faut 30 jours/.test(txt(await p.locator('body').innerText())) && await p.evaluate(() => !S.sci.ag));
  await p.fill('#mform [name=delai]', '15'); await p.fill('#mform [name=heure]', '18:30'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(500);
  const doc = txt(await p.evaluate(() => document.getElementById('overlay').innerText));
  ok('dossier envoyé aux associés : convocation (date, heure, lieu, ordre du jour), rapport de la gérance, comptes, texte des résolutions', /Convocation à l'assemblée générale ordinaire annuelle/i.test(doc) && /10 mai 2027 à 18 h 30/.test(doc) && /au siège social/.test(doc) && /Rapport de la gérance sur l'exercice 2026/i.test(doc) && /Comptes de l'exercice 2026/i.test(doc) && /Texte des résolutions proposées/i.test(doc));
  ok('rapport : 1 logement, 100 % occupé (12 mois sur 12), loyers encaissés 12 000 (hors charges), charges 600', /Logements détenus\s*1/.test(doc) && /100 % \(12 mois loués sur 12\)/.test(doc) && /Loyers encaissés \(hors charges\)\s*12 000,00/.test(doc) && /payées par les locataires\s*600,00/.test(doc));
  ok('rapport : travaux 5 000 + 500 = 5 500 ; produits 12 600, charges 6 250, avant impôt 6 350, IS 653, bénéfice 5 697', /Total des travaux\s*5 500,00/.test(doc) && /12 600,00/.test(doc) && /Charges\s*6 250,00/.test(doc) && /Résultat avant impôt\s*6 350,00/.test(doc) && /Impôt sur les sociétés\s*653,00/.test(doc) && /Bénéfice de l'exercice\s*5 697,00/.test(doc));
  ok('rapport : trésorerie 5 600, emprunts 64 000, comptes courants 20 000 ; trop versé 3 347', /Trésorerie \(banque\)\s*5 600,00/.test(doc) && /Emprunts restant dus\s*64 000,00/.test(doc) && /Comptes courants des associés\s*20 000,00/.test(doc) && /trop versé à récupérer : 3 347,00/.test(doc));
  ok('rapport (art. 1856, prévisible) : loyers attendus 2027 = 12 × 1 050 = 12 600 ; résultat prévisible 12 600 − 6 250 = 6 350', /loyers attendus pour 2027 sont d'environ 12 600,00/.test(doc) && /résultat prévisible 2027 est d'environ 6 350,00/.test(doc));
  ok('faits marquants trouvés seuls (travaux de 5 000 €), affectation proposée (report à nouveau), quitus demandé', /Travaux : Travaux d'amélioration \(5 000,00/.test(doc) && /affecter le bénéfice de 5 697,00 € au compte « report à nouveau »/.test(doc) && /donner quitus/.test(doc));
  r = await p.evaluate(() => ({ to: (document.getElementById('maildest') || {}).value, env: (S.envois || []).length, ag: S.sci.ag[2026] }));
  ok(`rien envoyé : aperçu avec destinataire modifiable (Dominique, pas le gérant) (${r.to})`, r.to === 'dominique@exemple.fr' && !r.env && !r.ag.convoqueLe && r.ag.date === '2027-05-10' && r.ag.heure === '18:30');
  await p.evaluate(() => document.getElementById('dsent').click()); await p.waitForTimeout(250);
  ok('"Envoyé en recommandé" : date de convocation notée', await p.evaluate(() => S.sci.ag[2026].convoqueLe === '2027-04-20'));
  await p.evaluate(() => { location.hash = 'compta'; render(); }); await p.waitForTimeout(200);
  t = txt(await p.locator('#carteAG').innerText());
  ok('carte : "Convoqués le 20/04/2027 pour le 10/05/2027", bouton suivant "📝 Préparer le procès-verbal"', /Convoqués le 20\/04\/2027 pour le 10\/05\/2027/.test(t) && /Préparer le procès-verbal/.test(t));
  r = await p.evaluate(() => { pvAG(2026); const f = document.getElementById('mform'); const v = [f.date.value, f.heure.value, f.resultat.value]; closeOverlay(); return v; });
  ok(`PV pré-rempli avec la date et l'heure de la convocation, résultat 5 697 (${r})`, r[0] === '2027-05-10' && r[1] === '18:30' && +r[2] === 5697);
  await p.evaluate(() => preparerAG(2026, 'rapport')); await p.waitForTimeout(200);
  ok('rapport seul : pas de date à donner', await p.evaluate(() => !document.querySelector('#mform [name=date]')));
  await p.fill('#mform [name=persp]', 'Ravalement prévu en 2028.'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(400);
  t = txt(await p.evaluate(() => document.getElementById('overlay').innerText));
  ok('rapport seul : "Rapport de la gérance", perspectives ajoutées, pas de convocation', /Rapport de la gérance sur l'exercice 2026/i.test(t) && /Ravalement prévu en 2028/.test(t) && !/Convocation à l'assemblée/i.test(t));
  await p.evaluate(() => { fermerDoc(); registreDecisions(); }); await p.waitForTimeout(150);
  t = txt(await p.evaluate(() => document.getElementById('overlay').textContent));
  ok('registre des décisions : "Comptes 2026 · AG du 10/05/2027 · convoqués le 20/04/2027 · PV pas rangé" + "Ranger le PV signé" ; registre coté et paraphé expliqué', /Comptes 2026/.test(t) && /AG du 10\/05\/2027/.test(t) && /convoqués le 20\/04\/2027/.test(t) && /PV pas rangé/.test(t) && /Ranger le PV signé/.test(t) && /coté et paraphé/.test(t));
  await p.evaluate(() => closeOverlay());
  // SCI à l'IR : rapport sans impôt sur les sociétés, résultat réparti
  r = await p.evaluate(() => { S.sci.regime = 'IR'; MEMO = null; const h = htmlRapportGestion(2026, { faits: '' }); S.sci.regime = 'IS'; MEMO = null; return h; });
  ok('SCI à l\'IR : rapport "impôt sur le revenu", résultat réparti entre associés (Camille / Dominique)', /soumise à l'impôt sur le revenu/.test(r) && /Camille : /.test(r) && /Dominique : /.test(r) && !/Impôt sur les sociétés/.test(r));

  r = await p.evaluate(() => { const o = S.sci.ouverture; delete S.sci.ouverture; MEMO = null; const h = htmlRapportGestion(2026, { faits: '' }); S.sci.ouverture = o; MEMO = null; return h; });
  ok('SCI à l\'IS sans bilan de départ : rapport "résultat indicatif", jamais "impôt sur le revenu"', /Résultat indicatif/.test(r) && !/soumise à l'impôt sur le revenu/.test(r));

  // ---------- 5. IR et nom propre : l'écran pas à pas ----------
  r = await p.evaluate(() => { S.sci.regime = 'IR'; MEMO = null; const L = casesDeclaration(2026), h = aideDeclaration(2026, [], { loyers: 12000, charges: 600 }); S.sci.regime = 'IS'; MEMO = null; return { L: L.map(x => x.l + '=' + x.v), h }; });
  ok(`SCI à l'IR (2072-S) : loyers 12 000, charges 600, forfait 20, assurance 300, intérêts 2 000 ; bouton dans "Pour ta déclaration" (${r.L.slice(0, 4).join(' | ')})`, r.L[0] === 'Loyers bruts encaissés=12000' && r.L[1] === 'Charges payées par les locataires (recette et dépense)=600' && /forfait 20 € × 1\)=20$/.test(r.L[2]) && r.L.includes("Primes d'assurance=300") && r.L.includes("Intérêts d'emprunt et assurance emprunteur=2000") && /Déclarer en ligne, pas à pas/.test(r.h));
  r = await p.evaluate(() => { S.sci.forme = 'perso'; MEMO = null; const L = casesDeclaration(2026), h = declaration2044(2026); S.sci.forme = 'sci'; MEMO = null; return { L: L.map(x => x.k + '=' + x.v), h }; });
  /* nom propre, location vide au réel : 211 = 12 000 ; frais 222 = 20, 223 = 300, 224 = 500 + 5 000, 227 = 1 200 → 240 = 7 020 ; 250 = 2 000 ; 261 = 12 000 − 7 020 − 2 000 = 2 980 = 4BA */
  ok(`nom propre (2044) : 211 = 12 000, 240 = 7 020, 250 = 2 000, 261 = 2 980, 2042 4BA = 2 980 ; bouton dans "Ta déclaration de revenus" (${r.L.join(' | ')})`, r.L.includes('2044:211=12000') && r.L.includes('2044:240=7020') && r.L.includes('2044:250=2000') && r.L.includes('2044:261=2980') && r.L.includes('2042:4BA=2980') && /Déclarer en ligne, pas à pas/.test(r.h));

  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
