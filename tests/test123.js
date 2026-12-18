// FEC conforme (LPF art. A47 A-1) et clôture définitive d'un exercice (PCG art. 1031-3 / 1031-4), mode local, horloge fixée, chiffres refaits à la main.
// Même SCI à l'IS que test119 : 1 logement à 1 050 €/mois, bilan 2025 du comptable repris, comptes 2026.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f]/g, ' ');
// lecture d'un FEC : écritures, soldes par compte (débit − crédit)
function lire(f) {
  const lignes = f.texte.split('\r\n'), tete = lignes[0].split('\t'), R = lignes.slice(1).map(l => l.split('\t'));
  const num = v => +String(v).replace(',', '.'), sol = {}, ecr = {};
  R.forEach(r => { sol[r[4]] = Math.round(((sol[r[4]] || 0) + num(r[11]) - num(r[12])) * 100) / 100; (ecr[r[2]] = ecr[r[2]] || []).push(r); });
  const classe = c => Object.entries(sol).filter(([k]) => k[0] === c).reduce((s, [, v]) => s + v, 0);
  return { lignes, tete, R, sol, ecr, res: Math.round((-classe('7') - classe('6')) * 100) / 100, num };
}
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  let etat = null;
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    await p.evaluate(e => { if (e) { S = JSON.parse(e); save(); render(); } }, etat); return p;
  }
  let p = await page(2027, 3, 20);
  await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123 456 789', associes: [{ nom: 'Camille', parts: 60 }, { nom: 'Dominique', parts: 40 }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }]; // construit en 2015 : pas de contribution sur les loyers (test136)
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide' }];
    for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
    const d = (id, date, montant, categorie) => S.depenses.push({ id, date, montant, categorie, bienId: 'b1', libelle: categorie });
    d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
    d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
    S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 5000, resultat: 3000, emprunts: 70000, cca: 20000, dettes: 0, creances: 0, dispo: 12000, deficits: 2000, is: 4000 };
    S.sci.dispoFin = { 2026: 5600 }; save(); });
  // ---------- 1. Format du fichier ----------
  let f = await p.evaluate(() => contenuFEC(2026)); let F = lire(f);
  ok(`nom du fichier : SIREN + FEC + date de clôture (${f.nom})`, f.nom === '123456789FEC20261231.txt' && !f.sansSiren);
  ok('1re ligne : les 18 zones de l\'art. A47 A-1, dans l\'ordre', F.tete.join('|') === 'JournalCode|JournalLib|EcritureNum|EcritureDate|CompteNum|CompteLib|CompAuxNum|CompAuxLib|PieceRef|PieceDate|EcritureLib|Debit|Credit|EcritureLet|DateLet|ValidDate|Montantdevise|Idevise');
  ok('chaque ligne a 18 zones séparées par une tabulation, lignes séparées par CR LF', F.R.every(r => r.length === 18) && !/[^\r]\n/.test(f.texte));
  ok('dates AAAAMMJJ, montants avec virgule et 2 décimales, sans séparateur de milliers', F.R.every(r => /^\d{8}$/.test(r[3]) && /^\d{8}$/.test(r[9]) && /^\d{8}$/.test(r[15]) && /^\d+,\d\d$/.test(r[11]) && /^\d+,\d\d$/.test(r[12])));
  ok('numéros de compte : 3 premiers caractères en chiffres (PCG)', F.R.every(r => /^\d{3}/.test(r[4])));
  const nums = Object.keys(F.ecr);
  ok(`numéros continus 000001 à ${String(nums.length).padStart(6, '0')} (${nums.length} écritures)`, nums.every((n, i) => n === String(i + 1).padStart(6, '0')) && nums.length === f.ecritures);
  ok('ordre chronologique : la date ne recule jamais quand le numéro avance', F.R.every((r, i) => i === 0 || r[3] >= F.R[i - 1][3] || F.R[i - 1][0] === 'AN'));
  ok('écritures d\'à-nouveaux en premiers numéros (journal AN, 01/01/2026)', F.ecr['000001'][0][0] === 'AN' && F.ecr['000001'][0][3] === '20260101' && !F.R.slice(F.ecr['000001'].length).some(r => r[0] === 'AN'));
  ok('chaque écriture est équilibrée (débit = crédit)', Object.values(F.ecr).every(L => Math.abs(L.reduce((s, r) => s + F.num(r[11]) - F.num(r[12]), 0)) < 0.005));
  ok('bilan de départ équilibré : pas de compte d\'attente 471', !('471' in F.sol));
  // ---------- 2. Mêmes chiffres que les comptes annuels (refaits à la main) ----------
  ok(`résultat du FEC = 12 600 − (1 200 + 300 + 500 + 2 000 + 2 250 + 653) = 5 697 = case 310 (${F.res})`, F.res === 5697 && F.res === await p.evaluate(() => impotIS(2026).net));
  ok(`banque 512 : 12 000 + 12 600 − 19 000 = 5 600 (${F.sol['512']})`, F.sol['512'] === 5600);
  ok(`emprunts 164 : 70 000 − 6 000 = 64 000 (${F.sol['164']})`, F.sol['164'] === -64000);
  ok(`loyers à recevoir 4181 = 1 050 (décembre), payés d'avance 487 = 1 050 (janvier) (${F.sol['4181']}, ${F.sol['487']})`, F.sol['4181'] === 1050 && F.sol['487'] === -1050);
  ok(`impôt 444 : 4 000 versés − 653 dus = créance 3 347 (${F.sol['444']})`, F.sol['444'] === 3347);
  ok(`report à nouveau 110 : 5 000 + 3 000 affectés = 8 000 ; 120 soldé (${F.sol['110']}, ${F.sol['120']})`, F.sol['110'] === -8000 && !F.sol['120']);
  ok(`immobilisations 105 000, amortissements 12 000 + 2 000 + 250 = 14 250 ; dépôt 165 = 1 000 ; associés 455 = 20 000`, F.sol['2131'] === 100000 && F.sol['2135'] === 5000 && F.sol['28131'] + F.sol['28135'] === -14250 && F.sol['165'] === -1000 && F.sol['455'] === -20000);
  ok('pas d\'écriture de solde des comptes de charges et de produits (exclue par l\'art. A47 A-1)', !F.R.some(r => /^1[23]/.test(r[4]) && r[0] === 'OD' && /Résultat \d{4}$/.test(r[10])));
  // dépense avancée par un associé : 455, pas la banque
  r = await p.evaluate(() => { S.depenses.push({ id: 'av', date: '2026-04-02', montant: 80, categorie: 'Diagnostics', bienId: 'b1', libelle: 'Diag', avancePar: 'Camille' }); MEMO = null; const t = contenuFEC(2026).texte; S.depenses = S.depenses.filter(d => d.id !== 'av'); return t.split('\r\n').filter(l => l.includes('\tDav\t')).map(l => l.split('\t')[4]).join(','); });
  ok(`dépense payée par un associé : 6226 / 455, pas la banque (${r})`, r === '6226,455');
  // sans SIREN : nom avec 000000000 et alerte
  r = await p.evaluate(() => { const s = S.sci.siren; S.sci.siren = ''; const x = contenuFEC(2026); S.sci.siren = s; return x; });
  ok('sans SIREN : fichier repérable (000000000FEC…) et signalé', r.nom === '000000000FEC20261231.txt' && r.sansSiren);
  ok('description du fichier (art. A47 A-1, XI) : jeu de caractères, séparateurs, journaux', await p.evaluate(() => { const d = descriptifFEC(2026); return /UTF-8/.test(d) && /tabulation/.test(d) && /AN = à-nouveaux/.test(d); }));
  etat = await p.evaluate(() => JSON.stringify(S)); await p.close();
  // ---------- 4. Clôture définitive de 2026 ----------
  p = await page(2027, 7, 1);
  etat = await p.evaluate(() => { S.sci.ouverture.is = 4000; save(); return JSON.stringify(S); });
  r = await p.evaluate(() => peutCloturerExo(2026));
  ok(`mois pas clôturés : la clôture de l'exercice est refusée et propose de clôturer les mois (${r.pas})`, !r.ok && /mois jusqu'à décembre 2026/.test(r.pas));
  const fecAvant = f.texte;
  await p.evaluate(() => { S.sci.cloture = '2026-12'; save(); view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); }); await p.waitForTimeout(300);
  let t = txt(await p.locator('#comptesIS').innerText());
  ok('carte Comptes 2026 : bouton "Clôturer l\'exercice 2026"', /Clôturer l'exercice 2026/.test(t));
  ok('tâche "Clôturer l\'exercice 2026" (après le 1er juin)', await p.evaluate(() => taches().some(x => x.key === 'exo-2026')));
  await p.evaluate(() => cloturerExercice(2026)); await p.waitForTimeout(200);
  await p.click('#cyes'); await p.waitForTimeout(500);
  r = await p.evaluate(() => { const x = S.sci.exercices && S.sci.exercices[2026]; return x && { emp: x.empreinte, fec: x.fec.texte, le: x.le, avant: x.cr.avantIS, net: x.imp.net }; });
  ok(`exercice figé : date, comptes, FEC identique, empreinte SHA-256 (${r && r.emp && r.emp.slice(0, 12)}…)`, r && /^[0-9a-f]{64}$/.test(r.emp) && r.fec === fecAvant && r.avant === 6350 && r.net === 5697 && r.le.startsWith('2027-07-01'));
  t = txt(await p.locator('#comptesIS').innerText());
  ok('carte : "Clôturé le 01/07/2027", plus de bouton de clôture', /Clôturé le 01\/07\/2027/.test(t) && !/Clôturer l'exercice 2026/.test(t));
  // une donnée de 2026 change après la clôture : les comptes 2026 ne bougent pas, l'écart est signalé
  r = await p.evaluate(() => { S.immos[0].valeur = 110000; save(); render(); MEMO = null; return { cr: compteResultat(2026).avantIS, is: impotIS(2026).is, bl: bilanIS(2026).passif.total, fec: contenuFEC(2026).texte, recal: resultatRecalcule(2026) }; });
  ok(`après une modification : résultat 2026 toujours 6 350, impôt 653, bilan 100 747, FEC inchangé (recalculé : ${r.recal})`, r.cr === 6350 && r.is === 653 && r.bl === 100747 && r.fec === fecAvant && r.recal === 6150);
  t = txt(await p.locator('#comptesIS').innerText());
  ok('carte : "ont changé après la clôture", bouton "Voir 2027"', /ont changé après la clôture/.test(t) && /Voir 2027/.test(t));
  r = await p.evaluate(() => { rouvrirMois(); const o = document.getElementById('overlay'); return { clo: S.sci.cloture, dialogue: !o.hidden && /Confirmer/.test(o.textContent) }; });
  ok('rouvrir décembre 2026 : refusé (exercice clôturé), rien ne change', r.clo === '2026-12' && !r.dialogue);
  r = await p.evaluate(() => { ouvertureComptes(); const o = document.getElementById('overlay'); return !o.hidden && !!document.querySelector('#mform [name=capital]'); });
  ok('bilan de départ : ne se modifie plus', !r);
  // scénario du relecteur : une donnée passée modifiée après la clôture ne doit jamais déséquilibrer l'année ouverte (pas d'impasse)
  r = await p.evaluate(() => { S.immos[0].valeur = 100000; S.sci.dispoFin[2027] = 0; MEMO = null; const e0 = bilanIS(2027).ecart; S.sci.dispoFin[2027] = -e0; MEMO = null; const a = bilanIS(2027).ecart;
    S.immos[0].valeur = 110000; MEMO = null; const b2 = bilanIS(2027).ecart; S.baux[0].depot = 1200; MEMO = null; const c = bilanIS(2027).ecart, chg = changesApresCloture(2026).join(' ; ');
    S.baux[0].depot = 1000; MEMO = null; delete S.sci.dispoFin[2027]; save(); return { a, b: b2, c, chg }; });
  ok(`bilan 2027 toujours équilibré après un bien (100 000 → 110 000) et un dépôt (1 000 → 1 200) changés dans le passé (${r.a}, ${r.b}, ${r.c})`, r.a === 0 && r.b === 0 && r.c === 0);
  ok(`changements signalés : ${txt(r.chg)}`, /biens et amortissements \+9 800,00/.test(txt(r.chg)) && /dépôts de garantie \+200,00/.test(txt(r.chg)));
  r = await p.evaluate(() => { editImmo('g'); const o = document.getElementById('overlay'); return { form: !o.hidden && !!document.querySelector('#mform [name=valeur]') }; });
  ok('ligne d\'amortissement d\'un exercice clôturé : ne s\'ouvre plus en modification (bouton "+ Correction en 2027" à la place)', !r.form);
  await p.evaluate(() => { render(); }); t = txt(await p.locator('#comptesIS').innerText());
  ok('bandeau avec "C\'est noté" ; une fois noté, il disparaît', /C'est noté/.test(t) && await p.evaluate(() => { vuChangesCloture(2026); return !/ont changé après la clôture/.test(document.getElementById('comptesIS').innerText); }));
  ok('réglages : la clôture garde les soldes de fin (pour les à-nouveaux) et l\'empreinte', await p.evaluate(() => { const x = S.sci.exercices[2026]; return Array.isArray(x.soldes) && x.soldes.length > 5 && /^[0-9a-f]{64}$/.test(x.empreinte) && x.fecNom === '123456789FEC20261231.txt'; }));
  // 2027 repart des chiffres figés
  r = await p.evaluate(() => { MEMO = null; const F = contenuFEC(2027).texte.split('\r\n').slice(1).map(l => l.split('\t')), an = F.filter(x => x[0] === 'AN'), s = c => an.filter(x => x[4] === c).reduce((t, x) => t + +x[11].replace(',', '.') - +x[12].replace(',', '.'), 0);
    const aff = F.filter(x => x[8] === 'AG2026'); return { n1: F[0][2], b: s('512'), rep: s('110'), res: s('120'), a471: an.some(x => x[4] === '471'), aff: aff.map(x => x[4] + ':' + x[11] + '/' + x[12]).join(' '), ext: F.filter(x => x[8] === 'EXT2027' && x[4] === '4181').map(x => x[12]).join() }; });
  ok(`FEC 2027 : à-nouveaux = bilan 2026 figé (banque 5 600, report 8 000, résultat 5 697), sans écart (${JSON.stringify(r)})`, r.n1 === '000001' && r.b === 5600 && r.rep === -8000 && r.res === -5697 && !r.a471);
  ok(`FEC 2027 : affectation du résultat 2026 (120 → 110) et extourne des loyers à recevoir (${r.aff} ; ${r.ext})`, r.aff === '120:5697,00/0,00 110:0,00/5697,00' && r.ext === '1050,00');
  // ---------- 5. IR : pas d'écriture d'inventaire de l'IS ----------
  ok('SCI repassée à l\'IR : plus d\'exercice figé qui bloque (dernierExoFige = 0)', await p.evaluate(() => { S.sci.regime = 'IR'; const v = dernierExoFige(); S.sci.regime = 'IS'; return v === 0; }));
  r = await p.evaluate(() => { S.sci.regime = 'IR'; MEMO = null; const t = contenuFEC(2026).texte; S.sci.regime = 'IS'; return t; });
  const I = lire({ texte: r });
  ok('SCI à l\'IR : ni à-nouveaux, ni loyers à recevoir, ni impôt, ni amortissements ; écritures équilibrées et numérotées', !I.R.some(x => x[0] === 'AN' || ['4181', '487', '695', '6811'].includes(x[4])) && Object.values(I.ecr).every(L => Math.abs(L.reduce((s, x) => s + I.num(x[11]) - I.num(x[12]), 0)) < 0.005) && Object.keys(I.ecr).every((n, i) => n === String(i + 1).padStart(6, '0')));
  await p.close();
  // ---------- 5 bis. Deux prêts de 48 000 € débloqués à la banque (entrées "DEBLOCAGE PRET" pas classées), achat payé 130 000 € ----------
  p = await page(2026, 12, 11);
  r = await p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Prêts', siren: '987654321' });
    S.biens = [{ id: 'b1', nom: 'Maison', annee: 2015 }]; S.depenses = [{ id: 'ach', date: '2026-10-22', montant: 130000, categorie: 'Achat du bien / frais d\'acquisition', bienId: 'b1', libelle: 'Notaire' }];
    S.prets = [1, 2].map(i => ({ id: 'pr' + i, banque: 'CA', bienId: 'b1', montant: 48000, taux: 3, duree: 240, premiere: '2026-11-21', assurance: 0, differe: 0, differeType: 'partiel' }));
    const lit = () => { MEMO = null; const L = contenuFEC(2026).texte.split('\r\n').slice(1).map(l => l.split('\t')), s = c => Math.round(L.filter(x => x[4] === c && !/^PRET/.test(x[8])).reduce((t, x) => t + +x[11].replace(',', '.') - +x[12].replace(',', '.'), 0) * 100) / 100; return { b213: s('213'), b512: s('512'), b164: s('164'), direct: L.filter(x => /versé directement/.test(x[10])).length / 2 }; };
    const sans = lit();
    BANQUE.ops = [1, 2].map(i => ({ tx_id: 'deb' + i, date: '2026-10-21', montant: 48000, libelle: 'DEBLOCAGE PRET 04700588532' + i, source: 'pennylane' }));
    const avec = lit(), manque = manquesComptes(2026).map(m => m[0] + ' > ' + m[1]).join(' | '); BANQUE.ops = []; return { sans, avec, manque }; });
  ok(`prêts sans entrée de banque : versés directement pour l'achat (213 = 130 000 + 2 × 48 000 = 226 000) (${JSON.stringify(r.sans)})`, r.sans.b213 === 226000 && r.sans.b164 === -96000 && r.sans.direct === 2);
  ok(`2 entrées "DEBLOCAGE PRET" pas classées : banque créditée (512 = 96 000 − 130 000 = −34 000), 213 pas doublé (130 000), 164 = 96 000 hors intérêts du tableau (${JSON.stringify(r.avec)})`, r.avec.b213 === 130000 && r.avec.b512 === -34000 && r.avec.b164 === -96000 && r.avec.direct === 0);
  ok(`carte : "Banque négative" avec un bouton, même sans bilan de départ (${txt(r.manque)})`, /Banque négative[^|]*[-−]34 000,00[^|]*> ouvertureComptes\(\)/.test(txt(r.manque)));
  await p.close();
  // ---------- 6. Acomptes 2027 (BOI-IS-DECLA-20-10-10 § 120) : 1er = quart de l'impôt 2025 (avant-dernier), 2e = moitié de 2026 − 1er ----------
  etat = JSON.parse(etat); delete etat.sci.exercices; etat = JSON.stringify(etat);
  const acomptes = async (mois, jour) => { const q = await page(2027, mois, jour); const T = await q.evaluate(() => { const vrai = impotIS; impotIS = y => y === 2026 ? Object.assign({}, vrai(y), { is: 8000 }) : vrai(y); MEMO = null; return taches().filter(x => x.key.startsWith('isac-2027')).map(x => x.t + ' | ' + x.d); }); await q.close(); return T.map(txt); };
  let T = await acomptes(3, 1);
  ok(`01/03/2027 (impôt 2025 = 4 000, impôt 2026 = 8 000) : acompte n° 1 = 1 000 (quart de 2025) (${T})`, T.length === 1 && /n° 1[^|]*1 000,00/.test(T[0]) && /impôt 2025/.test(T[0]));
  T = await acomptes(6, 1);
  ok(`01/06/2027 : acompte n° 2 = 4 000 − 1 000 = 3 000 (${T})`, T.length === 1 && /n° 2[^|]*3 000,00/.test(T[0]));
  T = await acomptes(9, 1);
  ok(`01/09/2027 : acompte n° 3 = 2 000 (${T})`, T.length === 1 && /n° 3[^|]*2 000,00/.test(T[0]));
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
var r;
