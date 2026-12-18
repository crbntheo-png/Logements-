// Contribution sur les revenus locatifs (CRL), 2065 page 1 et annexes 2033-D à G, option "frais d'achat en charges" (SCI à l'IS, mode local, horloge fixée, chiffres refaits à la main).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ');
(async () => {
  const b = await chromium.launch(), errs = []; let etat = null;
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    await p.evaluate(e => { if (e) { S = JSON.parse(e); save(); render(); } }, etat); return p;
  }
  /* 4 logements :
     A (1930) 600 + 40 de charges, payé chaque mois de 2026 (12 × 640 = 7 680 encaissés, base 7 200) et 8 mois de 2025 (base 4 800)
     B (2015, moins de 15 ans au 01/01/2026) 500 × 12 : exonéré
     C (1980) 140 + 10 : 12 × 150 = 1 800, pas plus de 1 830 : exonéré
     D (année inconnue) 400 × 12 : pas compté, signalé
     CRL 2026 = 7 200 × 2,5 % = 180 ; acompte 15/12/2026 = 4 800 × 2,5 % = 120 (> 100) ; solde 60. */
  let p = await page(2026, 12, 1);
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Test CRL', siren: '123456789', siege: '1 rue Test 75001 Paris', associes: [{ nom: 'Camille', parts: 60 }, { nom: 'Dominique', parts: 40 }] });
    const bi = (id, annee) => ({ id, nom: 'Logement ' + id, adresse: '1 rue ' + id, cp: '75001', ville: 'Paris', annee });
    S.biens = [bi('A', 1930), bi('B', 2015), bi('C', 1980), bi('D', '')];
    const bx = (id, bienId, hc, ch) => ({ id, nom: 'Loc ' + id, bienId, loyerHC: hc, charges: ch, dateEntree: '2024-01-01', suiviDepuis: '2025-01', jourPaiement: 5, typeBail: 'vide' });
    S.baux = [bx('la', 'A', 600, 40), bx('lb', 'B', 500, 0), bx('lc', 'C', 140, 10), bx('ld', 'D', 400, 0)];
    const pay = (bail, an, m, mt) => { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: bail + an + mm, bailId: bail, mois: an + '-' + mm, montant: mt, date: an + '-' + mm + '-05', mode: 'virement' }); };
    for (let m = 1; m <= 12; m++) { pay('la', 2026, m, 640); pay('lb', 2026, m, 500); pay('lc', 2026, m, 150); pay('ld', 2026, m, 400); if (m <= 8) pay('la', 2025, m, 640); }
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 0, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 };
    save(); });
  let r = await p.evaluate(() => { const c = crlAnnee(2026); return { L: c.locaux.map(l => [l.bienId, l.enc, l.base, l.pourquoi]), base: c.base, total: c.total, base0: c.base0, acompte: c.acompte, solde: c.solde, inconnus: c.inconnus }; });
  ok(`par logement : A 7 680 encaissés / base 7 200 ; B récent ; C 1 800 ≤ 1 830 ; D année inconnue (${JSON.stringify(r.L)})`, JSON.stringify(r.L) === JSON.stringify([['A', 7680, 7200, ''], ['B', 6000, 6000, 'recent'], ['C', 1800, 1680, 'seuil'], ['D', 4800, 4800, 'inconnu']]));
  ok(`CRL 2026 = 180, acompte 120 (base 2025 = 4 800), solde 60, 1 logement à compléter (${JSON.stringify(r)})`, r.base === 7200 && r.total === 180 && r.base0 === 4800 && r.acompte === 120 && r.solde === 60 && r.inconnus === 1);
  r = await p.evaluate(() => { const c = compteResultat(2026); return { L244: c.L[244], d: c.detail['Contribution sur les revenus locatifs (2,5 %)'], crl: c.crl, avant: c.avantIS }; });
  ok(`compte de résultat 2026 : case 244 = 180 (contribution), comptée dans le résultat avant impôt (${JSON.stringify(r)})`, r.L244 === 180 && r.d === 180 && r.crl.total === 180 && r.avant === r2(7680 + 6000 + 1800 + 4800 - 180));
  function r2(n) { return Math.round(n * 100) / 100; }
  // bilan : la dette fiscale prend le solde (60) ; l'acompte (120) compté comme payé, comme ceux de l'impôt
  r = await p.evaluate(() => { S.sci.dispoFin = { 2026: 20000 }; MEMO = null; const a = bilanIS(2026); const f = S.biens.find(x => x.id === 'A'); f.annee = ''; MEMO = null; const z = bilanIS(2026); f.annee = 1930; MEMO = null;
    return { dettes: a.passif.dettesFisc, ecart: a.ecart, dettes0: z.passif.dettesFisc, ecart0: z.ecart, res: a.passif.resultat, res0: z.passif.resultat }; });
  ok(`bilan : résultat −153 (180 de contribution − 27 d'impôt en moins, 15 %) ; dettes fiscales +33 (60 de solde de contribution − 27 d'impôt) ; écart +120 = l'acompte de décembre, pas encore dans la banque (${JSON.stringify(r)})`, r2(r.dettes - r.dettes0) === 33 && r2(r.res0 - r.res) === 153 && r2(r.ecart - r.ecart0) === 120);
  // FEC : écriture CRL 63518 / 447, et le résultat du FEC = case 310
  r = await p.evaluate(() => { const T = construireFEC(2026).texte.split('\r\n').slice(1).map(l => l.split('\t')), v = x => +String(x).replace(',', '.');
    const res = T.filter(x => /^[67]/.test(x[4])).reduce((s, x) => s + v(x[12]) - v(x[11]), 0), crl = T.filter(x => x[4] === '63518').map(x => v(x[11])), c447 = T.filter(x => x[4] === '447').map(x => v(x[12]));
    return { res: Math.round(res * 100) / 100, net: impotIS(2026).net, crl, c447 }; });
  ok(`FEC : 63518 débit 180, 447 crédit 180, résultat du FEC = case 310 (${JSON.stringify(r)})`, JSON.stringify(r.crl) === '[180]' && JSON.stringify(r.c447) === '[180]' && Math.abs(r.res - r.net) < 0.01);
  // liasse : 2065 page 1, cadre E, annexes D à G
  const L = txt(await p.evaluate(() => { liasseIS(2026); const t = document.getElementById('overlay').textContent; fermerDoc(); return t; }));
  const imp = await p.evaluate(() => impotIS(2026));
  ok(`2065 cadre E : recettes nettes soumises à la contribution = 7 200 ; contribution 180, acompte 120, solde 60`, /E\s*Contribution annuelle sur les revenus locatifs : recettes nettes soumises à la contribution de 2,5 %\s*7 200,00/.test(L) && /2,5 % de 7 200,00 €\)\s*180,00/.test(L) && /15\/12\/2026 \(relevé 2571\)\s*120,00/.test(L) && /Solde de contribution avant le 15 mai 2027[^€]*60,00/.test(L));
  ok(`2065 C1 : bénéfice à 15 % = ${imp.rfa} (tout sous 42 500), taux normal 0 ; régime simplifié ; comptabilité informatisée OUI`, new RegExp('Bénéfice imposable à 15 %\\s*' + String(imp.rfa).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',00').test(L) && /taux normal \(25 %\)\s*0,00/.test(L) && /Régime simplifié d'imposition/.test(L) && /OUI · logiciel/.test(L));
  ok('2033-D : 982 = 0, 983 = 0, 984 = 0, 860 = 0, 870 = 0 ; TVA 374 / 378 = 0', /982\s*Déficits restant à reporter[^€]*0,00/.test(L) && /984\s*Déficits reportables\s*0,00/.test(L) && /870\s*Total des déficits/.test(L) && /374\s*Montant de la TVA collectée\s*0,00/.test(L));
  ok('2033-E : pas à remplir (chiffre d\'affaires 20 280 ≤ 152 500)', /2033-E[^]*Pas à remplir : chiffre d'affaires 20 280,00/.test(L));
  ok('2033-F : 901 = 0, 902 = 0, 903 = 2, 904 = 100, 905 = 2, 906 = 100 ; Camille 60 %', /901\s*Nombre d'associés personnes morales\s*0/.test(L) && /903\s*Nombre d'associés personnes physiques\s*2/.test(L) && /904\s*Nombre de parts correspondantes\s*100/.test(L) && /906\s*Total des parts \(902 \+ 904\)\s*100/.test(L) && /Camille[^·]*· 60 %/.test(L));
  ok('2033-G : néant ; 1 logement sans année signalé', /2033-G[^]*Néant/.test(L) && /1 logement sans année de construction/.test(L));
  // carte Comptes et détail
  await p.evaluate(() => { view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); }); await p.waitForTimeout(300);
  let t = txt(await p.locator('#comptesIS').innerText());
  ok('carte Comptes : "Contribution sur les loyers : 180" · 1 logement de plus de 15 ans · acompte 120', /Contribution sur les loyers : 180,00/.test(t) && /2,5 % de 7 200,00 € de loyers \(1 logement de plus de 15 ans\)/.test(t) && /1 année de construction à indiquer/.test(t) && /acompte 120,00/.test(t));
  // tâches : acompte du 15/12, année de construction de D (avec réponse en un geste)
  r = await p.evaluate(() => { const T = taches(); return { ac: T.find(x => x.key === 'crlac-2026'), an: T.find(x => x.key === 'crlan-D'), autres: T.filter(x => /^crlan-/.test(x.key)).map(x => x.key) }; });
  ok(`01/12/2026 : "Acompte de contribution sur les loyers : 120" avant le 15/12 (relevé 2571)`, r.ac && /120,00/.test(txt(r.ac.t)) && /15 décembre 2026|15\/12\/2026/.test(txt(r.ac.d)) && /2571/.test(r.ac.d));
  ok(`"Logement D : construit avant 2011 ?" (seulement D) avec "Oui, avant 2011" (${JSON.stringify(r.autres)})`, r.an && /construit avant 2011/.test(r.an.t) && r.an.acts[0][0] === 'Oui, avant 2011' && JSON.stringify(r.autres) === '["crlan-D"]');
  r = await p.evaluate(() => { crlAnneeVite('D'); MEMO = null; const c = crlAnnee(2026); return { an: S.biens.find(x => x.id === 'D').annee, total: c.total, tache: taches().some(x => x.key === 'crlan-D') }; });
  ok(`"Oui, avant 2011" : D noté 2010, compté : CRL = (7 200 + 4 800) × 2,5 % = 300 ; la tâche disparaît (${JSON.stringify(r)})`, r.an === 2010 && r.total === 300 && !r.tache);
  // dispense d'acompte : 100 € ou moins
  r = await p.evaluate(() => { const keep = S.paiements; S.paiements = S.paiements.filter(x => !(x.bailId === 'la' && x.date < '2025-05')); MEMO = null; const c = crlAnnee(2026); S.paiements = keep; MEMO = null; return [c.base0, c.acompte]; });
  ok(`base 2025 = 4 × 600 = 2 400 → 60 € : pas d'acompte (${r})`, r[0] === 2400 && r[1] === 0);
  // écrans : détail de la contribution, choix des frais d'achat, année de construction
  r = await p.evaluate(() => { docCRL(2026); const d = txt(document.getElementById('overlay').textContent); fermerDoc();
    fraisAcqChoix(); const f = document.getElementById('mform'); const avert = /Garde le choix de ton comptable/.test(f.textContent); f.querySelector('input[value=charges]').checked = true; f.requestSubmit(); const opt = S.sci.fraisAcq;
    fraisAcqChoix(); const g = document.getElementById('mform'); g.querySelector('input[value=actif]').checked = true; g.requestSubmit();
    S.biens.find(x => x.id === 'C').annee = ''; anneeConstruction('C'); const h = document.getElementById('mform'); h.annee.value = '1990'; h.requestSubmit();
    return { d, avert, opt, apres: S.sci.fraisAcq, anC: S.biens.find(x => x.id === 'C').annee };
    function txt(s) { return String(s).replace(/[\u00a0\u202f]/g, ' '); } });
  ok(`détail : par logement, "exonéré : construit en 2015", "Recettes nettes soumises à la contribution (2065, cadre E)" 12 000`, /exonéré : construit en 2015/.test(r.d) && /Recettes nettes soumises à la contribution \(2065, cadre E\)\s*12 000,00/.test(r.d));
  ok(`frais d'achat : avertissement "Garde le choix de ton comptable", option enregistrée puis remise au prix (${JSON.stringify(r)})`, r.avert && r.opt === 'charges' && r.apres === undefined && r.anC === 1990);
  etat = await p.evaluate(() => JSON.stringify(S)); await p.close();
  // 20/04/2027 : solde 2026 (300 − 120 = 180) à payer avec le relevé 2572
  p = await page(2027, 4, 20);
  r = await p.evaluate(() => taches().find(x => x.key === 'crlso-2026'));
  ok(`20/04/2027 : "Solde de contribution sur les loyers 2026 : 180" (2572, 2065 cadre E 12 000)`, r && /180,00/.test(txt(r.t)) && /2572/.test(r.d) && /12 000,00/.test(txt(r.d)));
  // DPE : année de construction lue (texte et base de l'ADEME)
  r = await p.evaluate(() => [anneeConstructionTexte('Période de construction : avant 1948'), anneeConstructionTexte("Année de construction : 1975 Surface"), anneeConstructionTexte('Période de construction : 1948 - 1974'), anneeDpeAdeme({ annee_construction: 1948, periode_construction: 'avant 1948' }), anneeDpeAdeme({ annee_construction: 1975, periode_construction: '1975 - 1977' }), anneeDpeAdeme({ periode_construction: '1983 - 1988' }), lireDpeTexte('Diagnostic de performance énergétique. Année de construction : 1962').annee]);
  ok(`DPE : "avant 1948" → 1947, 1975, "1948 - 1974" → 1974 ; base ADEME 1948 "avant 1948" → 1947, 1975, "1983 - 1988" → 1988 ; lireDpeTexte → 1962 (${r})`, JSON.stringify(r) === '[1947,1975,1974,1947,1975,1988,1962]');
  // frais d'achat : par défaut ajoutés au prix (rien ne change) ; en charges : déduits l'année de l'achat, jamais l'année du comptable
  r = await p.evaluate(() => { S.immos = [{ id: 'f25', bienId: 'A', nature: 'frais', libelle: 'Frais de notaire', valeur: 5000, date: '2025-06-01', duree: 50 }, { id: 'f26', bienId: 'A', nature: 'frais', libelle: 'Droits de mutation', valeur: 8000, date: '2026-03-01', duree: 0 }, { id: 'f26b', bienId: 'A', nature: 'frais', libelle: "Frais d'agence", valeur: 2000, date: '2026-03-01', duree: 0 }];
    MEMO = null; const a = { c244: compteResultat(2026).L[244], c242: compteResultat(2026).L[242], brut: bilanIS(2026).actif.brut, n: immos().length };
    S.sci.fraisAcq = 'charges'; MEMO = null; const c = compteResultat(2026), bl = bilanIS(2026), fec = construireFEC(2026).texte;
    const r = { a, c244: c.L[244], c242: c.L[242], brut: bl.actif.brut, n: immos().length, n2: immos(true).length, fec: /\t6354\t[^\n]*\t8000,00\t/.test(fec) && /\t6226\t[^\n]*\t2000,00\t/.test(fec), dot: dotationsAnnee(2026) };
    delete S.sci.fraisAcq; MEMO = null; return r; });
  ok(`par défaut : frais dans le prix (3 lignes d'immobilisations, brut 15 000) (${JSON.stringify(r.a)})`, r.a.n === 3 && r.a.brut === 15000);
  ok(`en charges : droits de mutation 8 000 en case 244, agence 2 000 en 242 ; la ligne de 2025 (année du comptable) reste au bilan (brut 5 000) ; FEC 6354 et 6226 (${JSON.stringify(r)})`, r2(r.c244 - r.a.c244) === 8000 && r2(r.c242 - r.a.c242) === 2000 && r.brut === 5000 && r.n === 1 && r.n2 === 3 && r.fec && r.dot === 100);
  // IR et nom propre : rien
  r = await p.evaluate(() => { S.sci.regime = 'IR'; MEMO = null; const ir = { crl: crlAnnee(2026), t: taches().some(x => /^crl/.test(x.key)), manque: crlAnneeManque().length, immos: immos().length }; S.sci.regime = 'IS'; return ir; });
  ok(`SCI à l'IR : ni contribution, ni tâche (${JSON.stringify(r)})`, r.crl === null && !r.t && r.manque === 0);
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
