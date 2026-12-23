// Prêts trouvés dans la banque et échéances ventilées toutes seules (mode local, banque simulée avec les VRAIS libellés de GTP INVEST) :
// déblocages "DEBLOCAGE PRET 0470058853203", échéances "ECH PRET CAP+IN 04700 588532 03" et "ECH PRET INT 04700 588532 01" (intérêts seuls, différé),
// carte "N prêts trouvés", un seul champ (durée OU taux / montant OU taux), création, ventilation automatique (saveAuto) + Annuler,
// intérêts pas comptés deux fois, différé prolongé, tableau lu dans un PDF (lignes), contrat lu, virements entre comptes et apports.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const OUT = __dirname + '/shots124'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.route(/accounts\.google\.com\/gsi|cdnjs|jsdelivr|unpkg/, r => r.abort());
  await p.clock.install({ time: new Date(2026, 11, 12, 10) }); await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => {
    MCP = null;
    const E = [['d3', '2026-10-21', 48000, 'DEBLOCAGE PRET 0470058853203 · AMO 00058853203'], ['d4', '2026-10-21', 48000, 'DEBLOCAGE PRET 0470058853204 · AMO 00058853204'],
      ['f3', '2026-10-21', -480, 'COMMIS PRET 04700 00058853203 · AMO'], ['f4', '2026-10-21', -480, 'COMMIS PRET 04700 00058853204 · AMO'], ['rt', '2026-10-22', 274, 'RETRO COMMIS PRET 04700 0005885 · OPE DU 20261022'],
      ['c3a', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 03'], ['c4a', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 04'],
      ['c3b', '2026-12-05', -319.78, 'ECH PRET CAP+IN 04700 588532 03'], ['c4b', '2026-12-05', -319.78, 'ECH PRET CAP+IN 04700 588532 04'],
      ['i08', '2026-08-15', -1540.81, 'ECH PRET INT 04700 588532 01'], ['i09', '2026-09-16', -1540.81, 'ECH PRET INT 04700 588532 01'], ['i10', '2026-10-16', -1540.72, 'ECH PRET INT 04700 588532 01'], ['i11', '2026-11-14', -1540.72, 'ECH PRET INT 04700 588532 01'],
      ['a1', '2026-10-11', 5000, 'VIR DE M THEO CORBIN · C08W26284M018767'], ['a2', '2026-10-13', 6000, 'VIR SOCIETE CIVILE DP PROJET · 15489-13-26286038046802 · VIR SC DP  PROJETS - APPORT EN CO'],
      ['v1', '2026-11-20', -2000, 'VIR SEPA GTP INVEST LIVRET'], ['v2', '2026-11-21', 1500, 'VIR GTP INVEST COMPTE COURANT'], ['edf', '2026-11-16', -24.91, 'PRLV SEPA EDF CLIENTS PARTICULI · Z124704855639 11403 1   SIMM    114 · CORBIN            ']];
    // historique plus ancien venu de Pennylane (avant la banque en direct) : début du différé du prêt 01 et petit déblocage
    const Pl = [['p0', '2025-07-15', 168.69, 'DEBLOCAGE PRET 0470058853201 AMO 00058853201'], ['p1', '2025-08-16', -1540.97, 'ECH PRET INT 04700 588532 01'], ['p2', '2025-09-16', -1540.97, 'ECH PRET INT 04700 588532 01'],
      ...['2025-10-16', '2025-11-15', '2025-12-16', '2026-01-16', '2026-02-14', '2026-03-14', '2026-04-16', '2026-05-16', '2026-06-16', '2026-07-16'].map((d, i) => ['pi' + i, d, -1540.81, 'ECH PRET INT 04700 588532 01'])];
    const op = s => ([tx_id, date, montant, libelle]) => ({ tx_id, date, montant, libelle, source: s });
    const tous = [...E.map(op('enablebanking')), ...Pl.map(op('pennylane'))];
    window.__BQ = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [], opsTous: tous, ops: tous.filter(o => o.source === 'enablebanking') };
  });

  // ---------- 1. Libellés réels : numéro du prêt et sorte d'opération ----------
  let r = await p.evaluate(() => {
    const L = ['ECH PRET CAP+IN 04700 588532 03', 'ECH PRET INT 04700 588532 01', 'DEBLOCAGE PRET 0470058853204 · AMO 00058853204', 'COMMIS PRET 04700 00058853203 AMO', 'COTIS ASS PRET 04700 588532 01', 'RETRO COMMIS PRET 04700 0005885 · OPE DU 20261022'];
    return { n: L.map(numPret), t: [[L[0], -1], [L[1], -1], [L[2], 1], [L[3], -1], [L[4], -1], [L[5], 274]].map(([libelle, montant]) => typeOpPret({ libelle, montant })) };
  });
  ok(`numéros : ${r.n.join(',')}`, r.n.slice(0, 5).join(',') === '58853203,58853201,58853204,58853203,58853201');
  ok(`sortes : ${r.t.join(',')} (INT = intérêts seuls, RETRO ignoré)`, r.t.join(',') === 'cap,int,deb,frais,ass,');

  // ---------- 2. Les 3 prêts trouvés, ce qui manque ----------
  r = await p.evaluate(() => {
    S = demo(); S.faits = { guideMasque: 1 }; S.sci.forme = 'sci'; S.sci.nom = 'GTP INVEST'; S.sci.regime = 'IS'; S.prets = []; S.depenses = S.depenses.filter(d => !d.banqueTx);
    S.sci.associes = [{ nom: 'Pierre Dutertre', parts: 10 }, { nom: 'Gabriel Noël', parts: 10 }, { nom: 'Théo Corbin', parts: 10 }];
    // comme chez GTP : 3 échéances d'intérêts seuls déjà rangées en "Intérêts d'emprunt", 1 "à ventiler", les 253,43 € "à ventiler"
    const dep = (tx, montant, date, categorie, libelle) => ({ id: 'bq' + tx, date, montant, categorie, bienId: '', libelle, recuperable: false, banqueTx: tx });
    S.depenses.push(dep('i08', 1540.81, '2026-08-15', "Intérêts d'emprunt", 'ECH PRET INT 04700 588532 01'), dep('i09', 1540.81, '2026-09-16', "Intérêts d'emprunt", 'ECH PRET INT 04700 588532 01'),
      dep('i10', 1540.72, '2026-10-16', "Intérêts d'emprunt", 'ECH PRET INT 04700 588532 01'), dep('i11', 1540.72, '2026-11-14', A_VENTILER, 'ECH PRET INT 04700 588532 01'),
      dep('c3a', 253.43, '2026-11-06', A_VENTILER, 'ECH PRET CAP+IN 04700 588532 03'), dep('c4a', 253.43, '2026-11-06', A_VENTILER, 'ECH PRET CAP+IN 04700 588532 04'));
    BANQUE = window.__BQ; save();
    window.__avant = compteResultat(2026).L[294];
    return pretsATrouver().map(x => [x.num, x.montant, x.deblocage, x.premiere, x.mensualite, x.interetsSeuls, x.differe, x.differeEnCours, x.manque, x.indice].join('|'));
  });
  ok(`3 prêts trouvés (${r.length})`, r.length === 3);
  ok(`01 : montant pas dans la banque (168,69 € n'est qu'un reliquat), 1 540,81 € d'intérêts seuls, différé de 16 mois en cours, il manque montant OU taux (${r[0]})`, r[0] === '588532 01|0|2025-07-15|2025-08-16|0|1540.81|16|true|mt|0');
  ok(`03 : 48 000 € le 21/10, 319,78 € par mois (pas la 1re de 253,43), 1re échéance 06/11, il manque durée OU taux, indice ≈ 3,55 % (${r[1]})`, r[1] === '588532 03|48000|2026-10-21|2026-11-06|319.78|0|0|false|dt|3.55');
  ok(`04 pareil, séparé du 03 (${r[2]})`, r[2] === '588532 04|48000|2026-10-21|2026-11-06|319.78|0|0|false|dt|3.55');

  r = await p.evaluate(() => [['15 ans', 'dt'], ['200', 'dt'], ['180 mois', 'dt'], ['3,5 %', 'dt'], ['3.55', 'dt'], ['480 000', 'mt'], ['3,85', 'mt'], ['abc', 'dt']].map(([s, q]) => JSON.stringify(lireChampPret(s, q))).join(' '));
  ok(`un seul champ compris : ${r}`, r === '{"duree":180} {"duree":200} {"duree":180} {"taux":3.5} {"taux":3.55} {"montant":480000} {"taux":3.85} {}');

  // ---------- 3. Carte, tâche, fenêtre "Créer les prêts" ----------
  r = await p.evaluate(async () => {
    SB = {}; SB_USER = { id: 'u1' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }] }; const t = taches().find(x => /prêts? trouvés? dans ta banque/.test(x.t)); const m = manquesComptes(2026).map(x => x[0]).find(x => /trouvés? dans ta banque/.test(x)); SB = null; SB_USER = null; MEMBRES = null;
    view.comptaOnglet = 'comptable'; view.pretsOuverts = true; location.hash = 'compta'; render(); await new Promise(r => setTimeout(r, 300));
    const ban = [...document.querySelectorAll('#prets .banner')].map(x => x.innerText).join(' / ');
    return { t: t && t.t, act: t && t.acts[0][0], m, ban };
  });
  ok(`tâche "${r.t}" avec le bouton "${r.act}"`, r.t === '🏦 3 prêts trouvés dans ta banque' && r.act === 'Créer les prêts');
  ok(`comptes : "${r.m}"`, r.m === '3 prêts trouvés dans ta banque : à créer');
  ok(`carte dans Emprunts : ${r.ban.replace(/\n/g, ' ')}`, /3 prêts trouvés dans ta banque/.test(r.ban) && /Créer les prêts/.test(r.ban));
  await p.evaluate(() => creerPretsBanque()); await p.waitForTimeout(200);
  await p.fill('input[name=pv1]', '3,55 %'); await p.fill('input[name=pv2]', '20 ans'); await p.waitForTimeout(100);
  r = await p.evaluate(() => ({ c: [0, 1, 2].map(i => document.getElementById('pbc' + i).textContent), w: document.documentElement.scrollWidth, ok: document.querySelector('#mform button.primary').textContent,
    bloque: (() => { const x = pretsATrouver()[2], v = { duree: 240 }, pr = pretDeBanque(x, v); return !!controlePret(x, v, pr) && !controlePret(x, { duree: 240, assurance: 0 }, pr); })() }));
  ok(`calcul en direct : 01 "${r.c[0]}"`, /Il manque le montant ou le taux/.test(r.c[0]));
  // le taux tapé sans la durée : 16 ans 7 mois n'est pas un compte rond → l'assurance comprise est proposée (avant : jamais vue)
  ok(`03 avec "3,55 %" : durée pas ronde, l'assurance est proposée "${r.c[1]}"`, /16 ans 7 mois : pas un compte rond/.test(r.c[1]) && /Dont 6,05\s€ d'assurance par mois \(17 ans\)/.test(r.c[1]) && /Non, pas d'assurance/.test(r.c[1]));
  await p.click('#pbc1 button.ghost'); await p.waitForTimeout(100);
  r.c[1] = await p.evaluate(() => document.getElementById('pbc1').textContent);
  ok(`03 après "Non, pas d'assurance" "${r.c[1]}"`, /3,5\d* % sur 16 ans/.test(r.c[1]));
  ok(`04 avec "20 ans" : le taux (5,113 %) ne colle pas avec la 1re échéance, l'assurance est proposée : "${r.c[2]}"`, /5,113 % ne colle pas/.test(r.c[2]) && /Oui, 4\d,\d\d\s€ d'assurance/.test(r.c[2]));
  ok('sans réponse sur l\'assurance, ce prêt ne serait pas créé ; "0" force', r.bloque);
  await p.click('#pbc2 button'); await p.waitForTimeout(100);
  r.c[2] = await p.evaluate(() => document.getElementById('pbc2').textContent);
  ok(`04 après "Oui" : "${r.c[2]}"`, /3,55\d? % sur 20 ans · assurance 4\d,\d\d\s€ par mois/.test(r.c[2]));
  ok(`bouton "${r.ok}", pas de débordement (${r.w}px)`, r.ok === 'Créer les 3 prêts' && r.w <= 390);
  await p.screenshot({ path: OUT + '/creer.png' });
  // sans le 01 : 2 prêts créés, le 01 attend
  await p.click('#mform button.primary'); await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ n: S.prets.length, nums: S.prets.map(x => x.num + ':' + x.taux + ':' + x.duree).join(','), reste: pretsATrouver().map(x => x.num).join(','), toast: (document.getElementById('toast') || {}).innerText || '' }));
  ok(`2 prêts créés (${r.nums}), le 01 reste proposé (${r.reste})`, r.n === 2 && r.reste === '588532 01');
  ok(`message : ${r.toast.replace(/\n/g, ' ')}`, /2 prêts créés/.test(r.toast) && /séparée/.test(r.toast) && /Annuler/.test(r.toast));
  await p.evaluate(() => creerPretsBanque()); await p.waitForTimeout(200);
  await p.fill('input[name=pv0]', '480 000'); await p.waitForTimeout(100);
  r = await p.evaluate(() => document.getElementById('pbc0').textContent);
  ok(`01 avec le montant : "${r}"`, /3,852 % sur 21 ans 4 mois/.test(r) && /durée à confirmer/.test(r) && /intérêts 2026 : 18\s?489,/.test(r));
  await p.click('#mform button.primary'); await p.waitForTimeout(400);

  // ---------- 4. Ventilation automatique ----------
  r = await p.evaluate(() => {
    const d = id => S.depenses.filter(x => x.ventileDe === id).map(x => x.categorie.split(' ')[0] + ':' + x.montant + (x.auto === 'pret' ? '🤖' : '')).sort().join(' ');
    const cr = compteResultat(2026), it = r2(S.prets.reduce((s, x) => s + interetsPretAnnee(x, 2026), 0));
    return { c3a: d('bqc3a'), c3b: d('bqc3b'), i08: d('bqi08'), i11: d('bqi11'), lots: (S.sci.pretLots || []).map(l => l.L.length), pas: S.depenses.filter(x => /^bqpi/.test(x.id)).length, L294: cr.L[294], it, avant: window.__avant, nv: cr.nonVentilees,
      dif: S.prets.find(x => x.num === '58853201').differe, reste: pretsATrouver().length };
  });
  ok(`1re échéance 03 (253,43, raccourcie) : ${r.c3a}`, r.c3a === "Intérêts:76.16🤖 Remboursement:177.27🤖");
  ok(`échéance de décembre pas encore rangée, créée depuis la banque : ${r.c3b}`, /Intérêts:14\d\.\d+🤖/.test(r.c3b) && /Remboursement:17\d\.\d+🤖/.test(r.c3b));
  ok(`"ECH PRET INT" = 100 % intérêts (déjà en intérêts : ${r.i08} ; à ventiler : ${r.i11})`, r.i08 === "Intérêts:1540.81🤖" && r.i11 === "Intérêts:1540.72🤖");
  ok(`intérêts comptés une seule fois : charges 294 = tableaux (${r.L294} = ${r.it}) ; avant : ${r.avant}`, Math.abs(r.L294 - r.it) < 0.01 && r.avant === 4622.34);
  ok(`plus rien "à ventiler" (${r.nv}), plus de prêt proposé (${r.reste})`, r.nv === 0 && r.reste === 0);
  ok(`historique Pennylane de 2026 (janvier à juillet) rangé aussi (${r.pas}), lots ${r.lots}`, r.pas === 7 && r.lots.length === 2);

  // ---------- 5. Annuler, et pas refait tout seul ----------
  r = await p.evaluate(() => {
    const id = S.sci.pretLots[0].id, n0 = S.depenses.filter(d => d.auto === 'pret').length; annulerPretsAuto(id);
    const n1 = S.depenses.filter(d => d.auto === 'pret').length, i08 = S.depenses.find(d => d.id === 'bqi08'), k = ventilerPretsAuto();
    return { n0, n1, i08: i08 && i08.categorie, k, lots: S.sci.pretLots.length, props: propositionsVentilation().length };
  });
  ok(`Annuler remet comme avant (${r.n0} → ${r.n1} morceaux ; i08 = ${r.i08})`, r.n1 < r.n0 && r.i08 === "Intérêts d'emprunt");
  ok(`pas refait tout seul (${r.k}), mais reste proposé à la main (${r.props})`, r.k === 0 && r.props > 0);

  // ---------- 6. Différé prolongé quand la banque montre une nouvelle échéance d'intérêts seuls ----------
  r = await p.evaluate(() => {
    BANQUE.ops.push({ tx_id: 'i12', date: '2026-12-14', montant: -1540.72, libelle: 'ECH PRET INT 04700 588532 01', source: 'enablebanking' }); BANQUE.opsTous.push(BANQUE.ops[BANQUE.ops.length - 1]); BANQUE.ops = BANQUE.ops.slice(); CACHE_HISTO = null;
    const pr = S.prets.find(x => x.num === '58853201'), d0 = pr.differe; ventilerPretsAuto();
    return { d0, d1: pr.differe, dep: S.depenses.filter(d => d.ventileDe === 'bqi12').map(d => d.categorie + ':' + d.montant).join(',') };
  });
  ok(`différé ${r.d0} → ${r.d1} mois ; échéance du 14/12 : ${r.dep}`, r.d1 === r.d0 + 1 && r.dep === "Intérêts d'emprunt:1540.72");

  // ---------- 7. Papiers : tableau d'amortissement en PDF (lignes) et contrat ----------
  r = await p.evaluate(() => {
    const L = ['Tableau d\'amortissement prêt 04700 588532 03', 'Date Echéance Intérêts Capital amorti Assurance Capital restant dû'];
    let crd = 48000; const i = 0.0355 / 12; for (let k = 0; k < 12; k++) { const it = r2(crd * i), cap = r2(319.78 - 9.6 - it); crd = r2(crd - cap); L.push(`${String(5).padStart(2, '0')}/${String((k + 10) % 12 + 1).padStart(2, '0')}/${2026 + (k >= 2 ? 1 : 0)} ${'319,78'} ${String(it.toFixed(2)).replace('.', ',')} ${String(cap.toFixed(2)).replace('.', ',')} 9,60 ${crd.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}`); }
    const T = tableauDepuisLignes(L), C = contratPretTexte('OFFRE DE PRET n° 04700 588532 04. Montant du prêt : 48 000,00 EUR. Durée : 240 mois. Taux débiteur fixe : 3,550 % l\'an.');
    return { n: T.length, t0: T[0] && [T[0].date, T[0].interets, T[0].capital, T[0].assurance, T[0].crd].join('|'), back: lireTableauPret(csvTableau(T)).length, C: JSON.stringify(C) };
  });
  ok(`tableau lu dans les lignes d'un PDF : ${r.n} échéances, 1re ${r.t0}, relu par l'import (${r.back})`, r.n === 12 && /^2026-11-05\|142\|168\.18\|9\.6\|47831\.82$/.test(r.t0) && r.back === 12);
  ok(`contrat lu : ${r.C}`, r.C === '{"montant":48000,"taux":3.55,"duree":240,"key":"58853204"}');

  // ---------- 8. Virements entre comptes, apports ----------
  r = await p.evaluate(() => {
    const o = id => BANQUE.ops.find(x => x.tx_id === id);
    return { a1: JSON.stringify(classerEntree(o('a1'))), a2: JSON.stringify(classerEntree(o('a2'))), v2: classerEntree(o('v2')).cat, v1: virementInterne(o('v1')), edf: virementInterne(o('edf')), pret: virementInterne(o('c3b')), f: listeFactures(2026).manque.some(x => x.k === 'ov1') };
  });
  ok(`apport par le nom : ${r.a1}`, r.a1 === '{"cat":"Apport d\'un associé","qui":"Théo Corbin"}');
  ok(`"APPORT EN COMPTE" d'une société : apport, associé à choisir : ${r.a2}`, r.a2 === '{"cat":"Apport d\'un associé","qui":""}');
  ok(`entrée "VIR GTP INVEST" = ${r.v2}`, r.v2 === 'Virement entre mes comptes');
  ok(`sortie vers le livret de la SCI reconnue (${r.v1}), pas EDF au nom d'un associé (${r.edf}) ni une échéance (${r.pret}), pas de facture demandée (${r.f})`, r.v1 && !r.edf && !r.pret && !r.f);
  r = await p.evaluate(() => { const f = document.createElement('form'); f.innerHTML = `<input name="ok_v1" value="on"><input name="cat_v1" value="${PAS_DEP}"><input name="bien_v1" value="">`; document.body.appendChild(f); const n0 = S.depenses.length; validerSorties(f); f.remove();
    return { vu: S.banqueVus.v1, n: S.depenses.length - n0, regle: Object.values(S.sci.reglesBanque || {}).some(x => x.cat === PAS_DEP) }; });
  ok(`"Pas une dépense" choisi dans la liste : mis de côté (${r.vu}), aucune dépense créée (${r.n}), pas de règle apprise (${r.regle})`, r.vu === 'ignore' && r.n === 0 && !r.regle);


  // ---------- 9. Années pas calculées par l'appli (SCI à l'IR, année déjà déclarée) : rien ne bouge ; morceaux supprimés : pas recréés ----------
  r = await p.evaluate(() => {
    S.sci.regime = 'IR'; S.sci.repriseAmort = 2027; const pr = S.prets.find(x => x.num === '58853203'), e = tableauPret(pr).find(x => x.date.startsWith('2027-01'));
    S.depenses.push({ id: 'm1', date: '2027-01-05', montant: totalEch(e), categorie: A_VENTILER, bienId: '', libelle: 'ECH PRET CAP+IN 04700 588532 03', recuperable: false });
    const n0 = S.depenses.length, k0 = ventilerPretsAuto(), m0 = S.depenses.find(d => d.id === 'm1').categorie;
    delete S.sci.repriseAmort; const k1 = ventilerPretsAuto(), m1 = S.depenses.filter(d => d.ventileDe === 'm1').length;
    S.depenses = S.depenses.filter(d => d.ventileDe !== 'm1'); S.depenses.push({ id: 'm1', date: '2027-01-05', montant: totalEch(e), categorie: A_VENTILER, bienId: '', libelle: 'ECH PRET CAP+IN 04700 588532 03', recuperable: false });
    const k2 = ventilerPretsAuto();
    return { k0, m0, n: S.depenses.length - n0, k1, m1, k2 };
  });
  ok(`année déjà déclarée : rien découpé (${r.k0}, ${r.m0})`, r.k0 === 0 && r.m0 === 'Échéance de prêt (capital + intérêts, à ventiler)');
  ok(`année calculée : découpée (${r.k1}, ${r.m1} morceaux)`, r.k1 === 1 && r.m1 >= 2);
  ok(`morceaux supprimés puis remise "à ventiler" : pas recréée toute seule (${r.k2})`, r.k2 === 0);
  r = await p.evaluate(() => { // Annuler avec un morceau dans un mois clôturé : le lot reste
    S.sci.regime = 'IS'; const lot = S.sci.pretLots[0], n = lot.L.length; S.sci.cloture = '2026-11'; save();
    const avant = moisClos('2026-11-06'); return { avant, n };
  });
  if (r.avant) {
    r = await p.evaluate(() => { const lot = S.sci.pretLots.find(l => l.L.some(x => S.depenses.some(d => x.ids.includes(d.id) && moisClos(d.date)))); if (!lot) return null; const n = lot.L.length; annulerPretsAuto(lot.id); const l2 = S.sci.pretLots.find(l => l.id === lot.id); return { n, reste: l2 ? l2.L.length : 0 }; });
    ok(`Annuler avec un mois clôturé : le lot garde ce qui n'a pas été touché (${JSON.stringify(r)})`, r && r.reste > 0 && r.reste <= r.n);
  } else console.log('  (mois clôturé pas simulable ici : vérification sautée)');

  // ---------- 10. Lecture des PDF par la vraie fonction (pdf.js simulé) : tableau importé, papiers de prêt lus ----------
  r = await p.evaluate(async () => {
    // pdf.js simulé : chaque ligne = des morceaux de texte à la même hauteur
    const lignes = ["Crédit Mutuel - Tableau d'amortissement", 'Prêt n° 04700 588532 03', 'Date Echéance Intérêts Capital amorti Assurance Capital restant dû'];
    let crd = 48000; for (let k = 0; k < 14; k++) { const it = r2(crd * 0.0355 / 12), cap = r2(319.78 - 9.6 - it); crd = r2(crd - cap); const m = (10 + k) % 12 + 1, y = 2026 + Math.floor((10 + k) / 12);
      lignes.push([`05/${String(m).padStart(2, '0')}/${y}`, '319,78', it.toFixed(2).replace('.', ','), cap.toFixed(2).replace('.', ','), '9,60', crd.toLocaleString('fr-FR', { minimumFractionDigits: 2 })].join('|')); }
    const items = []; lignes.forEach((l, n) => l.split('|').forEach((str, j) => items.push({ str, transform: [1, 0, 0, 1, 40 + j * 80, 800 - n * 14] })));
    libPdf = async () => ({ getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPage: async () => ({ getTextContent: async () => ({ items }) }) }) }) });
    blobFichier = async () => ({ bl: new Blob(['%PDF-1.4']), type: 'application/pdf' });
    S.sci.cloture = ''; S.prets = S.prets.filter(x => x.num === '58853201'); S.sci.pretsIgnores = {};
    S.depenses.push({ id: 'm2', date: '2027-01-05', montant: 319.78, categorie: A_VENTILER, bienId: '', libelle: 'ECH PRET CAP+IN 04700 588532 03', recuperable: false }); S.fichiers = (S.fichiers || []).concat([{ id: 'fp1', nom: "Tableau d'amortissement prêt 03", chemin: 'e/compta/t.pdf', type: 'application/pdf' }]);
    save();
    const brut = await lignesPdfTexte(new Blob(['x'])), T = tableauDepuisLignes(brut);
    creerPretsBanque(); await new Promise(r => setTimeout(r, 100)); const n = await lirePapiersPret(); await new Promise(r => setTimeout(r, 50));
    const L = pretsATrouver(), i = L.findIndex(x => x.key === '58853203');
    if (i < 0 || !document.getElementById('pb-papiers')) return { nT: T.length, t0: JSON.stringify(T[0]), dbg: JSON.stringify(L.map(x => x.key)) + JSON.stringify(pretsDansBanque().map(x=>x.key)) + JSON.stringify(S.sci.pretsIgnores) + (BANQUE.lien && BANQUE.ops.length) + ' ' + !!document.getElementById('mform') };
    const res = { nT: T.length, t0: T[0] && [T[0].date, T[0].assurance].join('|'), n, msg: document.getElementById('pb-papiers').textContent, calc: document.getElementById('pbc' + i).textContent };
    closeOverlay(); return res;
  });
  ok(`lignesPdfTexte + tableauDepuisLignes : ${r.nT} échéances (1re ${r.t0})`, r.nT === 14 && r.t0 === '2026-11-05|9.6');
  ok(`"Lire mes papiers de prêt" : ${r.msg} / ${r.calc}`, r.n === 1 && /1 prêt rempli/.test(r.msg) && /tableau de la banque lu/.test(r.calc));
  await p.evaluate(() => importerTableauPret()); await p.waitForTimeout(150);
  await p.setInputFiles('#pret_csv', { name: 'tableau.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') }); await p.waitForTimeout(300);
  r = await p.evaluate(() => ({ ap: document.getElementById('pret_apercu').textContent, txt: document.getElementById('pret_txt').value.split('\n').length, sel: (document.querySelector('#mform select[name=pretBq]') || {}).value }));
  ok(`importer le tableau (PDF) : ${r.ap} (${r.txt} lignes, prêt ${r.sel})`, /14 échéances reconnues/.test(r.ap) && r.txt === 15 && r.sel === '58853203');
  await p.click('#mform button.primary'); await p.waitForTimeout(300);
  r = await p.evaluate(() => { const x = S.prets.find(q => q.num === '58853203'); return x && { n: x.tableau.length, ass: x.assurance, ech: S.depenses.filter(d => d.pretId === x.id && d.ventileDe === 'm2' && d.categorie === 'Assurance emprunteur').length }; });
  ok(`prêt 03 repris du tableau, assurance séparée dans les échéances (${JSON.stringify(r)})`, r && r.n === 14 && r.ass === 9.6 && r.ech >= 1);

  // ---------- 7. Corrections du 23/12 ----------
  r = await p.evaluate(() => {
    const out = {};
    // a. taux tapé (pas la durée) : la vraie assurance du prêt 03 (2,43 €, 17 ans) est retrouvée parce que la durée ne tombe pas rond
    const x3 = { key: '58853203', num: '588532 03', montant: 48000, deblocage: '2026-10-21', premiere: '2026-11-06', mensualite: 319.78, interetsSeuls: 0, differe: 0, taux: 0, duree: 0, indice: 3.55, manque: 'dt' };
    const c = controlePret(x3, { taux: 3.7 }, pretDeBanque(x3, { taux: 3.7 })); out.a = c && [c.a, c.n].join('|');
    out.a0 = controlePret(x3, { taux: 3.7, assurance: 0 }, pretDeBanque(x3, { taux: 3.7, assurance: 0 })); out.a1 = pretDeBanque(x3, { taux: 3.7, assurance: 2.43 }).duree;
    const x3r = { ...x3, mensualite: 317.35 }; out.aRond = controlePret(x3r, { taux: 3.7 }, pretDeBanque(x3r, { taux: 3.7 }));
    // b. lots de l'appli : plus de 10 gardés s'ils ont moins de 13 mois ; un lot sans aucun morceau restant part
    const sauve = JSON.stringify([S.depenses, S.prets, S.sci.pretLots || [], S.immos || []]);
    S.depenses = Array.from({ length: 15 }, (_, k) => ({ id: 'L' + k + '-i', date: '2026-01-01', montant: 1, categorie: "Intérêts d'emprunt" }));
    const lots = Array.from({ length: 15 }, (_, k) => ({ id: 'l' + k, le: k < 12 ? '2026-12-0' + (k % 9 + 1) : '2025-06-01', L: [{ orig: null, ids: ['L' + k + '-i'] }] }));
    lots[3].L[0].ids = ['parti-i']; out.b = garderPretLots(lots).map(l => l.id).join(',');
    // c. intérêts pas comptés deux fois : la même échéance vue par la banque en direct et Pennylane, pas fusionnée (ex. après Annuler)
    S.prets = [{ id: 'pr1', num: '58853201', banque: 'Prêt', montant: 480000, taux: 3.852, duree: 256, premiere: '2025-08-16', differe: 17, differeType: 'partiel', assurance: 0 }];
    const B0 = BANQUE; BANQUE = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [],
      opsTous: [{ tx_id: 'E1', date: '2026-11-14', montant: -1540.72, libelle: 'ECH PRET INT 04700 588532 01', source: 'enablebanking' }, { tx_id: 'P1', date: '2026-11-14', montant: -1540.72, libelle: 'ECH PRET INT 04700 588532 01', source: 'pennylane' }] };
    BANQUE.ops = BANQUE.opsTous.filter(o => o.source === 'enablebanking'); CACHE_HISTO = null;
    S.depenses = ['E1', 'P1'].map(t => ({ id: 'x' + t, date: '2026-11-14', montant: 1540.72, categorie: "Intérêts d'emprunt", bienId: '', libelle: 'ECH PRET INT 04700 588532 01', banqueTx: t }));
    const cv = depensesCouvertes(); out.c = ['xE1', 'xP1'].filter(i => cv.has(i)).join(',');
    // d. trésorerie : le 05/12, l'échéance du prêt 03 déjà prélevée (05/12) n'est pas recomptée (tableau daté du 06/12) → plus de fausse alerte
    S.depenses = []; S.prets = [{ id: 'pr3', num: '58853203', banque: 'Prêt', montant: 48000, taux: 3.7, duree: 204, premiere: '2026-11-06', assurance: 2.43, differe: 0 }];
    BANQUE.ops = [{ tx_id: 'c3b', date: '2026-12-05', montant: -319.78, libelle: 'ECH PRET CAP+IN 04700 588532 03', source: 'enablebanking' }]; BANQUE.opsTous = BANQUE.ops; BANQUE.comptes = [{ nom: 'C', solde: 2700 }];
    const j0 = TODAY.getDate(), seuil0 = S.sci.seuilTreso, sb0 = SB; TODAY.setDate(5); SB = {}; S.sci.seuilTreso = 2500;
    try { const T = tresorerie(); out.d = [T.mois[0].prets, T.mois[1].prets, T.sous ? T.sous.m : 'non'].join('|'); } finally { TODAY.setDate(j0); SB = sb0; S.sci.seuilTreso = seuil0; }
    // e. un prêt vu dans la banque mais pas saisi reste dans la trésorerie (avant : oublié dès qu'un autre prêt était saisi)
    S.depenses = ['2026-09-16', '2026-10-16', '2026-11-14'].map((d, k) => ({ id: 'i' + k, date: d, montant: 1540.72, categorie: "Intérêts d'emprunt", bienId: '', libelle: 'ECH PRET INT 04700 588532 01' }));
    SB = {}; try { const T = tresorerie(); out.e = [T.pretsMoyen, T.mois[1].prets].join('|'); } finally { SB = sb0; }
    BANQUE = B0; CACHE_HISTO = null; const [d0, p0, l0, i0] = JSON.parse(sauve); S.depenses = d0; S.prets = p0; S.sci.pretLots = l0; S.immos = i0;
    return out;
  });
  ok(`taux tapé seul : "Dont 2,43 € d'assurance (17 ans) ?" (${r.a}) ; avec 0 : rien (${r.a0}) ; avec 2,43 : ${r.a1} mois ; échéance qui tombe rond : rien (${r.aRond})`, r.a === '2.43|204' && r.a0 === null && r.a1 === 204 && r.aRond === null);
  ok(`lots gardés : 13 mois (11 récents + plus de 10), le lot sans morceau retiré, les vieux au-delà de 10 retirés (${r.b})`, r.b === 'l0,l1,l2,l4,l5,l6,l7,l8,l9,l10,l11');
  ok(`même échéance en double (banque + Pennylane) : les deux couvertes par le tableau, pas d'intérêts en plus (${r.c})`, r.c === 'xE1,xP1');
  ok(`trésorerie le 05/12 : prêt 03 déjà prélevé pas recompté (décembre ${r.d.split('|')[0]} €, janvier ${r.d.split('|')[1]} €, alerte : ${r.d.split('|')[2]})`, r.d === '0|319.78|non');
  ok(`prêt 01 pas saisi : sa moyenne reste dans la trésorerie (${r.e})`, /^1540\.72\|1860\.5\d?$/.test(r.e));

  ok(`aucune erreur (${errs.join(' | ')})`, !errs.length);
  await b.close();
  console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
