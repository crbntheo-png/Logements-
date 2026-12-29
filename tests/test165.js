// Intérêts courus au 31/12 sur les prêts (SCI à l'IS, mode local, horloge fixée, chiffres refaits à la main) + titres des tâches compta en mots simples.
// Règle : charges de l'exercice où elles courent, quelle que soit la date de paiement (CGI art. 39-1, BOI-BIC-CHG-50-20-20 § 1) ;
// PCG 2026 : 6611 / 1648 "Intérêts courus sur emprunts auprès des établissements de crédit", repris au 1er janvier ; bilan : avec les emprunts (case 156).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f]/g, " ");
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  let etat = null;
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    await p.evaluate(e => { if (e) { S = JSON.parse(e); save(); render(); } }, etat); return p;
  }
  let p = await page(2027, 2, 10);
  /* SCI à l'IS, bilan du comptable 2025 ; 3 prêts avec le tableau de la banque :
     p1 : échéances le 10 ; 10/12/2026 (300 d'intérêts) puis 10/01/2027 (310) → courus = 310 × 21 / 31 = 210,00
     p2 : dernière échéance le 31/12/2026 → rien de couru
     p3 : débloqué le 01/12/2026, 1re échéance 01/01/2027 (62) → courus = 62 × 30 / 31 = 60,00 */
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Intérêts', siren: '123456789', associes: [{ nom: 'Camille', parts: 100 }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }];
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 0, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 0, typeBail: 'vide' }];
    for (let m = 1; m <= 12; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1000, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 0, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 };
    S.prets = [
      { id: 'p1', banque: 'Banque A', bienId: 'b1', montant: 99000, taux: 3.6, duree: 120, premiere: '2026-11-10', tableau: [
        { date: '2026-11-10', interets: 320, capital: 700, assurance: 0, crd: 98300 }, { date: '2026-12-10', interets: 300, capital: 720, assurance: 0, crd: 97580 },
        { date: '2027-01-10', interets: 310, capital: 710, assurance: 0, crd: 96870 }, { date: '2027-02-10', interets: 290, capital: 730, assurance: 0, crd: 96140 }] },
      { id: 'p2', banque: 'Banque B', bienId: '', montant: 10000, taux: 12, duree: 12, premiere: '2026-12-31', tableau: [
        { date: '2026-12-31', interets: 100, capital: 900, assurance: 0, crd: 9100 }, { date: '2027-01-31', interets: 90, capital: 910, assurance: 0, crd: 8190 }] },
      { id: 'p3', banque: 'Banque C', bienId: '', montant: 30000, taux: 2.5, duree: 36, premiere: '2027-01-01', deblocage: '2026-12-01', tableau: [
        { date: '2027-01-01', interets: 62, capital: 938, assurance: 0, crd: 29062 }, { date: '2027-02-01', interets: 58, capital: 942, assurance: 0, crd: 28120 }] }];
    S.sci.dispoFin = { 2026: 5000 }; save(); MEMO = null; });
  let r = await p.evaluate(() => ({ L: interetsCourus(2026).map(l => [l.id, l.montant, l.type, l.cat]), lib: (interetsCourus(2026)[0] || {}).lib, prop: propositionsRegul(2026).filter(l => l.type === 'icn').length, av: regulAVoir(2026), cr: compteResultat(2026).L[294], bl: bilanIS(2026) }));
  ok(`courus 2026 : prêt A 310 × 21 / 31 = 210, prêt C 62 × 30 / 31 = 60, prêt B rien (échéance le 31/12) (${JSON.stringify(r.L)})`, JSON.stringify(r.L) === JSON.stringify([['p1', 210, 'icn', "Intérêts d'emprunt"], ['p3', 60, 'icn', "Intérêts d'emprunt"]]));
  ok(`libellé : "intérêts du 10/12/2026 au 31/12 (21 jours sur 31), pris sur l'échéance du 10/01/2027" (${r.lib})`, /intérêts du 10\/12\/2026 au 31\/12 \(21 jours sur 31\), pris sur l'échéance du 10\/01\/2027/.test(txt(r.lib)) && /310,00/.test(txt(r.lib)));
  ok(`proposés dans la fin d'année (2), à vérifier (${r.av}) ; rien compté avant "C'est bon" : intérêts 2026 = 620 + 100 = 720 (${r.cr})`, r.prop === 2 && r.av === 2 && r.cr === 720);
  const e0 = r.bl.ecart, s195 = await p.evaluate(() => dettesPlusUnAn(2026, bilanIS(2026))), is0 = await p.evaluate(() => impotIS(2026).is);
  ok(`avant : bilan sans intérêts courus, emprunts = 97 580 + 9 100 + 30 000 = 136 680 (${r.bl.passif.emprunts})`, !r.bl.passif.interetsCourus && r.bl.passif.emprunts === 136680);
  // l'écran de fin d'année, puis "C'est bon"
  await p.evaluate(() => regulFinAnnee(2026)); await p.waitForTimeout(200);
  let t = txt(await p.locator('#overlay').innerText());
  ok('écran "Fin d\'année 2026" : "Intérêts de prêt de fin 2026, payés en 2027", 210,00 et 60,00 cochés', /Intérêts de prêt de fin 2026, payés en 2027/.test(t) && /210,00/.test(t) && /60,00/.test(t) && await p.evaluate(() => document.querySelector('#mform [name=r_icnp1]').checked && document.querySelector('#mform [name=r_icnp3]').checked));
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  r = await p.evaluate(() => { MEMO = null; const c = compteResultat(2026), bl = bilanIS(2026); return { L294: c.L[294], icn: c.regul.icn, bl: bl.passif, ecart: bl.ecart, av: regulAVoir(2026), s195: dettesPlusUnAn(2026, bl), is: impotIS(2026).is }; });
  ok(`après "C'est bon" : intérêts 2026 = 720 + 210 + 60 = 990 (${r.L294}), à vérifier 0 (${r.av})`, r.L294 === 990 && r.icn === 270 && r.av === 0);
  ok(`impôt : 15 % de 270 en moins (${is0} → ${r.is})`, Math.abs((is0 - r.is) - 40.5) <= 1);
  ok(`bilan : intérêts courus 270 au passif, emprunts (capital) inchangés 136 680, toujours équilibré pareil (écart ${e0} → ${r.ecart}), dettes à plus d'un an inchangées (${s195} → ${r.s195})`, r.bl.interetsCourus === 270 && r.bl.emprunts === 136680 && r.ecart === e0 && r.s195 === s195);
  const L = txt(await p.evaluate(() => { liasseIS(2026); const x = document.getElementById('overlay').textContent; fermerDoc(); return x; }));
  ok('liasse 2033-A : case 156 = 136 680 + 270 = 136 950 "(dont 270,00 € d\'intérêts courus au 31/12)" ; 2033-B : 294 = 990', /156[^€]{0,120}dont 270,00 € d'intérêts courus au 31\/12\)[^€]{0,20}136 950,00/.test(L) && /294[^€]{1,140}?990,00/.test(L));
  // FEC 2026 : 6611 au débit, 1648 au crédit au 31/12 (pièce ICN2026)
  let F = await p.evaluate(() => construireFEC(2026).texte.split('\r\n').map(l => l.split('\t')));
  const icn26 = F.filter(l => l[8] === 'ICN2026');
  ok(`FEC 2026 : 2 écritures ICN2026 au 20261231 : 6611 débit 210 et 60, 1648 crédit 210 et 60 (${icn26.map(l => l[4] + ':' + l[11] + '/' + l[12]).join(' ')})`,
    icn26.length === 4 && icn26.every(l => l[3] === '20261231') && icn26.filter(l => l[4] === '6611').map(l => l[11]).join() === '210,00,60,00' && icn26.filter(l => l[4] === '1648').map(l => l[12]).join() === '210,00,60,00');
  const bal = F.slice(1).reduce((s, l) => s + +l[11].replace(',', '.') - +l[12].replace(',', '.'), 0);
  ok(`FEC 2026 équilibré (débit − crédit = ${bal.toFixed(2)})`, Math.abs(bal) < 0.005);
  // 2027 : à-nouveaux 1648 crédit 270, extourne au 01/01 (1648 débit / 6611 crédit), intérêts 2027 = 600 + 90 + 120 − 270 = 540
  F = await p.evaluate(() => construireFEC(2027).texte.split('\r\n').map(l => l.split('\t')));
  const an = F.find(l => l[0] === 'AN' && l[4] === '1648'), ext = F.filter(l => l[8] === 'EXC2027');
  ok(`FEC 2027 : à-nouveau 1648 crédit 270 (${an && an[12]}) ; extourne au 01/01/2027 : 1648 débit 210 + 60, 6611 crédit 210 + 60`, an && an[12] === '270,00' && ext.length === 4 && ext.every(l => l[3] === '20270101') && ext.filter(l => l[4] === '1648').map(l => l[11]).join() === '210,00,60,00' && ext.filter(l => l[4] === '6611').map(l => l[12]).join() === '210,00,60,00');
  r = await p.evaluate(() => compteResultat(2027).L[294]);
  ok(`intérêts 2027 (rien de validé pour 2027) : 600 + 90 + 120 − 270 repris = 540 (${r})`, r === 540);
  // exercice 2026 clôturé : chiffres figés, plus rien ne bouge
  etat = await p.evaluate(() => { const cp = x => JSON.parse(JSON.stringify(x)); S.sci.exercices = { 2026: { le: '2027-02-10', cr: cp(compteResultat(2026)), imp: cp(impotIS(2026)), bl: cp(bilanIS(2026)), soldes: anDepuisFEC(construireFEC(2026).texte) } }; save(); return JSON.stringify(S); });
  r = await p.evaluate(() => { S.prets[0].tableau[2].interets = 999; MEMO = null; const c = compteResultat(2026); regulFinAnnee(2026); const ouvert = !!document.querySelector('#mform [name=r_icnp1]'); closeOverlay(); const courus = interetsCourus(2026)[0].montant; S.prets[0].tableau[2].interets = 310; MEMO = null;
    const an = construireFEC(2027).texte.split('\r\n').map(l => l.split('\t')).find(l => l[0] === 'AN' && l[4] === '1648');
    return { L294: c.L[294], ouvert, courus, c27: compteResultat(2027).L[294], an: an && an[12], icn: bilanIS(2026).passif.interetsCourus }; });
  ok(`exercice 2026 figé : un tableau changé (999) ne change ni ses intérêts (${r.L294}), ni son bilan (${r.icn}), l'écran de fin d'année ne s'ouvre pas ; 2027 reprend les 270 figés (à-nouveau ${r.an}, intérêts 2027 = ${r.c27})`, r.L294 === 990 && r.icn === 270 && !r.ouvert && r.an === '270,00' && r.c27 === 540 && r.courus === r2c(999 * 21 / 31));
  // exercice clôturé AVANT cette nouveauté (pas d'intérêts courus dans ses chiffres) : rien n'est repris en 2027
  r = await p.evaluate(() => { const fx = S.sci.exercices[2026]; fx.cr.regul = { cca: 0, cap: 0, lignes: [] }; delete fx.cr.regul.icn; MEMO = null;
    return { r: regulAnnee(2026).icn, c27: compteResultat(2027).L[294] }; });
  ok(`exercice figé sans intérêts courus : rien repris en 2027 (${JSON.stringify(r)})`, r.r === 0 && r.c27 === 810);
  // SCI à l'IR, nom propre : rien
  r = await p.evaluate(() => { const fx = S.sci.exercices; S.sci.exercices = {}; MEMO = null; S.sci.regime = 'IR'; const ir = [interetsCourus(2026).length, propositionsRegul(2026).length]; S.sci.forme = 'perso'; S.sci.regime = ''; const np = [interetsCourus(2026).length, propositionsRegul(2026).length]; S.sci.forme = 'sci'; S.sci.regime = 'IS'; S.sci.exercices = fx; MEMO = null; return { ir, np }; });
  ok(`SCI à l'IR et nom propre : aucun intérêt couru proposé (${JSON.stringify(r)})`, JSON.stringify(r) === '{"ir":[0,0],"np":[0,0]}');
  await p.close();
  // Titres des tâches : mots simples d'abord, le nom technique entre parenthèses
  etat = null; p = await page(2027, 4, 20);
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI T', associes: [{ nom: 'A', parts: 1 }] }); save(); MEMO = null;
    const is = (taches().find(t => t.key === 'fisc-2072-2027') || {}).t; S.sci.regime = 'IR'; MEMO = null; const ir = (taches().find(t => t.key === 'fisc-2072-2027') || {}).t; return { is, ir }; });
  ok(`IS : "${r.is}"`, r.is === 'Déclarer les comptes 2026 de la SCI aux impôts (déclaration de résultats 2065)');
  ok(`IR : "${r.ir}"`, r.ir === 'Déclarer les loyers 2026 de la SCI aux impôts (déclaration 2072-S)');
  const H = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ok('tâche CRL : "Donner la date d\'achat de X (contribution sur les revenus locatifs)" ; plus de "date d\'achat ?" ni "Déclaration de résultats IS (2065)"', H.includes("t: `Donner la date d'achat de ${esc(l.nom)} (contribution sur les revenus locatifs)`") && !H.includes(": date d'achat ?`") && !H.includes('"Déclaration de résultats IS (2065) "'));
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
function r2c(v) { return Math.round(v * 100) / 100; }
