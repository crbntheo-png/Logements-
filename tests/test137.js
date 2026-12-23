// Vente d'un bien (IS : plus-value professionnelle, sortie de l'actif, liasse, FEC ; IR / nom propre / LMNP : plus-value des particuliers),
// report en arrière des déficits, exercice de moins de 12 mois, 2033-E valeur ajoutée, case 195, paiement 2571 / 2572 séparé en 444 / 447.
// Mode local, horloge fixée, chiffres refaits à la main (sources dans docs/compta.md).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ');
(async () => {
  const b = await chromium.launch(), errs = [];
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    return p;
  }
  let p = await page(2027, 6, 1);
  /* ===== 1. Vente à l'IS =====
     Terrain 20 000 + gros œuvre 100 000 sur 50 ans, mis en service le 01/01/2020 : 2 000 par an, 12 000 amortis au 31/12/2025.
     Vendu le 01/07/2026 150 000, frais 5 000. Dotation 2026 jusqu'à la vente : 2 000 × 180/360 = 1 000 ; amortis 13 000.
     Valeur nette comptable = 120 000 − 13 000 = 107 000 ; plus-value = 150 000 − 5 000 − 107 000 = 38 000.
     Loyers 1 000 de janvier à juin = 6 000. Résultat 2026 = 6 000 − 5 000 − 1 000 + 150 000 − 107 000 = 43 000.
     Impôt = 42 500 × 15 % + 500 × 25 % = 6 375 + 125 = 6 500 ; sans la vente : (6 000 − 2 000) × 15 % = 600 → 5 900 de plus.
     Prêt 60 000 à 0 % sur 120 mois (500 par mois depuis le 05/01/2021) : 66 échéances payées → 27 000 remboursés par le notaire.
     Reste à la SCI = 150 000 − 5 000 − 27 000 − 5 900 = 112 100. */
  let r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Vente', siren: '123456789', associes: [{ nom: 'Camille', parts: 100 }] });
    S.biens = [{ id: 'A', nom: 'Maison A', annee: 2020, dateAchat: '2020-01-01' }];
    S.baux = [{ id: 'la', nom: 'Loc A', bienId: 'A', loyerHC: 1000, charges: 0, dateEntree: '2025-01-01', dateSortie: '2026-06-30', suiviDepuis: '2026-01', jourPaiement: 5, typeBail: 'vide' }];
    for (let m = 1; m <= 6; m++) S.paiements.push({ id: 'p' + m, bailId: 'la', mois: '2026-0' + m, montant: 1000, date: '2026-0' + m + '-05' });
    S.immos = [{ id: 't', bienId: 'A', nature: 'terrain', libelle: 'Terrain', valeur: 20000, date: '2020-01-01', duree: 0 }, { id: 'g', bienId: 'A', nature: 'gros', libelle: 'Gros oeuvre', valeur: 100000, date: '2020-01-01', duree: 50 }];
    S.prets = [{ id: 'pr', banque: 'CA', bienId: 'A', montant: 60000, taux: 0, duree: 120, premiere: '2021-01-05', assurance: 0, differe: 0 }];
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 30000, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 };
    S.sci.dispoFin = { 2026: 50000 }; save(); MEMO = null;
    const sans = { bl: bilanIS(2026), is: impotIS(2026).is };
    const c = calculVente(bien('A'), { date: '2026-07-01', prix: 150000, frais: 5000, prets: ['pr'] });
    vendreBien('A'); const f = document.getElementById('mform'); f.prix.value = '150000'; f.frais.value = '5000'; f.date.value = '2026-07-01'; f.dispatchEvent(new Event('input')); const vu = document.getElementById('venteCalc').textContent.replace(/[\u00a0\u202f]/g, ' '); f.requestSubmit(); MEMO = null;
    const cr = compteResultat(2026), imp = impotIS(2026), bl = bilanIS(2026), T = construireFEC(2026).texte.split('\r\n').slice(1).map(l => l.split('\t')), v = x => +String(x).replace(',', '.');
    const somme = (cpt, col) => Math.round(T.filter(x => x[4] === cpt).reduce((s, x) => s + v(x[col]), 0) * 100) / 100, res = Math.round(T.filter(x => /^[67]/.test(x[4])).reduce((s, x) => s + v(x[12]) - v(x[11]), 0) * 100) / 100;
    liasseIS(2026); const L = document.getElementById('overlay').textContent.replace(/[\u00a0\u202f]/g, ' '); fermerDoc();
    return { c, vu, vente: bien('A').vente, rb: S.prets[0].rembourseLe, dot: dotationsAnnee(2026), cr: { L: cr.L, avant: cr.avantIS, v: cr.ventes }, is: imp.is, sansIs: sans.is, bl: { brut: bl.actif.brut, amort: bl.actif.amort, emp: bl.passif.emprunts, ecart: bl.ecart }, sansBl: { ecart: sans.bl.ecart },
      fec: { c775: somme('775', 12), c675: somme('675', 11), c164: somme('164', 11), c512: T.filter(x => x[4] === '512' && /^V/.test(x[8])).reduce((s, x) => s + v(x[11]), 0), c2131: somme('2131', 12), c28131: somme('28131', 11), res, net: imp.net }, L,
      bl27: bilanIS(2027).actif.brut, dot27: dotationsAnnee(2027), crd27: crdPret(S.prets[0], new Date(2027, 0, 1)), mens: mensualitePret(S.prets[0]) }; });
  ok(`simulation : valeur nette 107 000, plus-value 38 000, prêt 27 000, impôt en plus 5 900, reste 112 100 (${JSON.stringify(r.c)})`, r.c.vnc === 107000 && r.c.pv === 38000 && r.c.crd === 27000 && r.c.impot === 5900 && r.c.net === 112100);
  ok('écran "Vendre" : le calcul s\'affiche (reste à la SCI 112 100)', /Reste à la SCI\s*112 100,00/.test(r.vu) && /Plus-value de la SCI\s*38 000,00/.test(r.vu));
  ok(`enregistrée : vente du 01/07/2026, prêt soldé ce jour-là (${JSON.stringify(r.vente)}, ${r.rb})`, r.vente && r.vente.date === '2026-07-01' && r.vente.prix === 150000 && r.vente.crd === 27000 && r.rb === '2026-07-01');
  ok(`dotation 2026 jusqu'à la vente : 1 000 ; 2027 : 0 (${r.dot}, ${r.dot27})`, r.dot === 1000 && r.dot27 === 0);
  ok(`compte de résultat : 242 = 5 000 (frais), 290 = 150 000, 300 = 107 000, résultat 43 000, impôt 6 500 (sans la vente 600) (${JSON.stringify(r.cr.L)}, ${r.cr.avant}, ${r.is}, ${r.sansIs})`, r.cr.L[242] === 5000 && r.cr.L[290] === 150000 && r.cr.L[300] === 107000 && r.cr.avant === 43000 && r.is === 6500 && r.sansIs === 600);
  ok(`bilan 2026 : biens 0, amortissements 0, emprunt 0 ; écart − 121 000 = 118 000 reçus du notaire + 3 000 d'échéances qui n'auront pas lieu (${JSON.stringify(r.bl)} / ${JSON.stringify(r.sansBl)})`, r.bl.brut === 0 && r.bl.amort === 0 && r.bl.emp === 0 && Math.round((r.bl.ecart - r.sansBl.ecart) * 100) / 100 === -121000);
  ok(`FEC : 775 = 150 000, 675 = 107 000, 164 = 27 000 (+ échéances), banque 118 000, 2131 sorti 100 000, 28131 sorti 13 000 ; résultat du FEC = case 310 (${JSON.stringify(r.fec)})`, r.fec.c775 === 150000 && r.fec.c675 === 107000 && r.fec.c164 >= 27000 && r.fec.c512 === 118000 && r.fec.c2131 === 100000 && r.fec.c28131 === 13000 && Math.abs(r.fec.res - r.fec.net) < 0.01);
  ok('liasse : 2033-B 290 / 300, 2033-C diminutions 100 000 et 13 000, cadre III 120 000 / 13 000 / 107 000 / 150 000 / 43 000, renvoi 184 = 150 000', /290\s*Produits exceptionnels[^€]*150 000,00/.test(r.L) && /300\s*Charges exceptionnelles[^€]*107 000,00/.test(r.L) && /Constructions[^€]*100 000,00 €0,00 €100 000,00 €0,00 €/.test(r.L) && /12 000,00 €1 000,00 €13 000,00 €0,00 €/.test(r.L) && /cases 578 \/ 580 \/ 582 \/ 584 \/ 586120 000,00 €13 000,00 €107 000,00 €150 000,00 €43 000,00 €/.test(r.L) && /184\s*Prix de vente[^€]*150 000,00/.test(r.L));
  ok(`2027 : plus rien au bilan, prêt à 0, mensualité 0 (${r.bl27}, ${r.crd27}, ${r.mens})`, r.bl27 === 0 && r.crd27 === 0 && r.mens === 0);
  /* 1 bis. Lot d'un immeuble (2 lots, mêmes tantièmes) vendu le 01/07/2026 : la moitié des lignes sort.
     Dotation 2026 = 1 000 (moitié restante, année pleine) + 500 (moitié vendue, 6 mois) = 1 500 ; brut fin 2026 = 60 000. */
  r = await p.evaluate(() => { S.biens = [{ id: 'I', nom: 'Immeuble', immeuble: true, type: 'Immeuble (regroupe des lots)' }, { id: 'L1', nom: 'Lot 1', immeubleId: 'I', tantiemes: 500 }, { id: 'L2', nom: 'Lot 2', immeubleId: 'I', tantiemes: 500 }];
    S.immos.forEach(l => l.bienId = 'I'); S.prets = []; S.baux = []; S.paiements = []; S.biens.find(x => x.id === 'L1').vente = { date: '2026-07-01', prix: 80000, frais: 0, prets: [] }; MEMO = null;
    const v = ventesAnnee(2026)[0]; return { dot: dotationsAnnee(2026), brut: bilanIS(2026).actif.brut, amort: bilanIS(2026).actif.amort, vnc: v.vnc, pv: v.pv }; });
  ok(`lot vendu : dotation 1 500, brut 60 000, amortis 7 000 (6 000 + 1 000) ; valeur nette du lot 60 000 − 6 500 = 53 500, plus-value 26 500 (${JSON.stringify(r)})`, r.dot === 1500 && r.brut === 60000 && r.amort === 7000 && r.vnc === 53500 && r.pv === 26500);

  /* ===== 2. Plus-value des particuliers (sources : service-public F10864, BOI-RFPI-TPVIE-20) ===== */
  r = await p.evaluate(() => [anneesPleines('2020-01-15', '2026-03-25'), JSON.stringify(abattementsPV(10)), JSON.stringify(abattementsPV(25)), JSON.stringify(abattementsPV(22)), JSON.stringify(abattementsPV(30)), JSON.stringify(abattementsPV(5)), surtaxePV(103400), surtaxePV(61000), surtaxePV(55000), surtaxePV(50000), surtaxePV(300000)]);
  ok(`détention 15/01/2020 → 25/03/2026 : 6 ans (exemple BOFiP) ; 10 ans : 30 % / 8,25 % ; 25 ans : 100 % / 55 % ; 22 ans : 100 % / 28 % ; 30 ans : 100 % / 100 % ; 5 ans : 0 (${r.slice(0, 6)})`, r[0] === 6 && r[1] === '{"ir":0.3,"ps":0.0825}' && r[2] === '{"ir":1,"ps":0.55}' && r[3] === '{"ir":1,"ps":0.28}' && r[4] === '{"ir":1,"ps":1}' && r[5] === '{"ir":0,"ps":0}');
  ok(`taxe sur les plus-values élevées : 103 400 → 2 442 (exemple BOFiP), 61 000 → 1 220, 55 000 → 1 100 − 250 = 850, 50 000 → 0, 300 000 → 18 000 (${r.slice(6)})`, r[6] === 2442 && r[7] === 1220 && r[8] === 850 && r[9] === 0 && r[10] === 18000);
  /* SCI à l'IR : acheté 200 000 le 15/03/2010, vendu 395 000 le 01/06/2026, frais 10 000 : 16 ans.
     Frais d'achat forfait 7,5 % = 15 000, travaux forfait 15 % = 30 000 ; plus-value brute = 385 000 − 245 000 = 140 000.
     Abattements : impôt 11 × 6 % = 66 % → 47 600 ; prélèvements 11 × 1,65 % = 18,15 % → 114 590.
     Impôt 19 % = 9 044 ; prélèvements 17,2 % = 19 709 ; pas de taxe (47 600 ≤ 50 000) ; total 28 753 ; reste 385 000 − 28 753 = 356 247. */
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IR', nom: 'SCI IR', associes: [{ nom: 'A', parts: 50 }, { nom: 'B', parts: 50 }] });
    S.biens = [{ id: 'B', nom: 'Appart B', prixAchat: 200000, dateAchat: '2010-03-15' }]; S.baux = [{ id: 'lb', nom: 'Loc B', bienId: 'B', loyerHC: 800, charges: 0, dateEntree: '2024-01-01', suiviDepuis: '2026-01', jourPaiement: 5, typeBail: 'vide' }];
    for (let m = 1; m <= 5; m++) S.paiements.push({ id: 'q' + m, bailId: 'lb', mois: '2026-0' + m, montant: 800, date: '2026-0' + m + '-05' }); save(); MEMO = null;
    const avant = JSON.stringify([resultatAnnee(2026), compteResultat(2026).avantIS]);
    const c = calculVente(bien('B'), { date: '2026-06-01', prix: 395000, frais: 10000, prets: [], achat: 200000, dateAchat: '2010-03-15', fraisAcq: '', travaux: '' });
    vendreBien('B'); const f = document.getElementById('mform'); f.prix.value = '395000'; f.frais.value = '10000'; f.date.value = '2026-06-01'; f.dispatchEvent(new Event('input')); const vu = document.getElementById('venteCalc').textContent.replace(/[\u00a0\u202f]/g, ' '); f.requestSubmit(); MEMO = null;
    return { c, vu, apres: JSON.stringify([resultatAnnee(2026), compteResultat(2026).avantIS]), avant, ventes: ventesAnnee(2026).length, immos: immos().length }; });
  ok(`SCI à l'IR : brute 140 000, 16 ans, 47 600 / 114 590, impôt 9 044 + 19 709 = 28 753, reste 356 247 (${JSON.stringify(r.c)})`, r.c.brute === 140000 && r.c.n === 16 && r.c.fa === 15000 && r.c.tr === 30000 && r.c.pvIR === 47600 && r.c.pvPS === 114590 && r.c.ir === 9044 && r.c.ps === 19709 && r.c.sur === 0 && r.c.impot === 28753 && r.c.net === 356247);
  ok('écran : "Ce que tu touches 356 247", le notaire déclare (2048-IMM), chaque associé reporte sa part', /Ce que tu touches\s*356 247,00/.test(r.vu) && /2048-IMM/.test(r.vu) && /Chaque associé/.test(r.vu));
  ok(`SCI à l'IR : la vente ne change pas le résultat de l'année (pas de compta à l'IS) (${r.avant} → ${r.apres})`, r.avant === r.apres && r.ventes === 0 && r.immos === 0);
  /* LMNP (nom propre, meublé) : acheté 150 000 le 10/01/2018, vendu 200 000 le 01/02/2026 : 8 ans ; amortissements déduits 40 000 (CGI 150 VB III).
     Prix d'achat corrigé = 150 000 + 11 250 + 22 500 − 40 000 = 143 750 ; brute 56 250 ; impôt : 18 % → 46 125 × 19 % = 8 764 ;
     prélèvements : 4,95 % → 53 466 × 17,2 % = 9 196 ; total 17 960. Résidence services : amortissements pas retirés → brute 16 250.
     Nom propre, prix 12 000 (≤ 15 000) : exonéré. */
  r = await p.evaluate(() => { S = blank(); S.sci.forme = 'perso'; S.biens = [{ id: 'M', nom: 'Studio meublé', meuble: 'meuble', prixAchat: 150000, dateAchat: '2018-01-10' }]; save(); MEMO = null;
    const o = { date: '2026-02-01', prix: 200000, frais: 0, prets: [], achat: 150000, dateAchat: '2018-01-10', fraisAcq: '', travaux: '', amort: 40000 };
    const a = calculVente(bien('M'), o), z = calculVente(bien('M'), Object.assign({}, o, { residence: true })), e = calculVente(bien('M'), Object.assign({}, o, { prix: 12000 }));
    vendreBien('M'); const champ = !!document.getElementById('mform').amort; closeOverlay();
    return { perso: estPerso(), lmnp: estLmnp(bien('M')), a, z: z.brute, e: e.exoPrix && e.impot === 0, champ }; });
  ok(`LMNP : 8 ans, prix corrigé 143 750, brute 56 250, 46 125 / 53 466, impôt 8 764 + 9 196 = 17 960 ; résidence services : brute 16 250 ; 12 000 € : exonéré ; champ "amortissements déduits" (${JSON.stringify(r)})`, r.perso && r.lmnp && r.a.n === 8 && r.a.acq === 143750 && r.a.brute === 56250 && r.a.pvIR === 46125 && r.a.pvPS === 53466 && r.a.ir === 8764 && r.a.ps === 9196 && r.a.impot === 17960 && r.z === 16250 && r.e && r.champ);

  /* ===== 3. Report en arrière (CGI art. 220 quinquies, BOI-IS-DEF-20-10) =====
     2025 : bénéfice 60 000 → impôt 42 500 × 15 % + 17 500 × 25 % = 10 750. 2026 : loyers 60 000 − entretien 100 000 = déficit 40 000 ; 10 000 de dividendes votés en 2026.
     Distribution mise sur la part à 15 % : 32 500 à 15 % + 17 500 à 25 % disponibles ; reporté 40 000 = 17 500 à 25 % + 22 500 à 15 % ;
     créance = 4 375 + 3 375 = 7 750 ; résultat net 2026 = − 40 000 + 7 750 = − 32 250 ; déficit restant 0 (sans option : 40 000).
     Option à prendre avec la déclaration 2026 (CGI 220 quinquies II) : page au 20/04/2027 (au 01/06/2027 : trop tard, vérifié dans test140). */
  const p0 = p; p = await page(2027, 4, 20);
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI CB', siren: '123456789', associes: [{ nom: 'A', parts: 100 }] });
    S.biens = [{ id: 'C', nom: 'Immeuble C', annee: 2020 }]; S.baux = [{ id: 'lc', nom: 'Loc C', bienId: 'C', loyerHC: 5000, charges: 0, dateEntree: '2024-01-01', suiviDepuis: '2025-01', jourPaiement: 5, typeBail: 'vide' }];
    for (const an of [2025, 2026]) for (let m = 1; m <= 12; m++) S.paiements.push({ id: 'c' + an + m, bailId: 'lc', mois: an + '-' + String(m).padStart(2, '0'), montant: 5000, date: an + '-' + String(m).padStart(2, '0') + '-05' });
    S.depenses.push({ id: 'gros', date: '2026-04-01', montant: 100000, categorie: "Travaux d'entretien / réparation", bienId: 'C', libelle: 'Toiture' });
    S.sci.ouverture = { an: 2024, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 0, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 }; S.sci.dividendes = { 2026: 10000 }; save(); MEMO = null;
    const sans = impotIS(2026), c = carryBackCalcul(2026); view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); const carte = document.getElementById('comptesIS').innerText.replace(/[\u00a0\u202f]/g, ' ');
    choisirCarryBack(2026); const f = document.getElementById('mform'); f.ok.checked = true; f.requestSubmit(); MEMO = null;
    const imp = impotIS(2026), bl = bilanIS(2026), T = construireFEC(2026).texte.split('\r\n').slice(1).map(l => l.split('\t')), v = x => +String(x).replace(',', '.');
    const res = Math.round(T.filter(x => /^[67]/.test(x[4])).reduce((s, x) => s + v(x[12]) - v(x[11]), 0) * 100) / 100, c699 = T.filter(x => x[4] === '699').map(x => v(x[12]));
    liasseIS(2026); const L = document.getElementById('overlay').textContent.replace(/[\u00a0\u202f]/g, ' '); fermerDoc();
    const autres26 = bl.actif.autres - Math.max(0, -imp.solde); utiliserCreanceCB(2026); const g = document.getElementById('mform'); g.m.value = '3000'; g.an.value = '2027'; g.requestSubmit(); MEMO = null;
    const div50 = (() => { S.sci.dividendes = { 2026: 50000 }; MEMO = null; const x = carryBackCalcul(2026); S.sci.dividendes = { 2026: 10000 }; MEMO = null; return x; })();
    const interdit = (() => { bien('C').vente = { date: '2026-12-01', prix: 1, frais: 0, prets: [] }; MEMO = null; const x = carryBackCalcul(2026); delete bien('C').vente; MEMO = null; return x; })();
    return { is25: impotIS(2025).is, sans: { rfa: sans.rfa, stockFin: sans.stockFin }, c, carte, imp: { rf: imp.rf, rfa: imp.rfa, carry: imp.carry, creanceCB: imp.creanceCB, net: imp.net, stockFin: imp.stockFin }, autres26, res, c699, L,
      cb27: creanceCBAu(2027), cb26: creanceCBAu(2026), div50: div50 && [div50.montant, div50.creance], interdit: !!(interdit && interdit.interdit) }; });
  ok(`impôt 2025 = 10 750 ; sans option : déficit 40 000 reporté en avant (${r.is25}, ${JSON.stringify(r.sans)})`, r.is25 === 10750 && r.sans.rfa === -40000 && r.sans.stockFin === 40000);
  ok(`option possible : 40 000 reportés, créance 7 750 (17 500 à 25 % + 22 500 à 15 %), carte "Récupérer 7 750 € d'impôt payé en 2025" (${JSON.stringify(r.c)})`, r.c && r.c.montant === 40000 && r.c.creance === 7750 && r.c.surN === 17500 && r.c.sur15 === 22500 && /Récupérer 7 750,00 € d'impôt payé en 2025/.test(r.carte));
  ok(`choisie : déficit restant 0, résultat net − 32 250, créance 7 750 à l'actif (${JSON.stringify(r.imp)}, ${r.autres26})`, r.imp.rfa === 0 && r.imp.carry === 40000 && r.imp.creanceCB === 7750 && r.imp.net === -32250 && r.imp.stockFin === 0 && Math.round(r.autres26) === 7750);
  ok(`FEC : 699 crédit 7 750, résultat du FEC = − 32 250 (${r.c699}, ${r.res})`, JSON.stringify(r.c699) === '[7750]' && r.res === -32250);
  ok('liasse : ligne 356 = 40 000, 2039-SD et 2573-SD, 306 = − 7 750, 2033-D 860 = 0', /356\s*Déficit de l'exercice reporté en arrière[^€]*40 000,00/.test(r.L) && /2039-SD/.test(r.L) && /2573-SD/.test(r.L) && /306\s*Impôt sur les bénéfices \(moins la créance[^€]*-7 750,00/.test(r.L) && /860\s*Déficit de l'exercice[^€]*0,00/.test(r.L));
  ok(`créance : 7 750 au 31/12/2026, 4 750 en 2027 après 3 000 utilisés (${r.cb26}, ${r.cb27})`, r.cb26 === 7750 && r.cb27 === 4750);
  ok(`50 000 distribués : 10 000 reportables (part à 25 % non distribuée), créance 2 500 ; tout vendu dans l'année : pas d'option (${r.div50}, ${r.interdit})`, JSON.stringify(r.div50) === '[10000,2500]' && r.interdit);
  await p.close(); p = p0;

  /* ===== 4. Premier exercice de 10 mois (01/03 → 31/12/2026) =====
     Plafond du 15 % = 42 500 × 10/12 = 35 417 ; seuil de la contribution 1 830 × 10/12 = 1 525.
     Loyers : A (récent) 6 000 × 10 = 60 000 ; B (1930) 160 × 10 = 1 600 > 1 525 → contribution 40.
     Résultat = 61 600 − 40 = 61 560 ; impôt = 35 417 × 15 % + 26 143 × 25 % = 5 312,55 + 6 535,75 = 11 848.
     2027 : impôt de référence ramené à 12 mois = 14 218 → 4 acomptes de 3 555 = 14 220. */
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Courte', siren: '123456789', associes: [{ nom: 'A', parts: 100 }] });
    S.biens = [{ id: 'A', nom: 'A', annee: 2020 }, { id: 'B', nom: 'B', annee: 1930 }];
    S.baux = [{ id: 'la', nom: 'Loc A', bienId: 'A', loyerHC: 6000, charges: 0, dateEntree: '2026-03-01', suiviDepuis: '2026-03', jourPaiement: 5, typeBail: 'vide' }, { id: 'lb', nom: 'Loc B', bienId: 'B', loyerHC: 160, charges: 0, dateEntree: '2026-03-01', suiviDepuis: '2026-03', jourPaiement: 5, typeBail: 'vide' }];
    S.biens.forEach(x => x.dateAchat = '2026-03-01');
    for (let m = 3; m <= 12; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'a' + m, bailId: 'la', mois: '2026-' + mm, montant: 6000, date: '2026-' + mm + '-05' }, { id: 'b' + m, bailId: 'lb', mois: '2026-' + mm, montant: 160, date: '2026-' + mm + '-05' }); }
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 0, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 }; save(); MEMO = null;
    const avant = { is: impotIS(2026).is, crl: crlAnnee(2026).total };
    dureeExercice(); const f = document.getElementById('mform'); f.debut.value = '2026-03-01'; f.requestSubmit(); MEMO = null;
    const imp = impotIS(2026), crl = crlAnnee(2026); liasseIS(2026); const L = document.getElementById('overlay').textContent.replace(/[\u00a0\u202f]/g, ' '); fermerDoc();
    return { avant, mois: exoMois(2026), seuil: crlSeuil(2026), crl: crl.total, avantIS: compteResultat(2026).avantIS, is: imp.is, plafond: imp.plafond, ac27: impotIS(2027).acomptes, ref27: impotIS(2027).precRef, n27: echeancesExo(2027), L, m27: exoMois(2027) }; });
  ok(`10 mois : plafond 35 417, seuil 1 525, contribution 40, résultat 61 560, impôt 11 848 (12 mois : contribution 0) (${JSON.stringify({ ...r, L: undefined })})`, r.mois === 10 && r.plafond === 35417 && r.seuil === 1525 && r.crl === 40 && r.avantIS === 61560 && r.is === 11848 && r.avant.crl === 0 && r.m27 === 12);
  ok(`2027 : référence 11 848 × 12/10 = 14 218, 4 acomptes de 3 555 = 14 220 (${r.ref27}, ${r.ac27}, ${r.n27})`, r.ref27 === 14218 && r.ac27 === 14220 && r.n27 === 4);
  ok('liasse : exercice du 01/03/2026 au 31/12/2026 (10 mois), 2065 ouvert le 01/03/2026, bénéfice à 15 % 35 417 (plafond 42 500 × 10 / 12)', /exercice du 01\/03\/2026 au 31\/12\/2026 \(10 mois\)/.test(r.L) && /Exercice ouvert le 01\/03\/2026 et clos le 31\/12\/2026/.test(r.L) && /Bénéfice imposable à 15 % \(plafond 35 417,00 € : 42 500 € × 10 \/ 12 mois\)\s*35 417,00/.test(r.L));

  /* ===== 5. 2033-E (chiffre d'affaires 180 000 > 152 500) et case 195 =====
     Loyers 15 000 × 12 = 180 000 ; charges : PNO 2 000 (125), eau 1 000 (121), taxe foncière 5 000 (pas déductible), "Autre" 500 (148),
     dotation 300 000 / 50 = 6 000, bien loué toute l'année (135). Total 3 = 9 500 ; valeur ajoutée = 170 500.
     Prêt 120 000 à 0 % sur 120 mois depuis le 05/01/2025 : dû au 31/12/2026 96 000, au 31/12/2027 84 000 → case 195 = 84 000. */
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI VA', siren: '123456789', associes: [{ nom: 'A', parts: 100 }] });
    S.biens = [{ id: 'G', nom: 'Grand immeuble', annee: 2020 }]; S.baux = [{ id: 'lg', nom: 'Loc G', bienId: 'G', loyerHC: 15000, charges: 0, dateEntree: '2024-01-01', suiviDepuis: '2026-01', jourPaiement: 5, typeBail: 'commercial' }];
    for (let m = 1; m <= 12; m++) S.paiements.push({ id: 'g' + m, bailId: 'lg', mois: '2026-' + String(m).padStart(2, '0'), montant: 15000, date: '2026-' + String(m).padStart(2, '0') + '-05' });
    const d = (id, montant, categorie) => S.depenses.push({ id, date: '2026-06-01', montant, categorie, bienId: 'G', libelle: categorie });
    d('pno', 2000, 'Assurance propriétaire (PNO)'); d('eau', 1000, 'Eau / électricité / gaz'); d('tf', 5000, 'Taxe foncière'); d('au', 500, 'Autre');
    S.immos = [{ id: 'gg', bienId: 'G', nature: 'gros', libelle: 'Gros oeuvre', valeur: 300000, date: '2020-01-01', duree: 50 }];
    S.prets = [{ id: 'pg', banque: 'BP', bienId: 'G', montant: 120000, taux: 0, duree: 120, premiere: '2025-01-05', assurance: 0, differe: 0 }];
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 108000, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 }; save(); MEMO = null;
    const cr = compteResultat(2026), va = valeurAjoutee(2026, cr), bl = bilanIS(2026); liasseIS(2026); const L = document.getElementById('overlay').textContent.replace(/[\u00a0\u202f]/g, ' '); fermerDoc();
    return { va, emp: bl.passif.emprunts, d195: dettesPlusUnAn(2026, bl), L }; });
  ok(`valeur ajoutée : 108 = 180 000, 121 = 1 000, 125 = 2 000, 148 = 500, 135 = 6 000, total 3 = 9 500, 137 = 170 500 (${JSON.stringify(r.va)})`, r.va.aRemplir && r.va.c108 === 180000 && r.va.c121 === 1000 && r.va.c125 === 2000 && r.va.c148 === 500 && r.va.c135 === 6000 && r.va.t3 === 9500 && r.va.va === 170500);
  ok(`case 195 : emprunts 96 000 dont 84 000 à plus d'un an (${r.emp}, ${r.d195})`, r.emp === 96000 && r.d195 === 84000);
  ok('liasse : 2033-E remplie (137 = 170 500) et renvoi 195 = 84 000', /137\s*Valeur ajoutée[^€]*170 500,00/.test(r.L) && /195\s*Dont dettes à plus d'un an[^€]*84 000,00/.test(r.L));

  /* ===== 6. Relevés 2571 / 2572 : part de contribution en 447, le reste en 444 =====
     Logement de 1930, 600 par mois : 6 mois en 2024 (3 600 → acompte 2025 = 90, pas plus de 100 : aucun), 12 mois en 2025 et 2026.
     Contribution 2025 = 180, solde 180 ; 2026 = 180, acompte 180 (2,5 % × 7 200), solde 0. Impôt 2025 = (7 200 − 180) × 15 % = 1 053.
     Mai 2026 "DGFIP 2572" 1 233 = 1 053 d'impôt + 180 de contribution ; 14/12/2026 "DGFIP 2571" 180 = acompte de contribution.
     FEC 2026 : 447 soldé (180 à-nouveaux + 180 charge = 180 + 180 payés) ; 444 = dette d'impôt 2026 seulement (1 053). */
  await p.close(); p = await page(2026, 12, 20);
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI CRL', siren: '123456789', associes: [{ nom: 'A', parts: 100 }] });
    S.biens = [{ id: 'V', nom: 'Vieux', annee: 1930, dateAchat: '2024-07-01' }]; S.baux = [{ id: 'lv', nom: 'Loc V', bienId: 'V', loyerHC: 600, charges: 0, dateEntree: '2024-07-01', suiviDepuis: '2024-07', jourPaiement: 5, typeBail: 'vide' }];
    for (let k = 0; k < 30; k++) { const d = new Date(2024, 6 + k, 5), m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); S.paiements.push({ id: 'v' + k, bailId: 'lv', mois: m, montant: 600, date: m + '-05' }); }
    S.sci.ouverture = { an: 2024, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 0, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 }; save(); MEMO = null;
    const tAvant = taches().some(t => t.key === 'crlac-2026');
    S.depenses.push({ id: 'i72', date: '2026-05-12', montant: 1233, categorie: 'Impôt sur les sociétés', libelle: 'PRLV DGFIP 2572 SOLDE' }, { id: 'i71', date: '2026-12-14', montant: 180, categorie: 'Impôt sur les sociétés', libelle: 'PRLV DGFIP 2571' }); MEMO = null;
    const P = paiementsImpot(2026), T = construireFEC(2026).texte.split('\r\n').slice(1).map(l => l.split('\t')), v = x => +String(x).replace(',', '.'), sol = c => Math.round(T.filter(x => x[4] === c).reduce((s, x) => s + v(x[11]) - v(x[12]), 0) * 100) / 100;
    const tApres = taches().some(t => t.key === 'crlac-2026'); docCRL(2026); const d = document.getElementById('overlay').textContent.replace(/[\u00a0\u202f]/g, ' '); fermerDoc();
    S.depenses.find(x => x.id === 'i72').libelle = 'PRLV DGFIP'; S.depenses.find(x => x.id === 'i72').montant = 1300; MEMO = null; const P2 = paiementsImpot(2026);
    return { c25: [crlAnnee(2025).total, crlAnnee(2025).acompte, crlAnnee(2025).solde], c26: [crlAnnee(2026).total, crlAnnee(2026).acompte], is25: impotIS(2025).is, is26: impotIS(2026).is,
      p72: P.get('i72'), p71: P.get('i71'), s447: sol('447'), s444: sol('444'), tAvant, tApres, d: /✓ 180,00 € vus dans la banque \(relevé 2571\)/.test(d), p72b: P2.get('i72') }; });
  ok(`contribution 2025 = 180 (pas d'acompte, solde 180), 2026 = 180 (acompte 180) ; impôt 2025 = 1 053 (${JSON.stringify(r.c25)}, ${JSON.stringify(r.c26)}, ${r.is25})`, JSON.stringify(r.c25) === '[180,0,180]' && JSON.stringify(r.c26) === '[180,180]' && r.is25 === 1053);
  ok(`2572 de 1 233 : 180 de contribution (impôt + contribution) ; 2571 de 180 : acompte de contribution (${JSON.stringify(r.p72)}, ${JSON.stringify(r.p71)})`, r.p72 && r.p72.crl === 180 && /2572 : impôt \+ contribution/.test(r.p72.trace) && r.p71 && r.p71.crl === 180 && /acompte/.test(r.p71.trace));
  ok(`FEC 2026 : 447 soldé (0), 444 = − 1 053 (dette d'impôt 2026) (${r.s447}, ${r.s444}, impôt 2026 ${r.is26})`, r.s447 === 0 && r.s444 === -r.is26 && r.is26 === 1053);
  ok(`tâche "acompte de contribution" tant que le 2571 n'est pas vu, partie ensuite ; détail : "180 € vus dans la banque" (${r.tAvant}, ${r.tApres}, ${r.d})`, r.tAvant && !r.tApres && r.d);
  ok(`libellé muet de mai à 1 300 : répartition calculée, 180 en 447 (${JSON.stringify(r.p72b)})`, r.p72b && r.p72b.crl === 180 && /répartition calculée/.test(r.p72b.trace));

  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
