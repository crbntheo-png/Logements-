// Compta, suites du 23/12 (mode local, horloge fixée, chiffres refaits à la main) : lecture IA d'un bilan ou d'une liasse scannés (bilan de départ et
// comparaison avec le comptable), dépôts de garantie rangés en 156 par le comptable, "C'est le PV de l'AG ?", délai du report en arrière,
// rien n'écrit dans un exercice clôturé (banque au 31/12, dividendes, fin d'année, créance de report en arrière, ventilation des prêts).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ');
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    return p;
  }
  let p = await page(2027, 4, 20);
  /* Même SCI que test119 / test138 : produits 2026 = 12 600, net 5 697, bilan 100 747 ; dépôt de garantie 1 000 (case 175 de l'appli). */
  const init = () => p.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123456789', gerant: 'Camille',
      associes: [{ nom: 'Camille', parts: 60 }, { nom: 'Dominique', parts: 40 }] });
    S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015 }];
    S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide' }];
    for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
    S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
    const d = (id, date, montant, categorie) => S.depenses.push({ id, date, montant, categorie, bienId: 'b1', libelle: categorie });
    d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
    d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
    S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
    S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 5000, resultat: 3000, emprunts: 70000, cca: 20000, dettes: 0, creances: 0, dispo: 12000, deficits: 2000, is: 4000 };
    S.sci.dispoFin = { 2026: 5600 }; save(); MEMO = null; view.comptaAnnee = 2026; view.comptaOnglet = 'comptable'; location.hash = 'compta'; render(); });
  await init(); await p.waitForTimeout(300);
  let r = await p.evaluate(() => [bilanIS(2026).ecart, impotIS(2026).net]);
  ok(`départ identique à test138 : bilan équilibré, net 5 697 (${r})`, r[0] === 0 && r[1] === 5697);

  // ---------- 1. Lecture IA d'un bilan scanné ----------
  /* fnIA simulée : on garde ce que l'appli envoie ; l'IA rend des cases fixes (c120…) et des cases en plus (autres) */
  r = await p.evaluate(async () => { window.ENVOI = null; fnIA = async c => { window.ENVOI = c; return { ok: true, bilan: { annee: 2025, c120: 1000, c156: 'x', c084: 12000.456, c136: -10505, autres: [{ case: '218', montant: 12600 }, { case: '21', montant: 5 }, { case: '242', montant: 'abc' }, { case: '120', montant: 999 }], remarques: '<img src=x onerror=alert(1)>' } }; };
    const bl = new Blob(['%PDF-1.4 scan'], { type: 'application/pdf' }), x = await lireBilanIA(bl, 'application/pdf', 'scan.pdf', ['218', '242', 'abc', '120']);
    return { x, e: { action: window.ENVOI.action, b64: !!window.ENVOI.fichier_b64, texte: window.ENVOI.texte === undefined, type: window.ENVOI.type, codes: window.ENVOI.codes, espace: 'espace' in window.ENVOI } }; });
  ok(`envoi : action "bilan", le PDF lui-même (pas son texte), codes à 3 chiffres seulement (${JSON.stringify(r.e)})`, r.e.action === 'bilan' && r.e.b64 && r.e.texte && r.e.type === 'application/pdf' && JSON.stringify(r.e.codes) === '["218","242","120"]' && r.e.espace);
  ok(`réponse : 120 = 1 000 (pas écrasé par "autres"), 084 = 12 000,46, 136 = −10 505, 218 = 12 600 ; "x", "21", "abc" ignorés ; année 2025 (${JSON.stringify(r.x)})`,
    r.x.an === 2025 && r.x.cases['120'] === 1000 && r.x.cases['084'] === 12000.46 && r.x.cases['136'] === -10505 && r.x.cases['218'] === 12600 && !('156' in r.x.cases) && !('242' in r.x.cases) && !('21' in r.x.cases) && r.x.ia);
  r = await p.evaluate(async () => { fnIA = async () => ({ ok: true, bilan: { annee: 2031, c120: 5 } }); return (await lireBilanIA(new Blob(['%PDF'], { type: 'application/pdf' }), 'application/pdf', 'a.pdf')).an; });
  ok(`année impossible (2031, après aujourd'hui) : pas prise (${r})`, r === 0);
  ok('serveur sans "lit_bilan" (fonction pas encore déployée), ou mode local : pas d\'appel à l\'IA', await p.evaluate(async () => { const a = await iaLitBilan(); return a === false; }));

  /* Bilan de départ : le bilan 2025 du Drive est un scan → "🤖 Le faire lire par l'IA" ; l'écran de vérification s'ouvre rempli, remarque de l'IA échappée */
  r = await p.evaluate(async () => { const o0 = S.sci.ouverture; delete S.sci.ouverture; MEMO = null;
    bilansVus = () => [{ f: { id: 'fb', nom: 'Comptes annuels 2025.pdf', type: 'application/pdf' }, an: 2025, rang: 0 }]; driveVuCharge = async () => {};
    blobFichier = async () => ({ bl: new Blob(['%PDF-1.4 scan sans texte'], { type: 'application/pdf' }), type: 'application/pdf' }); lignesPdf = async () => [];
    IA.credits = { lit_bilan: true, docs_restants: 5 };
    await lireBilanComptable(); const toast1 = (document.querySelector('.toast') || {}).innerText || '', bouton = [...document.querySelectorAll('.toast button, #toasts button')].map(x => x.textContent).join('|');
    fnIA = async c => { window.ENVOI = c; return { ok: true, bilan: { annee: 2025, c120: 1000, c134: 5000, c136: 3000, c156: 71000, c173: 20000, c084: 12000, c028: 100000, c030: 12000, c870: 2000, c306: 4000, autres: [], remarques: '<img src=x onerror=alert(1)>' } }; };
    closeOverlay(); const ret = await lireBilanComptable(2); const f = document.getElementById('mform'), html = document.getElementById('overlay').innerHTML, t = document.getElementById('overlay').innerText;
    const v = f ? { an: f.elements.an.value, capital: f.elements.capital.value, emprunts: f.elements.emprunts.value, cca: f.elements.cca.value } : null; closeOverlay(); S.sci.ouverture = o0; MEMO = null;
    return { toast1, bouton, ret, v, img: /<img src=x/.test(html), lu: /lu par l'IA/.test(t), envoi: window.ENVOI && window.ENVOI.action }; });
  ok(`scan dans le Drive : bouton "🤖 Le faire lire par l'IA" (${r.bouton})`, /Le faire lire par l'IA/.test(r.bouton) && /Choisir le PDF/.test(r.bouton));
  /* Emprunts : 71 000 lus − 1 000 de dépôts de garantie d'après les baux (l'appli les compte à part) = 70 000 */
  ok(`lu par l'IA : écran rempli (2025, capital 1 000, emprunts 71 000 − 1 000 de dépôts = 70 000, comptes courants 20 000), "lu par l'IA", remarque échappée (${JSON.stringify(r.v)})`,
    r.ret === true && r.envoi === 'bilan' && r.v && r.v.an === '2025' && +r.v.capital === 1000 && +r.v.emprunts === 70000 && +r.v.cca === 20000 && r.lu && !r.img);

  // ---------- 2. Comparer avec le comptable : PDF scanné lu par l'IA ; dépôts de garantie rangés en 156 par le comptable ----------
  /* Le comptable met le dépôt de garantie (1 000) dans les emprunts : 156 appli + 1 000, 175 appli − 1 000 → même total : vert, avec l'explication. */
  r = await p.evaluate(async () => { const A = casesLiasse(2026), g = c => (A.find(x => x.c === c) || {}).v;
    const autres = A.filter(x => /^\d{3}$/.test(x.c) && x.v).map(x => ({ case: x.c, montant: x.c === '156' ? x.v + 1000 : x.c === '175' ? x.v - 1000 : x.v }));
    fnIA = async c => { window.ENVOI = c; return { ok: true, bilan: { annee: 2026, autres, remarques: '' } }; }; iaLitBilan = async () => true; lignesPdf = async () => [];
    choisirFichier = async () => new File(['%PDF-1.4 scan'], 'Liasse 2026 scan.pdf', { type: 'application/pdf' });
    await comparerComptable(2026, 1); const t = document.getElementById('overlay').textContent, R = ecartsLiasse(A, Object.fromEntries(autres.map(x => [x.case, x.montant]))); closeOverlay();
    return { a156: g('156'), a175: g('175'), t, codes: (window.ENVOI.codes || []).length, r156: R.find(x => x.c === '156'), r175: R.find(x => x.c === '175') }; });
  ok(`appli : 156 = ${r.a156}, 175 = ${r.a175} (dont 1 000 de dépôts) ; l'IA reçoit les ${r.codes} cases de la liasse de l'appli`, r.a175 >= 1000 && r.codes > 20);
  ok(`156 et 175 : écarts +1 000 / −1 000 qui s'annulent → verts, "ton comptable les range en case 156" (${JSON.stringify([r.r156, r.r175])})`, r.r156.ok && r.r175.ok && r.r156.ecart === -1000 && r.r175.ecart === 1000 && /case 156, l'appli en case 175/.test(r.r156.reclasse));
  ok('écran : "Tout concorde", "lu par l\'IA", explication des dépôts de garantie', /Tout concorde/.test(r.t) && /lu par l'IA/.test(r.t) && /Dépôts de garantie \(1 000,00 €\) : ton comptable les range en case 156/.test(txt(r.t)));
  r = await p.evaluate(() => { const A = casesLiasse(2026), lu = Object.fromEntries(A.filter(x => /^\d{3}$/.test(x.c) && x.v).map(x => [x.c, x.c === '156' ? x.v + 600 : x.c === '175' ? x.v - 1000 : x.v])), R = ecartsLiasse(A, lu);
    return R.filter(x => !x.ok).map(x => x.c).sort().join(); });
  ok(`écarts qui ne s'annulent pas (+600 / −1 000) : restent rouges (${r})`, r === '156,175');
  r = await p.evaluate(async () => { fnIA = async () => { throw new Error("Tu as utilisé tes lectures de documents par l'IA de ce mois-ci."); };
    await comparerComptable(2026, 1); const t = [...document.querySelectorAll('.toast, #toasts')].map(x => x.innerText).join(' '); return { t, ouvert: !document.getElementById('overlay').hidden }; });
  ok(`plus de crédit : message clair + "Choisir un autre PDF", pas d'écran de comparaison (${txt(r.t).slice(0, 120)})`, /lectures de documents/.test(r.t) && /Choisir un autre PDF/.test(r.t) && !r.ouvert);

  // ---------- 3. "C'est le PV de l'AG ?" ----------
  r = await p.evaluate(() => [nomPvSeul('PV.pdf'), nomPvSeul('Procès-verbal 2027.pdf'), nomPvSeul('proces_verbal_signe_12-06-2027.pdf'), nomPvSeul('PV (2).jpg'), nomPvSeul('PV de réception des travaux.pdf'), nomPvSeul('PV assainissement 2027.pdf'), nomPvSeul('PV AG 2027.pdf')]);
  ok(`nom "PV" seul : PV.pdf, Procès-verbal 2027, proces_verbal_signe, PV (2) oui ; PV de réception, PV assainissement, PV AG (déjà reconnu) non (${r})`, r.join() === 'true,true,true,true,false,false,false');
  r = await p.evaluate(() => { S.sci.ag = { 2026: { date: '2027-04-18', prepareLe: '2027-03-30', affectation: 'report' } };
    S.fichiers.push({ id: 'fpv', nom: 'PV 18-04-2027.pdf', date: '2027-04-19', type: 'application/pdf' }, { id: 'frec', nom: 'PV de réception 2027.pdf', date: '2027-04-19', type: 'application/pdf' }); save(); MEMO = null;
    const c0 = carteAG(2026), q = pvAConfirmer(2027), avant = pvRangeAnnee(2027);
    pvConfirmer(2026, 'fpv', 1); const c1 = carteAG(2026), apres = pvRangeAnnee(2027);
    S.sci.ag = { 2026: { date: '2027-04-18', prepareLe: '2027-03-30' } }; pvConfirmer(2026, 'fpv', 0); const c2 = carteAG(2026), q2 = pvAConfirmer(2027);
    S.sci.ag = {}; const q3 = pvAConfirmer(2027);
    return { c0: c0.replace(/<[^>]+>/g, ' '), q: q && q.id, avant, c1: c1.replace(/<[^>]+>/g, ' '), apres: apres && apres.id, c2: c2.replace(/<[^>]+>/g, ' '), q2, q3 }; });
  ok(`AG préparée + fichier "PV 18-04-2027.pdf" : la carte demande "c'est le PV de l'assemblée ?" (Oui / Non / Ouvrir) ; "PV de réception" jamais proposé (${r.q})`, r.q === 'fpv' && !r.avant && /c'est le PV de l'assemblée \?/.test(r.c0) && /Oui, c'est le PV de l'AG/.test(r.c0) && /Non/.test(r.c0));
  ok(`"Oui" : PV rangé pour 2026 (${r.apres}), la carte dit "PV rangé : c'est fini"`, r.apres === 'fpv' && /PV rangé : c'est fini pour 2026/.test(r.c1));
  ok(`"Non" : plus jamais demandé pour ce fichier ; sans AG préparée : jamais demandé (${r.q2}, ${r.q3})`, r.q2 === null && r.q3 === null && !/c'est le PV de l'assemblée/.test(r.c2));

  // ---------- 4. Rien n'écrit dans un exercice clôturé ----------
  r = await p.evaluate(() => { const ex0 = S.sci.exercices; const fige = { le: '2027-04-01', cr: compteResultat(2026), imp: impotIS(2026), bl: bilanIS(2026), soldes: anDepuisFEC(construireFEC(2026).texte) }; S.sci.exercices = Object.assign({}, ex0, { 2026: fige }); MEMO = null; const o = () => !document.getElementById('overlay').hidden;
    const a = (dispoFin(2026), o()); closeOverlay(); const bq = JSON.stringify(S.sci.dispoFin);
    const d = (dividendesAnnee(2026), o()); closeOverlay(); const rg = (ajouterRegul(2026), o()); closeOverlay();
    const ouvert = (dispoFin(2027), o()); closeOverlay(); S.sci.exercices = ex0; MEMO = null; return { a, bq, d, rg, ouvert }; });
  ok(`exercice 2026 clôturé : banque au 31/12/2026, dividendes 2026, fin d'année 2026 ne s'ouvrent plus ; 2027 oui (${JSON.stringify(r)})`, !r.a && !r.d && !r.rg && r.ouvert && r.bq === '{"2026":5600}');
  /* Ventilation des prêts : une échéance d'un mois clôturé n'est plus proposée (le serveur la refuserait) */
  r = await p.evaluate(() => { const e0 = echeancePour; echeancePour = () => ({ p: { id: 'pp' }, e: { date: '2026-03-05', interets: 100, capital: 400, assurance: 0 } }); S.prets = [{ id: 'pp' }];
    S.depenses.push({ id: 'v26', date: '2026-03-05', montant: 500, categorie: A_VENTILER, libelle: 'ECH PRET' }, { id: 'v27', date: '2027-03-05', montant: 500, categorie: A_VENTILER, libelle: 'ECH PRET' });
    const avant = propositionsVentilation().map(x => x.d.id).join(); S.sci.cloture = '2026-12'; const apres = propositionsVentilation().map(x => x.d.id).join();
    delete S.sci.cloture; S.depenses = S.depenses.filter(x => !/^v2/.test(x.id)); S.prets = []; echeancePour = e0; return [avant, apres]; });
  ok(`ventilation : mois ouverts → les échéances 2026 (dont les intérêts de 2026 sans prêt) et 2027 proposées ; mois clôturés jusqu'à 12/2026 → seulement 2027 (${r})`, r[0] === 'v26,int,v27' && r[1] === 'v27');
  await p.close();

  // ---------- 5. Report en arrière : à choisir avec la déclaration (CGI 220 quinquies II) ; créance pas utilisée dans un exercice clôturé ----------
  /* Même cas que test137 : 2025 bénéfice 60 000 (impôt 10 750), 2026 déficit 40 000, 10 000 de dividendes → créance 7 750. */
  const cb = pg => pg.evaluate(() => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI CB', siren: '123456789', associes: [{ nom: 'A', parts: 100 }] });
    S.biens = [{ id: 'C', nom: 'Immeuble C', annee: 2020 }]; S.baux = [{ id: 'lc', nom: 'Loc C', bienId: 'C', loyerHC: 5000, charges: 0, dateEntree: '2024-01-01', suiviDepuis: '2025-01', jourPaiement: 5, typeBail: 'vide' }];
    for (const an of [2025, 2026]) for (let m = 1; m <= 12; m++) S.paiements.push({ id: 'c' + an + m, bailId: 'lc', mois: an + '-' + String(m).padStart(2, '0'), montant: 5000, date: an + '-' + String(m).padStart(2, '0') + '-05' });
    S.depenses.push({ id: 'gros', date: '2026-04-01', montant: 100000, categorie: "Travaux d'entretien / réparation", bienId: 'C', libelle: 'Toiture' });
    S.sci.ouverture = { an: 2024, capital: 1000, reserves: 0, report: 0, resultat: 0, emprunts: 0, cca: 0, dettes: 0, creances: 0, dispo: 1000, deficits: 0, is: 0 }; S.sci.dividendes = { 2026: 10000 }; save(); MEMO = null;
    const c = carryBackCalcul(2026); S.sci.carryBack = { 2026: { le: '2027-04-01' } }; MEMO = null; const choisi = carryBackCalcul(2026), net = impotIS(2026).net;
    return { c, choisi: choisi && choisi.creance, net }; });
  p = await page(2027, 5, 31); r = await cb(p); await p.close();
  ok(`31/05/2027 : encore possible, créance 7 750 (${JSON.stringify(r.c)})`, r.c && r.c.creance === 7750 && !r.c.interdit);
  p = await page(2027, 6, 1); r = await cb(p);
  ok(`01/06/2027 : "Trop tard pour 2026 : … avec la déclaration de résultat 2026" ; déjà choisi avant : il compte toujours (créance ${r.choisi}, net ${r.net})`, r.c && /Trop tard pour 2026/.test(r.c.interdit) && /déclaration de résultat 2026/.test(r.c.interdit) && r.choisi === 7750 && r.net === -32250);
  r = await p.evaluate(() => { MEMO = null; S.sci.exercices = { 2027: { le: '2028-04-01', cr: compteResultat(2027), imp: impotIS(2027), bl: bilanIS(2027), soldes: anDepuisFEC(construireFEC(2027).texte) } }; MEMO = null; utiliserCreanceCB(2026); const f = document.getElementById('mform'); f.m.value = '3000'; f.an.value = '2027'; f.requestSubmit();
    const refus = JSON.stringify(S.sci.carryBack[2026].utilise || []), ouvert = !document.getElementById('overlay').hidden; f.an.value = '2028'; f.requestSubmit(); MEMO = null;
    return { refus, ouvert, ok: JSON.stringify(S.sci.carryBack[2026].utilise) }; });
  ok(`créance : utilisation notée en 2027 (clôturé) refusée, en 2028 acceptée (${JSON.stringify(r)})`, r.refus === '[]' && r.ouvert && r.ok === '[{"an":2028,"montant":3000}]');

  ok(`aucune erreur${errs.length ? ' : ' + errs.join(' | ') : ''}`, !errs.length);
  await b.close();
  console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
