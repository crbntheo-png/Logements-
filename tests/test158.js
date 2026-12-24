// Import guidé (sans IA) : 3 fichiers d'exemple — tableur maison (titre, totaux, ancien locataire, onglets paiements et dépenses),
// export type Rentila (feuilles Biens / Locataires / Locations / Finances, d'après l'aide publique de Rentila), CSV avec erreurs.
// Aperçu avant import, doublons (fusionner / ignorer, jamais écraser), mois clôturés respectés, "Déjà payé ?" sans fausse dette,
// rapport final, "Annuler l'import" en un geste, 390 px, aucune erreur JS. Mode local (FAKE de test2).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const XLSX = require('./vendor/xlsxpkg/package/xlsx.js');
const out = __dirname + '/shots158'; fs.mkdirSync(out, { recursive: true });
const FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const xlsx = feuilles => { const wb = XLSX.utils.book_new(); Object.entries(feuilles).forEach(([n, L]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(L), n)); return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }); };
// 1. Tableur maison
const F1 = xlsx({
  'Mes locations': [['MES LOCATIONS 2026'], [], ['Appart', 'Adresse', 'Locataire', 'Mail', 'Tél', 'Loyer HC', 'Charges', 'Entrée', 'Statut', 'Payé le'],
    ['T2 Lilas', '12 rue des Lilas 35000 Rennes', 'Paul MARTIN', 'paul.martin@exemple.fr', '06 11 22 33 44', '620,00 €', 40, '01/09/2024', 'en place', 5],
    ['Studio Gare', '3 place de la Gare 35000 Rennes', 'Léa Durand', 'lea.d@exemple.fr', '', 450, 30, '15/02/2025', 'en place', 5],
    ['Studio Gare', '3 place de la Gare 35000 Rennes', 'Ancien : Marc Petit', '', '', 430, 30, '01/01/2022', 'parti en 2024', ''],
    ['Maison Vern', '8 chemin du Bois 35770 Vern-sur-Seiche', '', '', '', '', '', '', 'vide, à louer', ''],
    ['TOTAL', '', '', '', '', 1070, 70, '', '', '']],
  'Paiements': [['Date', 'Locataire', 'Mois', 'Montant'], ['03/10/2026', 'Paul Martin', 'octobre 2026', '660,00 €'], ['04/11/2026', 'MARTIN Paul', '11/2026', 660], ['02/12/2026', 'Paul Martin', '2026-12', '660'],
    ['02/11/2026', 'Léa Durand', 'nov. 2026', '480,00'], ['02/12/2026', 'Lea DURAND', 'déc. 2026', '480,00'], ['05/03/2025', 'Paul Martin', 'mars 2025', '660,00']],
  'Dépenses': [['Date', 'Logement', 'Catégorie', 'Détail', 'Montant'], ['15/10/2026', 'T2 Lilas', 'Taxe foncière', 'Taxe foncière 2026', '1 020,00 €'], ['05/11/2026', 'Studio Gare', 'Travaux', 'Plombier fuite', '180,50'], ['10/06/2025', 'T2 Lilas', 'Assurance PNO', 'PNO 2025', '120']]
});
// 2. Export type Rentila (Mon compte › Export du compte › Excel : une feuille par rubrique)
const F2 = xlsx({
  'Biens': [['Identifiant', 'Type', 'Adresse', 'Code postal', 'Ville', 'Surface (m²)'], ['Appt Rennes', 'Appartement T2', '4 rue Nationale', '35000', 'Rennes', 45], ['Studio Nantes', 'Studio', '9 quai de la Fosse', '44000', 'Nantes', 22]],
  'Locataires': [['Civilité', 'Prénom', 'Nom', 'E-mail', 'Téléphone mobile'], ['Mme', 'Sophie', 'Bernard', 'sophie.b@exemple.fr', '06 01 02 03 04'], ['M.', 'Hugo', 'Lefèvre', 'hugo@exemple.fr', '']],
  'Locations': [['Bien', 'Locataire(s)', 'Type de bail', 'Début', 'Fin', 'Loyer HC', 'Charges', 'Dépôt de garantie', 'Jour de paiement'],
    ['Appt Rennes', 'Sophie Bernard', 'Bail d\'habitation vide', '01/02/2025', '', 700, 50, 700, 1], ['Studio Nantes', 'Hugo Lefèvre', 'Bail meublé', '15/09/2023', '31/08/2026', 500, 40, 1000, 5]],
  'Finances': [['Date', 'Bien', 'Type', 'De', 'Description', 'Montant', 'Contrat de location', 'Période'],
    ['01/12/2026', 'Appt Rennes', 'Loyer', 'Sophie Bernard', 'Loyer décembre', 750, 'Sophie Bernard', '01/12/2026 - 31/12/2026'],
    ['03/11/2026', 'Appt Rennes', 'Loyer', 'Sophie Bernard', 'Loyer novembre', 750, 'Sophie Bernard', '01/11/2026 - 30/11/2026'],
    ['05/08/2026', 'Studio Nantes', 'Loyer', 'Hugo Lefèvre', 'Loyer août', 540, 'Hugo Lefèvre', '01/08/2026 - 31/08/2026'],
    ['20/10/2026', 'Appt Rennes', 'Taxe foncière', '', 'Taxe foncière 2026', 890, '', ''],
    ['01/02/2025', 'Appt Rennes', 'Dépôt de garantie', 'Sophie Bernard', 'Dépôt', 700, 'Sophie Bernard', ''],
    ['12/11/2026', 'Studio Nantes', 'Travaux', 'Serrurerie Dupuis', 'Serrurier', 150, '', '']]
});
// 3. CSV avec erreurs (point-virgule, montant illisible, date impossible, logement manquant, ligne de total)
const F3 = Buffer.from('\uFEFFLogement;Locataire;Loyer;Date d\'entrée;E-mail\r\nAppart Bleu;Jean Dupont;"1 050,00 €";31/02/2024;jean@x.fr\r\nAppart Rouge;Alice Roy;abc;01/03/2024;\r\n;Bob Sans Logement;600;01/01/2025;\r\nAppart Vert;Chloé Petit;750;2024-05-01;\r\nTOTAL;;2400;;\r\n', 'utf8');
const F4 = Buffer.from('Nom;Prix\r\nPomme;2\r\n', 'utf8');
fs.writeFileSync(out + '/1-tableur-maison.xlsx', F1); fs.writeFileSync(out + '/2-export-rentila.xlsx', F2); fs.writeFileSync(out + '/3-avec-erreurs.csv', F3);
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route('**/xlsx/0.18.5/xlsx.full.min.js', r => r.fulfill({ path: __dirname + '/vendor/xlsxpkg/package/dist/xlsx.full.min.js', contentType: 'application/javascript' }));
  await p.clock.install({ time: new Date(2026, 11, 24, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  const depart = () => p.evaluate(() => { S = blank(); Object.assign(S.sci, { nom: 'SCI Test', gerant: 'Théo', email: 'proprio@test.fr', cloture: '2025-12' });
    S.biens.push({ id: 'bg', nom: 'Studio Gare', adresse: '3 place de la Gare', cp: '35000', ville: 'Rennes', type: 'Studio' });
    S.baux.push({ id: 'll', bienId: 'bg', nom: 'Léa Durand', email: '', tel: '07 00 00 00 00', typeBail: 'vide', dateEntree: '2025-02-15', suiviDepuis: '2026-11', loyerHC: '450', charges: '30', jourPaiement: '5', revisions: [] });
    S.paiements.push({ id: 'p0', bailId: 'll', mois: '2026-11', montant: 480, date: '2026-11-02', mode: 'virement' });
    localStorage.removeItem(KEY + '-import'); DERNIER_IMPORT = null; save(); location.hash = 'biens'; render(); });
  const fichier = (buf, nom) => p.evaluate(([b64, nom]) => { const u = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); window.__f = new File([u], nom); window.choisirFichier = () => Promise.resolve(window.__f); }, [buf.toString('base64'), nom]);
  const largeur = () => p.evaluate(() => { const m = document.querySelector('#overlay .modal'); return { page: document.documentElement.scrollWidth, modal: m ? m.scrollWidth - m.clientWidth : 0 }; });
  const etat = () => p.evaluate(() => ({ biens: S.biens.length, baux: S.baux.length, pai: S.paiements.length, dep: S.depenses.length }));

  // --- lecteurs tolérants
  const L = await p.evaluate(() => ({ m: ['1 234,56 €', '1.234,56', '1,234.56', '-45,20', '(45,20)', '1 050', '620,00 €', 'abc', 1200].map(montantImp),
    d: ['01/09/2024', '2024-09-01', '1er septembre 2024', '09/13/2024', '31/02/2024', '3/10/26', 45536].map(dateImp), mo: ['octobre 2026', 'nov. 2026', '11/2026', '2026-12', '01/12/2026 - 31/12/2026', 'déc. 2026'].map(moisImp),
    c: ['Locataire(s)', 'Loyer HC', 'Loyer charges comprises', 'Début', 'Fin', 'Payé le', 'Jour de paiement', 'Tenant', 'Monthly rent', 'Start date', 'Deposit', 'Amount', 'Prénom du locataire', 'E-mail du locataire', 'Surface (m²)', 'Contrat de location', 'Période'].map(champImport) }));
  t(JSON.stringify(L.m) === JSON.stringify([1234.56, 1234.56, 1234.56, -45.2, -45.2, 1050, 620, null, 1200]), 'montants : ' + JSON.stringify(L.m));
  t(JSON.stringify(L.d) === JSON.stringify(['2024-09-01', '2024-09-01', '2024-09-01', '2024-09-13', '', '2026-10-03', '2024-09-01']), 'dates : ' + JSON.stringify(L.d));
  t(JSON.stringify(L.mo) === JSON.stringify(['2026-10', '2026-11', '2026-11', '2026-12', '2026-12', '2026-12']), 'mois : ' + JSON.stringify(L.mo));
  t(JSON.stringify(L.c) === JSON.stringify(['nom', 'loyerHC', 'loyerCC', 'dateEntree', 'dateSortie', 'date', 'jourPaiement', 'nom', 'loyerHC', 'dateEntree', 'depot', 'montant', 'prenom', 'email', 'surface', 'lien', 'mois']), 'colonnes FR / EN reconnues : ' + JSON.stringify(L.c));

  // --- 1. tableur maison
  await depart(); const e0 = await etat();
  t(await p.isVisible('button:has-text("Depuis un tableur")'), 'Biens : bouton "📊 Depuis un tableur" (mode local)');
  await p.click('button:has-text("Depuis un tableur")'); await p.waitForTimeout(200);
  let v = await p.evaluate(() => [...document.querySelectorAll('#overlay button')].map(x => x.innerText.trim()));
  t(['Choisir mon fichier', 'Je viens de Rentila', 'Le modèle Excel'].every(m => v.some(x => x.includes(m))), 'fenêtre d\'import : 3 gros boutons ' + JSON.stringify(v));
  await p.screenshot({ path: out + '/0-depart.png' });
  await fichier(F1, 'mes-locations.xlsx'); await p.click('button:has-text("Choisir mon fichier")'); await p.waitForTimeout(600);
  v = await p.evaluate(() => ({ titre: document.querySelector('#overlay h2').innerText, bilan: [...document.querySelectorAll('#overlay .bilan-ia b')].map(x => +x.innerText), dbl: [...document.querySelectorAll('#overlay .imp-dbl')].map(x => x.innerText.split('\n')[0]), sel: [...document.querySelectorAll('#overlay .imp-dbl select')].map(s => s.value), etapes: [...document.querySelectorAll('#overlay .imp-etape-h b')].map(x => x.innerText), pourquoi: (document.querySelector('#overlay details summary') || {}).innerText, ign: IMPORT && planImport(IMPORT).ign.map(x => x.raison) }));
  await p.screenshot({ path: out + '/1-apercu.png', fullPage: true });
  t(/Ce que je vais importer/.test(v.titre) && JSON.stringify(v.bilan) === '[2,1,4,2]', 'aperçu : 2 logements, 1 locataire, 4 paiements, 2 dépenses ' + JSON.stringify(v.bilan));
  t(JSON.stringify(v.etapes) === JSON.stringify(['1. Logements', '2. Locataires', '3. Paiements de loyer', '4. Dépenses']), 'import par étapes, dans l\'ordre ' + JSON.stringify(v.etapes));
  t(v.dbl.length === 2 && v.dbl.some(x => /Studio Gare/.test(x)) && v.dbl.some(x => /Léa Durand/.test(x)) && v.sel.every(s => s === 'fusion'), 'doublons trouvés (logement et locataire déjà là) : fusionner proposé ' + JSON.stringify(v.dbl));
  t(v.ign.includes('ancien locataire sans date de départ') && v.ign.some(r => /période clôturée/.test(r)) && v.ign.includes('déjà dans l\'appli') && v.ign.length === 4, 'lignes écartées : ancien locataire, mois clôturés, déjà dans l\'appli ' + JSON.stringify(v.ign));
  t((await largeur()).page <= 390 && (await largeur()).modal <= 0, '390 px : rien ne dépasse dans l\'aperçu ' + JSON.stringify(await largeur()));
  t(JSON.stringify(await etat()) === JSON.stringify(e0), 'aperçu : rien n\'est encore créé');
  await p.click('#overlay button:has-text("Tout importer")'); await p.waitForTimeout(500);
  v = await p.evaluate(() => ({ titre: document.querySelector('#overlay h2').innerText, msg: document.querySelector('#overlay .gros-msg b').innerText, bt: [...document.querySelectorAll('#overlay button')].map(x => x.innerText.trim()), pourquoi: (document.querySelector('#impPourquoi summary') || {}).innerText }));
  await p.screenshot({ path: out + '/2-rapport.png', fullPage: true });
  t(/Import terminé/.test(v.titre) && v.msg === '2 logements, 1 locataire, 4 paiements, 2 dépenses importés' && /4 lignes ignorées/.test(v.pourquoi), 'rapport : "' + v.msg + '" · ' + v.pourquoi);
  t(v.bt.some(x => /Voir mes locataires/.test(x)) && v.bt.some(x => /Annuler l'import/.test(x)), 'rapport : la suite en un geste (voir, annuler) ' + JSON.stringify(v.bt));
  v = await p.evaluate(() => { const paul = S.baux.find(x => x.nom === 'Paul MARTIN'), lea = bail('ll'), lilas = S.biens.find(x => x.nom === 'T2 Lilas');
    return { e: { biens: S.biens.length, baux: S.baux.length, pai: S.paiements.length, dep: S.depenses.length }, gare: S.biens.filter(x => /gare/i.test(x.nom)).length, paul: paul && { de: paul.dateEntree, suivi: paul.suiviDepuis, q: paul.moisAConfirmer || '', j: paul.jourPaiement, hc: paul.loyerHC, dette: detteBail(paul), pai: S.paiements.filter(x => x.bailId === paul.id).map(x => x.mois).sort() },
      lea: { email: lea.email, tel: lea.tel, pai: S.paiements.filter(x => x.bailId === 'll').map(x => x.mois).sort(), dette: detteBail(lea) }, lilas: lilas && [lilas.adresse, lilas.cp, lilas.ville], dep: S.depenses.map(d => [d.date, d.montant, d.categorie, d.bienId === (lilas || {}).id]), clos: S.paiements.concat(S.depenses).some(x => String(x.date).startsWith('2025')) }; });
  t(v.e.biens === 3 && v.gare === 1 && v.e.baux === 2, 'rien en double : Studio Gare et Léa pas recréés ' + JSON.stringify(v.e));
  t(v.paul && v.paul.de === '2024-09-01' && v.paul.hc === '620' && v.paul.j === '5' && JSON.stringify(v.paul.pai) === '["2026-10","2026-11","2026-12"]', 'Paul créé avec ses 3 paiements ' + JSON.stringify(v.paul));
  t(v.paul && v.paul.suivi === '2026-12' && !v.paul.q && v.paul.dette === 0, 'Paul : suivi à partir de ce mois, décembre déjà payé (pas de question), aucune dette ' + JSON.stringify(v.paul));
  t(v.lea.email === 'lea.d@exemple.fr' && v.lea.tel === '07 00 00 00 00' && JSON.stringify(v.lea.pai) === '["2026-11","2026-12"]' && v.lea.dette === 0, 'Léa fusionnée : e-mail ajouté (case vide), téléphone gardé, paiement de décembre ajouté, novembre pas en double ' + JSON.stringify(v.lea));
  t(JSON.stringify(v.lilas) === '["12 rue des Lilas","35000","Rennes"]', 'adresse découpée (rue, code postal, ville)');
  t(v.dep.length === 2 && v.dep.some(d => d[0] === '2026-10-15' && d[1] === 1020 && d[2] === 'Taxe foncière' && d[3]) && v.dep.some(d => d[1] === 180.5 && d[2] === "Travaux d'entretien / réparation") && !v.clos, 'dépenses : catégories reconnues, rien dans les mois clôturés ' + JSON.stringify(v.dep));
  // annuler l'import
  await p.click('#overlay button:has-text("Annuler l\'import")'); await p.waitForTimeout(150); await p.click('#cyes'); await p.waitForTimeout(300);
  v = await p.evaluate(() => ({ e: { biens: S.biens.length, baux: S.baux.length, pai: S.paiements.length, dep: S.depenses.length }, email: bail('ll').email, tel: bail('ll').tel, toast: document.getElementById('toast').innerText }));
  t(JSON.stringify(v.e) === JSON.stringify(e0) && v.email === '' && v.tel === '07 00 00 00 00' && /Import annulé/.test(v.toast), '"Annuler l\'import" : tout revient comme avant (e-mail de Léa vidé, rien d\'autre touché) ' + JSON.stringify(v));
  // "Ignorer" un doublon : le locataire existant et ses paiements ne bougent pas
  await p.evaluate(() => importTableur()); await p.waitForTimeout(100); await p.evaluate(() => lireTableur()); await p.waitForTimeout(500);
  await p.selectOption('#overlay select[name^=dl]', 'ignorer'); await p.click('#overlay button:has-text("Tout importer")'); await p.waitForTimeout(400);
  v = await p.evaluate(() => ({ email: bail('ll').email, pai: S.paiements.filter(x => x.bailId === 'll').length, baux: S.baux.length }));
  t(v.email === '' && v.pai === 1 && v.baux === 2, 'doublon "Ignorer" : Léa laissée telle quelle ' + JSON.stringify(v));
  await p.evaluate(() => closeOverlay());

  // --- 2. export type Rentila
  await depart(); await p.evaluate(() => importTableur()); await p.waitForTimeout(100);
  await p.click('button:has-text("Je viens de Rentila")'); await p.waitForTimeout(150);
  v = await p.evaluate(() => document.getElementById('overlay').innerText);
  t(/Mon compte › Export du compte/.test(v) && /Export format Excel/.test(v), 'mode "Je viens de Rentila" : les 3 gestes dans Rentila');
  await p.screenshot({ path: out + '/3-rentila.png' });
  await fichier(F2, 'export-rentila.xlsx'); await p.click('button:has-text("Choisir le fichier exporté")'); await p.waitForTimeout(600);
  v = await p.evaluate(() => ({ txt: document.getElementById('overlay').innerText, bilan: [...document.querySelectorAll('#overlay .bilan-ia b')].map(x => +x.innerText), ign: planImport(IMPORT).ign.map(x => x.raison) }));
  await p.screenshot({ path: out + '/4-apercu-rentila.png', fullPage: true });
  t(/Export Rentila reconnu/.test(v.txt) && JSON.stringify(v.bilan) === '[2,2,3,2]' && JSON.stringify(v.ign) === '["dépôt de garantie : noté sur le bail, pas un loyer"]', 'Rentila reconnu : 2 logements, 2 locataires, 3 paiements, 2 dépenses ; le dépôt écarté ' + JSON.stringify(v.bilan) + JSON.stringify(v.ign));
  t((await largeur()).page <= 390 && (await largeur()).modal <= 0, '390 px (Rentila) ' + JSON.stringify(await largeur()));
  await p.click('#overlay button:has-text("Tout importer")'); await p.waitForTimeout(500);
  v = await p.evaluate(() => { const so = S.baux.find(x => /Sophie/.test(x.nom)), hu = S.baux.find(x => /Hugo/.test(x.nom)), ap = S.biens.find(x => x.nom === 'Appt Rennes');
    return { so: so && { email: so.email, tel: so.tel, de: so.dateEntree, depot: so.depot, j: so.jourPaiement, q: so.moisAConfirmer || '', dette: detteBail(so), bien: bien(so.bienId).nom }, hu: hu && { sortie: hu.dateSortie, type: hu.typeBail, dette: detteBail(hu), pai: S.paiements.filter(x => x.bailId === hu.id).map(x => x.mois) },
      ap: ap && [ap.type, ap.surface, ap.cp, ap.ville], dep: S.depenses.map(d => [d.categorie, d.montant]), msg: document.querySelector('#overlay .gros-msg b').innerText }; });
  t(v.so && v.so.email === 'sophie.b@exemple.fr' && v.so.tel === '06 01 02 03 04' && v.so.de === '2025-02-01' && v.so.depot === 700 && v.so.j === '1' && v.so.bien === 'Appt Rennes', 'Sophie : contact repris de la feuille Locataires, bail de la feuille Locations ' + JSON.stringify(v.so));
  t(v.so && !v.so.q && v.so.dette === 0 && v.hu && v.hu.sortie === '2026-08-31' && v.hu.type === 'meuble' && v.hu.dette === 0 && JSON.stringify(v.hu.pai) === '["2026-08"]', 'aucune fausse dette ; Hugo (parti le 31/08) gardé pour son historique ' + JSON.stringify(v.hu));
  t(JSON.stringify(v.ap) === '["Appartement",45,"35000","Rennes"]' && v.dep.some(d => d[0] === 'Taxe foncière' && d[1] === 890) && v.dep.some(d => d[0] === "Travaux d'entretien / réparation"), 'biens et dépenses Rentila repris ' + JSON.stringify(v.ap) + JSON.stringify(v.dep));
  await p.evaluate(() => closeOverlay());

  // --- 3. CSV avec erreurs
  await depart(); await p.evaluate(() => importTableur()); await p.waitForTimeout(100);
  await fichier(F3, 'erreurs.csv'); await p.click('button:has-text("Choisir mon fichier")'); await p.waitForTimeout(500);
  v = await p.evaluate(() => ({ bilan: [...document.querySelectorAll('#overlay .bilan-ia b')].map(x => +x.innerText), ign: planImport(IMPORT).ign.map(x => x.raison + ' @ ' + x.src), txt: document.getElementById('overlay').innerText }));
  t(JSON.stringify(v.bilan) === '[3,2,0,0]' && v.ign.length === 2 && v.ign.some(x => /loyer manquant ou illisible @ erreurs, ligne 3/.test(x)) && v.ign.some(x => /logement pas indiqué @ erreurs, ligne 4/.test(x)), 'CSV avec erreurs : 2 lignes écartées, avec la raison et la ligne ' + JSON.stringify(v.ign));
  t(/Pourquoi 2 lignes ignorées/.test(v.txt) && /date d'entrée manquante/.test(v.txt), 'aperçu : "Pourquoi 2 lignes ignorées ?" et la date impossible signalée');
  await p.click('#overlay button:has-text("Tout importer")'); await p.waitForTimeout(400);
  v = await p.evaluate(() => ({ msg: document.querySelector('#overlay .gros-msg b').innerText, jean: (S.baux.find(x => x.nom === 'Jean Dupont') || {}), chloe: (S.baux.find(x => /Chlo/.test(x.nom)) || {}).dateEntree }));
  await p.screenshot({ path: out + '/5-rapport-erreurs.png', fullPage: true });
  t(v.msg === '3 logements, 2 locataires importés' && v.jean.loyerHC === '1050' && v.jean.dateEntree === '2026-12-01' && v.chloe === '2024-05-01', 'rapport ' + JSON.stringify(v.msg) + ' · loyer "1 050,00 €" lu, date impossible → 1er du mois ' + JSON.stringify([v.jean.loyerHC, v.jean.dateEntree, v.chloe]));
  t(await p.evaluate(() => { const j = S.baux.find(x => x.nom === 'Jean Dupont'); return j.moisAConfirmer === '2026-12' && j.suiviDepuis === '2027-01' && detteBail(j) === 0; }), 'bail en cours, décembre pas dans le fichier : "Déjà payé ?" posé, pas de dette');
  v = await p.evaluate(() => [...document.querySelectorAll('#overlay button')].map(x => x.innerText.trim()));
  t(v.some(x => /Répondre : déjà payé \?/.test(x)), 'rapport : bouton "Répondre : déjà payé ?" ' + JSON.stringify(v));
  await p.click('#overlay button:has-text("Répondre")'); await p.waitForTimeout(200);
  t(/a déjà payé/.test(await p.evaluate(() => document.getElementById('overlay').innerText)), 'la question "Déjà payé ?" s\'ouvre');
  await p.evaluate(() => closeOverlay());

  // --- fichier pas reconnu : pas d'impasse
  await p.evaluate(() => importTableur()); await p.waitForTimeout(100);
  await fichier(F4, 'fruits.csv'); await p.click('button:has-text("Choisir mon fichier")'); await p.waitForTimeout(400);
  v = await p.evaluate(() => ({ txt: document.getElementById('impRes').innerText, bt: [...document.querySelectorAll('#impRes button')].map(x => x.innerText.trim()) }));
  t(/Je ne reconnais pas les colonnes/.test(v.txt) && v.bt.some(x => /Le modèle Excel/.test(x)) && v.bt.some(x => /Un autre fichier/.test(x)), 'fichier pas reconnu : modèle ou autre fichier en un geste ' + JSON.stringify(v.bt));
  await p.screenshot({ path: out + '/6-pas-reconnu.png' });
  await p.evaluate(() => closeOverlay());

  console.log('erreurs JS', errs); t(!errs.length, 'aucune erreur JS');
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})();
