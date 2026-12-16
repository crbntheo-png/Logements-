// Papiers pris tout seuls dans ce que l'appli voit déjà (documents rangés + dossiers Drive lus), mode local, faux Drive, pdf.js simulé :
// 1. "Lire le bilan du comptable" : le bilan 2025 (comptes annuels, liasse 2033-A en page 2, numéros des dettes du millésime 2026) est trouvé,
//    lu sans choix de fichier, l'écran de vérification s'ouvre rempli ; rien n'est enregistré avant "Enregistrer" ; tâche "Bilan 2025 trouvé" ;
// 2. repli : rien dans le Drive → formulaire + bouton "Choisir le PDF" (pas d'ouverture du sélecteur sans geste) ;
// 3. "Créer les prêts" : les papiers sont lus tout seuls à l'ouverture (tableau Crédit Mutuel "Capital dû avant l'échéance" du prêt 01,
//    tableau actualisé au nom muet "CMII-….pdf" du prêt 03, reconnu par son texte), champs remplis, un papier vu à 3 endroits lu une fois ;
//    rien n'est créé avant "Créer" ; 4. repli sans papier ; 5. 390 px, aucune erreur.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[  ]/g, ' ');
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.route(/accounts\.google\.com\/gsi|cdnjs|jsdelivr|unpkg/, r => r.abort());
  await p.clock.install({ time: new Date(2026, 11, 16, 10) }); await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => {
    MCP = null;
    // ---- faux PDF : chaque fichier = des pages, chaque page = des lignes, chaque ligne = des morceaux [texte, x, décalage de hauteur] ----
    const ligne = (...m) => m.map((s, j) => Array.isArray(s) ? s : [s, 40 + j * 60, 0]);
    const liasse = [ligne('DGFiP N° 2033-A-SD 2026'), ligne('Exercice N clos le', '31/12/2025'), ligne('ACTIF', 'Brut', 'Amortissements', 'Net'),
      ligne('Immobilisations corporelles', '028', '100 000', '030', '12 000', '88 000', '80 000'), ligne('Immobilisations financières (1)', '040', '15', '042', '0', '15', '15'),
      ligne('Créances (2) clients et comptes rattachés', '068', '0', '070', '0', '0', '0'),
      // montants placés 1 point plus haut que le libellé (comme dans le vrai PDF) : ils restent sur la ligne
      [['Disponibilités', 40, 0], ['084', 160, 0], ['7 000', 200, 1.2], ['086', 260, 0], ['0', 300, 1.2], ['7 000', 360, 1.2], ['5 383', 420, 1.2]],
      ligne('TOTAL GENERAL (I + II)', '110', '107 015', '112', '12 000', '95 015', '80 015'), ligne('PASSIF', 'Exercice N NET', 'Exercice N-1 NET'),
      ligne('Capital social ou individuel', '120', '30', '30'), ligne('Report à nouveau', '134', '-5 000', '-2 000'), ligne('Résultat de l\'exercice', '136', '-3 000', '-3 000'),
      ligne('TOTAL I', '142', '-7 970', '-4 970'), ligne('Emprunts et dettes assimilées', '156', '95 000', '80 000'), ligne('Fournisseurs et comptes rattachés', '166', '0', '250'),
      ligne('Dettes fiscales et sociales (dont montant de la TVA indiqué dans la case 169)', '169', '0', '172', '0', '0'), ligne('Comptes courants d’associés', '173', '7 985', '4 735'),
      ligne('Autres dettes', '175', '0', '0'), ligne('Produits constatés d\'avance', '174', '0', '0'), ligne('TOTAL III', '176', '102 985', '84 985'), ligne('TOTAL GENERAL (I + II + III)', '180', '95 015', '80 015')];
    const garde = [ligne('Comptes annuels 2025'), ligne('Exercice du 01/01/2025 au 31/12/2025'), ligne('GTP TEST')];
    const tab01 = [ligne('PRET MODULIMMO 15489 04700 00058853201'), ligne('Crédit accordé :', '230575,52 EUR'), ligne('Taux fixe actuel (hors assurance) :', '4,30 %'),
      ligne('Date de', 'Type', 'Capital dû', 'Capital', 'Intérêts', 'Assurance', 'Echéance'), ligne('l\'évènement', 'd\'évènement', 'avant', 'groupe et', 'assurance'),
      ligne('13/10/2023', 'Déblocage', '0,00', '190000,00', '0,00', '0,00', '0,00'), ligne('15/11/2023', 'Échéance intérêt', '190000,00', '0,00', '694,32', '19,25', '713,57'),
      ligne('15/07/2025', 'Déblocage', '229585,86', '168,69', '0,00', '0,00', '0,00'), ligne('15/07/2025', 'Echéance', '0,00', '0,00', '0,00', '18,95', '18,95'), ligne('accessoire')];
    let crd = 229754.55; const dates = []; for (let k = 0; k < 30; k++) { const m = (7 + k) % 12 + 1, y = 2025 + Math.floor((7 + k) / 12); dates.push(`15/${String(m).padStart(2, '0')}/${y}`); }
    dates.forEach((d, k) => { const it = k < 16 ? 1526.42 : r2(crd * 0.043 / 12), cap = k < 16 ? 0 : r2(1526.42 - it), ass = 14.39; tab01.push(ligne(d, 'Echéance', crd.toFixed(2).replace('.', ','), cap.toFixed(2).replace('.', ','), it.toFixed(2).replace('.', ','), '14,39', r2(it + cap + ass).toFixed(2).replace('.', ','))); crd = r2(crd - cap); });
    const cmii = [ligne('PRET MODULIMMO 15489 04700 00058853203'), ligne('Crédit accordé :', '48000,00 EUR'), ligne('Taux fixe actuel (hors assurance) :', '3,70 %'),
      ligne('Date', 'Capital dû', 'Capital', 'Intérêts', 'Assurance', 'Echéance'), ligne('d\'échéance', 'avant l\'échéance', 'groupe et frais', 'assurance')];
    let c3 = 47660.78; for (let k = 0; k < 202; k++) { const m = k % 12 + 1, y = 2027 + Math.floor(k / 12), it = r2(c3 * 0.037 / 12), cap = k === 201 ? c3 : r2(317.35 - it); cmii.push(ligne(`05/${String(m).padStart(2, '0')}/${y}`, c3.toFixed(2).replace('.', ','), cap.toFixed(2).replace('.', ','), it.toFixed(2).replace('.', ','), '2,43', r2(cap + it + 2.43).toFixed(2).replace('.', ','))); c3 = r2(c3 - cap); }
    const pages = L => { const P2 = []; for (let i = 0; i < L.length; i += 45) P2.push(L.slice(i, i + 45)); return P2; };
    window.PDFS = { D_BILAN25: [garde, liasse], D_BILAN24: [garde, liasse], D_TAB01: pages(tab01), D_TAB01B: pages(tab01), D_CMII: pages(cmii) };
    window.LUS = {};
    blobDrive = async x => { LUS[x.id] = (LUS[x.id] || 0) + 1; return new Blob([x.id], { type: 'application/pdf' }); };
    libPdf = async () => ({ getDocument: ({ data }) => ({ promise: (async () => { const id = new TextDecoder().decode(data), P2 = PDFS[id] || [[ligne('rien')]];
      return { numPages: P2.length, getPage: async n => ({ getTextContent: async () => ({ items: P2[n - 1].flatMap((l, k) => l.map(([str, x, dy]) => ({ str, transform: [1, 0, 0, 1, x, 800 - k * 12 + dy] }))) }) }) }; })() }) });
    window.__choix = 0; choisirFichier = async () => { window.__choix++; return null; };
    window.DOCS_GTP = [
      { id: 'D_BILAN25', titre: 'Comptes annuels 2025_signed.pdf', type: 'application/pdf', taille: 575863, modif: '2026-10-20T09:10:36Z', chemin: ['02 - GTP Invest', 'Compta'] },
      { id: 'D_BILAN24', titre: 'Comptes annuels 2024.pdf', type: 'application/pdf', taille: 401000, modif: '2025-05-20T09:10:36Z', chemin: ['02 - GTP Invest', 'Compta'] },
      { id: 'D_PV', titre: 'PV AGE 7 SEPTEMBRE 2026.pdf', type: 'application/pdf', taille: 165497, modif: '2026-10-20T09:10:36Z', chemin: ['02 - GTP Invest', 'Compta'] },
      { id: 'D_TAB01', titre: "2026-05-19 - Crédit Mutuel - Courrier tableau d'amortissement.pdf", type: 'application/pdf', taille: 39174, modif: '2026-11-15T15:27:36Z', chemin: ['02 - GTP Invest', 'Compta'] },
      { id: 'D_TAB01B', titre: "2026-05-19 - Crédit Mutuel - Courrier tableau d'amortissement (1).pdf", type: 'application/pdf', taille: 39174, modif: '2026-11-15T15:27:36Z', chemin: ['02 - GTP Invest', 'Agon'] },
      { id: 'D_CMII', titre: 'CMII-Fae34620-00cb-4002.pdf', type: 'application/pdf', taille: 42978, modif: '2026-12-15T16:45:44Z', chemin: ['02 - GTP Invest', 'Beauchamps', 'Banque'] }];
  });
  const prepare = () => p.evaluate(() => {
    S = blank(); S.faits = { guideMasque: 1 }; S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Test Papiers', siren: '123456789', associes: [{ nom: 'Camille', parts: 50 }, { nom: 'Dominique', parts: 50 }] });
    S.biens = [{ id: 'b1', nom: 'Agon', adresse: '1 rue Test', cp: '50230', ville: 'Agon' }]; S.baux = [];
    // le même tableau du prêt 01 est aussi rangé sur le logement (lien Drive) : il ne doit être lu qu'une fois
    S.fichiers = [{ id: 'drv-D_TAB01-b1', bienId: 'b1', cat: 'Acte d\'achat / prêt', nom: "Courrier tableau d'amortissement", url: 'https://drive.google.com/file/d/D_TAB01xxxxxxxxxxxxxxxxx/view', date: '2026-11-15' }];
    S.fichiers[0].driveId = 'D_TAB01';
    DOCS = { etat: 'pret', fichiers: JSON.parse(JSON.stringify(DOCS_GTP)), dossiers: {} }; LUS = {}; __choix = 0;
    // contenu déjà lu sur l'appareil (lireContenusDrive) : le "CMII" parle d'un prêt
    LU = null; luContenu()['D_CMII'] = { m: '2026-12-15T16:45:44Z', x: ' PRET MODULIMMO 15489 04700 00058853203 CREDIT ACCORDE 48000 00 EUR DATE CAPITAL DU CAPITAL INTERETS ASSURANCE ECHEANCE ' };
    save();
  });
  await prepare();

  // ---------- 1. Bilan trouvé dans le Drive ----------
  let r = await p.evaluate(() => { const L = bilansVus().map(c => c.f.nom + '|' + c.an); const t = taches().find(x => /Bilan .*trouvé dans ton Drive/.test(x.t)); return { L, t: t && t.t, a: t && t.acts[0].join('|') }; });
  ok(`bilans vus : 2025 d'abord, le PV de 2026 ignoré (${r.L.join(' ; ')})`, r.L[0] === 'Comptes annuels 2025_signed.pdf|2025' && r.L.length === 2 && !r.L.some(x => /PV/.test(x)));
  ok(`tâche "${r.t}" [${r.a}]`, r.t === '📋 Bilan 2025 trouvé dans ton Drive' && r.a === 'Lire|lireBilanComptable()|primary');
  await p.evaluate(() => ouvertureComptes()); await p.waitForTimeout(600);
  r = await p.evaluate(() => { const f = document.getElementById('mform'), v = k => f && f.elements[k] && f.elements[k].value;
    return { titre: txt0(document.getElementById('overlay').innerText), cap: v('capital'), rep: v('report'), res: v('resultat'), emp: v('emprunts'), cca: v('cca'), det: v('dettes'), dispo: v('dispo'), brut: v('immoBrut'), am: v('immoAmort'), an: v('an'),
      eq: document.getElementById('eqOuv').textContent, auto: f ? f.querySelectorAll('input.auto').length : 0, saved: !!S.sci.ouverture, choix: __choix, lus: LUS['D_BILAN25'] || 0, l24: LUS['D_BILAN24'] || 0 };
    function txt0(s) { return String(s || '').replace(/\s+/g, ' '); } });
  ok(`lu sans choisir de fichier (${r.choix} sélecteur ouvert, bilan 2025 téléchargé ${r.lus} fois, 2024 ${r.l24} fois)`, r.choix === 0 && r.lus === 1 && r.l24 === 0);
  ok(`écran de vérification rempli : "${(r.titre.match(/\d+ montants? lus? dans "[^"]+"/) || [''])[0]}"`, /lus dans "Comptes annuels 2025_signed\.pdf"/.test(r.titre) && r.auto >= 8);
  ok(`cases : 2025, biens 100 015 / 12 000, banque 7 000 (montant un peu plus haut que son libellé), capital 30, report −5 000, résultat −3 000, emprunts 95 000 (${[r.an, r.brut, r.am, r.dispo, r.cap, r.rep, r.res, r.emp].join(', ')})`,
    r.an === '2025' && r.brut === '100015' && r.am === '12000' && r.dispo === '7000' && r.cap === '30' && r.rep === '-5000' && r.res === '-3000' && r.emp === '95000');
  ok(`dettes du millésime 2026 remises à leur place : case 173 "Comptes courants d'associés" → comptes courants 7 985, autres dettes vides (${r.cca}, "${r.det}")`, r.cca === '7985' && (r.det === '' || r.det === '0'));
  ok(`équilibré, rien enregistré avant "Enregistrer" (${txt(r.eq)})`, /Équilibré/.test(r.eq) && /95.015,00/.test(r.eq) && !r.saved);
  await p.screenshot({ path: '/tmp/test127-bilan.png' });
  r = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(`390 px : pas de défilement de côté (${r})`, r <= 390);
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  r = await p.evaluate(() => ({ o: S.sci.ouverture, t: taches().some(x => /Bilan .*trouvé/.test(x.t)) }));
  ok(`"Enregistrer" : bilan 2025 repris (capital 30, comptes courants 7 985, emprunts 95 000, lu le ${r.o && r.o.luPdf}), la tâche disparaît`, r.o && r.o.an === 2025 && r.o.cca === 7985 && r.o.emprunts === 95000 && r.o.capital === 30 && !!r.o.luPdf && !r.t);
  r = await p.evaluate(async () => { closeOverlay(); ouvertureComptes(); await new Promise(x => setTimeout(x, 300)); const t = document.getElementById('overlay').innerText; closeOverlay(); return { t, l: LUS['D_BILAN25'] }; });
  ok(`bilan déjà saisi : "Repartir du bilan" ouvre le formulaire sans relire le Drive (${r.l} lecture)`, r.l === 1 && /Bilan au 31\/12/.test(r.t));

  // ---------- 2. Repli : rien dans le Drive ----------
  r = await p.evaluate(async () => { delete S.sci.ouverture; DOCS = { etat: 'pret', fichiers: DOCS_GTP.filter(f => !/Comptes annuels/.test(f.titre)), dossiers: {} };
    const n = bilansVus().length, t = taches().some(x => /Bilan .*trouvé/.test(x.t)); const res = await lireBilanComptable(); await new Promise(x => setTimeout(x, 200));
    const toastT = [...document.querySelectorAll('.toast, #toast')].map(e => e.innerText).join(' '), form = !!(document.getElementById('mform') && document.getElementById('mform').elements.an);
    const bt = [...document.querySelectorAll('button')].find(e => /Choisir le PDF/.test(e.textContent)); const c0 = __choix; if (bt) bt.click(); await new Promise(x => setTimeout(x, 100));
    return { n, t, res, toastT, form, bt: !!bt, c0, c1: __choix };
  });
  ok(`rien dans le Drive : pas de tâche, formulaire ouvert, message "${txt(r.toastT).trim()}"`, r.n === 0 && !r.t && r.res === false && r.form && /Pas de bilan du comptable dans ton Drive/.test(r.toastT));
  ok(`le sélecteur ne s'ouvre qu'au geste "📄 Choisir le PDF" (${r.c0} → ${r.c1})`, r.bt && r.c0 === 0 && r.c1 === 1);
  await p.evaluate(() => closeOverlay());

  // ---------- 3. Prêts : papiers lus tout seuls à l'ouverture ----------
  await prepare();
  await p.evaluate(() => {
    const E = [['d3', '2026-10-21', 48000, 'DEBLOCAGE PRET 0470058853203 · AMO 00058853203'], ['d4', '2026-10-21', 48000, 'DEBLOCAGE PRET 0470058853204 · AMO 00058853204'],
      ['c3a', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 03'], ['c4a', '2026-11-06', -253.43, 'ECH PRET CAP+IN 04700 588532 04'],
      ['c3b', '2026-12-05', -319.78, 'ECH PRET CAP+IN 04700 588532 03'], ['c4b', '2026-12-05', -319.78, 'ECH PRET CAP+IN 04700 588532 04'],
      ['p0', '2025-07-15', 168.69, 'DEBLOCAGE PRET 0470058853201 AMO 00058853201'], ['p1', '2025-08-16', -1540.97, 'ECH PRET INT 04700 588532 01'], ['p2', '2025-09-16', -1540.97, 'ECH PRET INT 04700 588532 01'],
      ...['2025-10-16', '2025-11-15', '2025-12-16', '2026-01-16', '2026-02-14', '2026-03-14', '2026-04-16', '2026-05-16', '2026-06-16', '2026-07-16', '2026-08-15', '2026-09-16', '2026-10-16', '2026-11-14'].map((d, i) => ['pi' + i, d, -1540.81, 'ECH PRET INT 04700 588532 01'])];
    const ops = E.map(([tx_id, date, montant, libelle]) => ({ tx_id, date, montant, libelle, source: 'enablebanking' }));
    BANQUE = { etat: 'ok', principal: 'enablebanking', lien: { source: 'enablebanking' }, comptes: [], comptesTous: [], opsTous: ops, ops }; S.prets = []; save();
  });
  r = await p.evaluate(async () => { const L = pretsATrouver().map(x => x.key + '|' + x.manque); const pap = papiersPret().map(f => f.nom);
    creerPretsBanque(); const vite = { msg: (document.getElementById('pb-papiers') || {}).textContent, prets: (S.prets || []).length };
    for (let i = 0; i < 40 && !/rempli|Rien|Aucun/.test((document.getElementById('pb-papiers') || {}).textContent || ''); i++) await new Promise(x => setTimeout(x, 100));
    const f = document.getElementById('mform'), Lx = pretsATrouver(), i1 = Lx.findIndex(x => x.key === '58853201'), i3 = Lx.findIndex(x => x.key === '58853203'), i4 = Lx.findIndex(x => x.key === '58853204');
    const v = n => f.elements[n] ? f.elements[n].value : null;
    return { L, pap, vite, msg: document.getElementById('pb-papiers').textContent, lus: JSON.stringify(LUS), pv1: v('pv' + i1), pv3: v('pv' + i3), pa3: v('pa' + i3), pv4: v('pv' + i4), pa1: v('pa' + i1),
      c1: document.getElementById('pbc' + i1).textContent, c3: document.getElementById('pbc' + i3).textContent, c4: document.getElementById('pbc' + i4).textContent, auto: f.querySelectorAll('input.auto').length,
      lu01: PRETS_LUS['58853201'] && PRETS_LUS['58853201'].tableau && [PRETS_LUS['58853201'].tableau.length, PRETS_LUS['58853201'].tableau[0].date].join('|'), lu03: JSON.stringify(PRETS_LUS['58853203'] || {}), prets: S.prets.length, bouton: (document.getElementById('pb-lire') || {}).hidden };
  });
  ok(`3 prêts dans la banque (${r.L.join(', ')}) ; papiers vus : ${r.pap.length} (${r.pap.join(' ; ')})`, r.L.length === 3 && r.pap.length === 2 && r.pap.some(n => /CMII/.test(n)) && r.pap.some(n => /tableau d'amortissement/.test(n)));
  ok(`lecture lancée toute seule à l'ouverture ("${r.vite.msg}") → "${r.msg}"`, /Je lis tes papiers/.test(r.vite.msg) && /2 prêts remplis/.test(r.msg) && r.bouton === false);
  ok(`le tableau du prêt 01, rangé sur le logement ET vu dans 2 dossiers du Drive, est téléchargé une seule fois (${r.lus})`, JSON.parse(r.lus).D_TAB01 === 1 && !JSON.parse(r.lus).D_TAB01B && JSON.parse(r.lus).D_CMII === 1);
  ok(`prêt 01 : tableau "Capital dû avant" lu après le dernier déblocage (${r.lu01}) : ${r.c1}`, r.lu01 === '30|2025-08-15' && /tableau de la banque lu/.test(r.c1));
  ok(`prêt 01 : champ "montant ou taux" rempli (${r.pv1}) ; pas de case assurance (intérêts seuls dans la banque) : le tableau la donne`, r.pv1 === '229754,55' && r.pa1 === null);
  ok(`prêt 03 : tableau actualisé (commence en 2027, après la 1re échéance) → taux 3,7 %, assurance 2,43, fin 10/2043 = 204 mois (${r.lu03})`, /"taux":3.7/.test(r.lu03) && /"duree":204/.test(r.lu03) && /"assurance":2.43/.test(r.lu03) && !/tableau/.test(r.lu03));
  ok(`prêt 03 : champs remplis et surlignés (${r.pv3}, ${r.pa3}) : ${r.c3}`, r.pv3 === '3,7 %' && r.pa3 === '2,43' && /3,7 % sur 17 ans/.test(r.c3) && /assurance 2,43/.test(r.c3) && r.auto === 3);
  ok(`prêt 04 : aucun papier, champ vide à taper (${r.c4})`, r.pv4 === '' && /Il manque la durée ou le taux/.test(r.c4));
  ok(`rien n'est créé avant "Créer" (${r.vite.prets} puis ${r.prets})`, r.vite.prets === 0 && r.prets === 0);
  await p.screenshot({ path: '/tmp/test127-prets.png' });
  r = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(`390 px : pas de défilement de côté (${r})`, r <= 390);
  await p.click('#mform button.primary'); await p.waitForTimeout(500);
  r = await p.evaluate(() => { const g = k => S.prets.find(x => x.num === k); const a = g('58853201'), c = g('58853203');
    return { n: S.prets.length, a: a && [a.tableau.length, a.montant, a.premiere].join('|'), c: c && [c.montant, c.taux, c.duree, c.assurance].join('|'), d4: !!g('58853204'), t: [...document.querySelectorAll('.toast, #toast')].map(e => e.innerText).join(' ') }; });
  ok(`"Créer" : prêt 01 (tableau ${r.a}) et 03 (${r.c}) créés ; 04 à compléter (${txt(r.t).trim()})`, r.n === 2 && r.a === '30|229754.55|2025-08-15' && r.c === '48000|3.7|204|2.43' && !r.d4 && /1 à compléter/.test(r.t));

  // ---------- 3b. Tableau au nom muet pas encore lu sur l'appareil ("CMII-….pdf" récent, petit) : lu quand même ----------
  r = await p.evaluate(async () => {
    PDFS.D_CMII4 = PDFS.D_CMII.map(pg => pg.map(l => l.map(([t, x, dy]) => [String(t).replace('00058853203', '00058853204'), x, dy])));
    PDFS.D_AUTRE = [[[['Attestation de loyer', 40, 0]], [['rien à voir', 40, 0]]]];
    DOCS.fichiers.push({ id: 'D_CMII4', titre: 'CMII-c659ffb0-00cc-c103.pdf', type: 'application/pdf', taille: 42976, modif: '2026-12-15T16:45:32Z', chemin: ['02 - GTP Invest'] },
      { id: 'D_AUTRE', titre: 'CMII-0279b6618d9f.pdf', type: 'application/pdf', taille: 40000, modif: '2026-12-14T16:45:32Z', chemin: ['02 - GTP Invest'] },
      { id: 'D_VIEUX', titre: 'CMII-aaaaaaaa.pdf', type: 'application/pdf', taille: 40000, modif: '2025-01-14T16:45:32Z', chemin: ['02 - GTP Invest'] });
    S.prets = S.prets.filter(x => x.num !== '58853204'); LUS = {}; save();
    creerPretsBanque(); for (let i = 0; i < 40 && /Je lis/.test((document.getElementById('pb-papiers') || {}).textContent || ''); i++) await new Promise(x => setTimeout(x, 100));
    const L = pretsATrouver(), i4 = L.findIndex(x => x.key === '58853204'), res = { L: L.map(x => x.key).join(','), msg: document.getElementById('pb-papiers').textContent, c4: i4 >= 0 ? document.getElementById('pbc' + i4).textContent : '', lus: JSON.stringify(LUS) };
    closeOverlay(); return res; });
  ok(`prêt 04 : "CMII-…" récent pas encore lu → lu et rempli (${r.c4}) ; l'autre "CMII" sans prêt ne gêne pas, le vieux n'est pas téléchargé (${r.lus})`, r.L === '58853204' && /3,7 % sur 17 ans/.test(r.c4) && /D_CMII4/.test(r.lus) && /D_AUTRE/.test(r.lus) && !/D_VIEUX/.test(r.lus));

  // ---------- 4. Repli : aucun papier ----------
  r = await p.evaluate(async () => { S.prets = []; DOCS = { etat: 'pret', fichiers: [], dossiers: {} }; S.fichiers = []; LUS = {}; save();
    creerPretsBanque(); for (let i = 0; i < 30 && !/Rien|Aucun|rempli/.test((document.getElementById('pb-papiers') || {}).textContent || ''); i++) await new Promise(x => setTimeout(x, 100));
    const m = document.getElementById('pb-papiers').textContent, don = [...document.querySelectorAll('#mform button')].some(e => /Donner le tableau/.test(e.textContent)); closeOverlay(); return { m, don, n: Object.keys(LUS).length }; });
  ok(`sans papier : "${r.m}" + bouton "Donner le tableau de la banque"`, /Aucun papier de prêt dans ton Drive/.test(r.m) && r.don && r.n === 0);

  ok(`aucune erreur (${errs.join(' | ')})`, !errs.length);
  await b.close();
  console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})();
