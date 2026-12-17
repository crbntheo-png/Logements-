// VMC, cheminée / poêle et chauffage trouvés tout seuls dans les papiers rangés du logement (texte du PDF, sans IA) :
// DPE avec VMC + poêle (recommandations et légendes du modèle ignorées), DPE "ventilation naturelle" + cheminée condamnée (rien coché,
// chauffage gaz), état des lieux "VMC : bon état" (ligne modèle "Cheminée : Neuf Bon état Usagé" ignorée), case réglée à la main
// jamais écrasée, annonce d'agence nommée "DPE" ignorée, immeuble laissé de côté ; un seul message avec Voir / Annuler ;
// Annuler remet tout ; rien n'est relu au 2e passage ; un nouveau document est lu ; la case touchée à la main l'emporte ;
// "(trouvé dans : …)" sur la fiche et dans le formulaire ; 390 px, aucune erreur JS. Mode local (FAKE de test2), pdf.js simulé.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route(/accounts\.google\.com\/gsi|cdnjs|jsdelivr|unpkg/, r => r.abort());
  await p.clock.install({ time: new Date(2026, 11, 17, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => {
    MCP = null;
    // ---- faux PDF : un texte par fichier (le contenu du blob = l'identifiant Drive) ----
    window.PDFS = {
      DPE_POELE_0000000000001: `Diagnostic de performance énergétique (logement) n° : 2350E1960061Z Production d'énergies renouvelables Diverses solutions existent : pompe à chaleur chauffe-eau thermodynamique chauffage au bois
        Usage Consommation d'énergie chauffage Electrique 9 448 (4 107 é.f.) entre 900 € et 1 230 € eau chaude Electrique 2 100
        Vue d'ensemble des équipements Chauffage Panneau rayonnant électrique NFC avec en appoint un poêle à bois (bûche) installé à partir de 2005 (système individuel)
        Ventilation VMC SF Hygro A de 2001 à 2012 Recommandations d'amélioration de la performance Ventilation Installer une VMC double flux
        Chauffage Remplacer le système de chauffage par un poêle à granulés Type de ventilation Observé / mesuré VMC SF Hygro A`,
      DPE_NATUREL_00000000002: `Diagnostic de performance énergétique (logement) chauffage Gaz naturel 12 400 (12 400 é.f.) entre 1 100 € et 1 500 €
        Chauffage Chaudière gaz standard installée entre 1991 et 2015 (système individuel) Ventilation Ventilation par ouverture des fenêtres
        Type de ventilation Observé / mesuré Ventilation naturelle par conduit Constatations diverses : cheminée à foyer ouvert condamnée, conduit de cheminée obturé.
        Recommandations Installer une VMC hygroréglable type B. Absence de VMC.`,
      EDL_VMC_000000000000003: `État des lieux d'entrée Cuisine Murs : bon état Sol : bon état VMC : bon état Évier : état d'usage
        Séjour Cheminée : Neuf Bon état Usagé Mauvais Fenêtres : bon état Salle d'eau Bouche de VMC : propre`,
      BAIL_MODELE_00000000004: `Contrat de location Le locataire fera ramoner les conduits de cheminée et assurera l'entretien des bouches de VMC (décret du 26 août 1987). Chauffage (électrique / gaz / collectif / autre) :`,
      DPE_MAIN_00000000000005: `Diagnostic de performance énergétique (logement) Ventilation VMC SF Auto réglable de 1982 à 2000 chauffage Electrique 5 000 (2 000 é.f.)
        Chauffage Convecteur électrique (système individuel)`,
      ANNONCE_DPE_00000000006: `DELAMARCHE IMMOBILIER Maison à vendre Mode Chauffage Electrique Cheminée Poêle à bois Chambre 2 8 Grenier Oui`,
      EDL_GRANULES_0000000007: `État des lieux d'entrée Séjour Poêle à granulés : bon état Murs : bon état`
    };
    window.LUS = {};
    blobDrive = async x => { LUS[x.id] = (LUS[x.id] || 0) + 1; return new Blob([x.id], { type: 'application/pdf' }); };
    libPdf = async () => ({ getDocument: ({ data }) => ({ promise: (async () => { const id = new TextDecoder().decode(data), tx = PDFS[id] || 'rien';
      return { numPages: 1, getPage: async () => ({ getTextContent: async () => ({ items: [{ str: tx, transform: [1, 0, 0, 1, 0, 800] }] }) }) }; })() }) });
    S = blank(); S.sci = { nom: 'SCI Test', email: 'proprio@test.fr' };
    const a = (id, nom, x) => ({ id, nom, adresse: id + ' rue des Lilas', cp: '35000', ville: 'Rennes', ...x });
    S.biens.push(a('b1', 'Maison poêle', {}), a('b2', 'Ventilation naturelle', {}), a('b3', 'Avec état des lieux', { chauffage: 'Individuel électrique' }),
      a('b4', 'Réglé à la main', { chauffage: 'Pompe à chaleur', vmc: false, equipMain: { vmc: '2026-11-01' } }), a('b5', 'Immeuble', { immeuble: true, type: 'Immeuble' }),
      a('b6', 'Annonce agence', { chauffage: 'Individuel électrique' }));
    const base = { typeBail: 'vide', suiviDepuis: CUR, loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [], assuranceFin: '2027-06-30', dateEntree: '2024-03-01' };
    S.baux.push({ ...base, id: 'l1', bienId: 'b1', nom: 'Paul Poêle' }, { ...base, id: 'l3', bienId: 'b3', nom: 'Eva Lieux' });
    const fi = (id, bienId, cat, nom) => ({ id: 'f-' + id, bienId, cat, nom, url: `https://drive.google.com/file/d/${id}/view`, date: '2026-11-10' });
    S.fichiers.push(fi('DPE_POELE_0000000000001', 'b1', 'Diagnostics (DPE…)', 'DPE complet'), fi('DPE_NATUREL_00000000002', 'b2', 'Diagnostics (DPE…)', 'DPE 2 rue des Lilas'),
      fi('EDL_VMC_000000000000003', 'b3', 'État des lieux', "État des lieux d'entrée (Eva)"), fi('BAIL_MODELE_00000000004', 'b3', 'Bail', 'Bail Eva Lieux'),
      fi('DPE_MAIN_00000000000005', 'b4', 'Diagnostics (DPE…)', 'DPE 4'), fi('DPE_MAIN_00000000000005', 'b5', 'Diagnostics (DPE…)', 'DPE immeuble'),
      fi('ANNONCE_DPE_00000000006', 'b6', 'Diagnostics (DPE…)', 'DPE classe D'), fi('AMIANTE_0000000000000008', 'b1', 'Diagnostics (DPE…)', 'Rapport amiante'));
    save(); render();
  });
  // 1. Premier passage
  const n1 = await p.evaluate(() => detecterEquipements());
  const e1 = await p.evaluate(() => ({ B: Object.fromEntries(S.biens.map(x => [x.id, { vmc: !!x.vmc, ch: !!x.cheminee, chauf: x.chauffage || '', auto: x.equipAuto || {}, lus: Object.keys(x.equipLus || {}).length }])),
    lus: { ...LUS }, toast: document.getElementById('toast').textContent.replace(/\s+/g, ' '), att: donneesPortail(bail('l1')).attendus.map(x => x.papier), vmcDep: bien('b1').vmcDepuis }));
  const B = e1.B;
  t(B.b1.vmc && B.b1.ch && B.b1.chauf === 'Individuel électrique', 'DPE avec VMC + poêle : VMC, poêle, chauffage électrique ' + JSON.stringify(B.b1));
  t(B.b1.auto.vmc === 'DPE complet' && B.b1.auto.cheminee === 'DPE complet' && B.b1.auto.chauffage === 'DPE complet' && e1.vmcDep === '2026-12-17', 'trace "trouvé dans" et date de la case VMC');
  t(!B.b2.vmc && !B.b2.ch && B.b2.chauf === 'Individuel gaz', 'DPE ventilation naturelle, cheminée condamnée, "installer une VMC" : rien coché, chauffage gaz ' + JSON.stringify(B.b2));
  t(B.b3.vmc && !B.b3.ch && B.b3.chauf === 'Individuel électrique' && /tat des lieux/.test(B.b3.auto.vmc || ''), 'état des lieux "VMC : bon état" compte, ligne modèle "Cheminée : Neuf Bon état Usagé" non ' + JSON.stringify(B.b3));
  t(!B.b4.vmc && B.b4.chauf === 'Pompe à chaleur' && !Object.keys(B.b4.auto).length, 'case réglée à la main et chauffage déjà rempli : pas écrasés ' + JSON.stringify(B.b4));
  t(!B.b5.vmc && !B.b5.lus && e1.lus['DPE_MAIN_00000000000005'] === 1, 'immeuble laissé de côté (le même papier lu une fois pour le logement)');
  t(!B.b6.vmc && !B.b6.ch, 'annonce d\'agence rangée sous "DPE classe D" ("Cheminée Poêle à bois") : ignorée');
  t(!e1.lus['AMIANTE_0000000000000008'], 'rapport amiante pas téléchargé');
  t(/^\s*Trouvé dans tes papiers : /.test(e1.toast) && /Maison poêle \(VMC, poêle à bois, chauffage électrique\)/.test(e1.toast) && /Voir/.test(e1.toast) && /Annuler/.test(e1.toast), 'un seul message (🔎 devenu une icône) : ' + e1.toast);
  t(e1.att.includes('ramonage'), 'le ramonage est demandé au locataire du logement au poêle ' + JSON.stringify(e1.att));
  // 2. Voir : la fiche du logement
  await p.evaluate(() => { go('bien-b1'); render(); }); await p.waitForTimeout(300);
  const fiche = await p.evaluate(() => document.querySelector('.bien dl').innerText.replace(/\s+/g, ' '));
  t(/Chauffage Individuel électrique \(trouvé dans : DPE complet\)/.test(fiche) && /Équipements Cheminée ou poêle \(trouvé dans : DPE complet\) VMC \(trouvé dans : DPE complet\)/.test(fiche), 'fiche : ' + fiche.slice(0, 200));
  await p.screenshot({ path: __dirname + '/shots130-fiche.png' });
  const large = await p.evaluate(() => document.documentElement.scrollWidth); t(large <= 390, 'pas de défilement de côté à 390 px (' + large + ')');
  // 3. Annuler (bouton du message)
  await p.evaluate(() => { const bt = [...document.querySelectorAll('#toast button')].find(x => x.textContent === 'Annuler'); bt.click(); });
  const e2 = await p.evaluate(() => S.biens.filter(x => ['b1', 'b2', 'b3'].includes(x.id)).map(x => [x.id, !!x.vmc, !!x.cheminee, x.chauffage || '', JSON.stringify(x.equipAuto), Object.keys(x.equipMain || {}).sort().join('+')]));
  t(JSON.stringify(e2) === JSON.stringify([['b1', false, false, '', '{}', 'chauffage+cheminee+vmc'], ['b2', false, false, '', '{}', 'chauffage'], ['b3', false, false, 'Individuel électrique', '{}', 'vmc']]), 'Annuler remet tout comme avant (et ne recoche plus) ' + JSON.stringify(e2));
  // 4. Deuxième passage : rien n'est relu
  const r2 = await p.evaluate(async () => { const avant = JSON.stringify(LUS); const n = await detecterEquipements(); return { n, meme: JSON.stringify(LUS) === avant, aLire: S.biens.map(x => docsEquipALire(x).length).join(',') }; });
  t(r2.n === 0 && r2.meme && r2.aLire === '0,0,0,0,0,0', '2e passage : aucun téléchargement ' + JSON.stringify(r2));
  // 5. Nouveau document : lu, message pour un seul logement
  const r3 = await p.evaluate(async () => { S.fichiers.push({ id: 'f-g', bienId: 'b6', cat: 'État des lieux', nom: "État des lieux d'entrée (Annonce)", url: 'https://drive.google.com/file/d/EDL_GRANULES_0000000007/view', date: '2026-12-17' });
    const n = await detecterEquipements(); return { n, ch: bien('b6').cheminee, src: (bien('b6').equipAuto || {}).cheminee, lus: LUS['EDL_GRANULES_0000000007'], dpe: LUS['ANNONCE_DPE_00000000006'], toast: document.getElementById('toast').textContent.replace(/\s+/g, ' ') }; });
  t(r3.n === 1 && r3.ch && r3.lus === 1 && r3.dpe === 1, 'nouveau document lu une fois (l\'ancien pas relu) ' + JSON.stringify(r3));
  t(/^\s*Trouvé dans l'état des lieux de Annonce agence : poêle à granulés/.test(r3.toast), 'message : ' + r3.toast);
  // 6. Formulaire : "(trouvé dans …)", puis la case décochée à la main l'emporte
  await p.evaluate(() => { go('bien-b6'); render(); }); await p.waitForTimeout(300); await p.evaluate(() => editBien('b6')); await p.waitForTimeout(300);
  const form = await p.evaluate(() => { const c = document.querySelector('#mform input[name=cheminee]'); return { coche: c.checked, txt: c.closest('label').innerText.replace(/\s+/g, ' ') }; });
  t(form.coche && /\(trouvé dans : État des lieux d'entrée \(Annonce\)\)/.test(form.txt), 'formulaire : ' + form.txt);
  await p.screenshot({ path: __dirname + '/shots130-form.png' });
  await p.evaluate(() => { document.querySelector('#mform input[name=cheminee]').checked = false; document.querySelector('#mform button.primary').click(); }); await p.waitForTimeout(300);
  const r4 = await p.evaluate(async () => { const x = bien('b6'); const av = JSON.stringify(LUS); x.equipLus = {}; const n = await detecterEquipements(); return { ch: !!bien('b6').cheminee, main: (bien('b6').equipMain || {}).cheminee, auto: JSON.stringify(bien('b6').equipAuto || {}), n }; });
  t(!r4.ch && r4.main === '2026-12-17' && r4.auto === '{}' && r4.n === 0, 'case décochée à la main : plus jamais cochée toute seule, même en relisant ' + JSON.stringify(r4));
  // 7. Relecture : faux positifs signalés, fichier effacé, Drive débranché, case décochée par l'appli
  const r7 = await p.evaluate(async () => {
    Object.assign(PDFS, {
      DPE_FEN_000000000000009: 'Diagnostic de performance énergétique ADEME Ventilation par ouverture des fenêtres. Recommandations. Ventilation VMC simple flux hygroréglable type B 1500€ chauffage Electrique 4 000 (1 700 é.f.)',
      DPE_COLL_00000000000010: 'Diagnostic de performance énergétique ADEME chauffage Gaz naturel 12 000 (12 000 é.f.) Chaudière collective gaz',
      DPE_TRAV_00000000000011: 'Diagnostic de performance énergétique ADEME chauffage Electrique 3 000 (1 300 é.f.) Travaux à envisager. Chauffage : poêle à granulés en remplacement des convecteurs',
      EDL_OK_0000000000000013: 'État des lieux d\'entrée Salle d\'eau Bouche de VMC : propre',
      EDL_HS_0000000000000014: 'État des lieux de sortie Cuisine VMC : ne fonctionne pas' });
    const prev = blobDrive; blobDrive = async x => { if (x.id === 'EFFACE_0000000000000012') throw new Error('Google Drive refuse ce fichier (404)'); return prev(x); };
    DRIVEG = { etat: 'oui' };
    const a = (id, nom) => ({ id, nom, adresse: id + ' rue des Ifs', cp: '35000', ville: 'Rennes' });
    S.biens.push(a('b7', 'Fenêtres'), a('b8', 'Chaudière collective'), a('b9', 'Travaux poêle'), a('b10', 'Fichier effacé'));
    S.baux.push({ typeBail: 'vide', suiviDepuis: CUR, loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [], assuranceFin: '2027-06-30', dateEntree: '2024-03-01', id: 'l8', bienId: 'b8', nom: 'Léo Collectif' });
    const fi = (id, bienId, cat, nom) => ({ id: 'f-' + id, bienId, cat, nom, url: `https://drive.google.com/file/d/${id}/view`, date: '2026-11-10' });
    S.fichiers.push(fi('DPE_FEN_000000000000009', 'b7', 'Diagnostics (DPE…)', 'DPE 7'), fi('DPE_COLL_00000000000010', 'b8', 'Diagnostics (DPE…)', 'DPE 8'),
      fi('DPE_TRAV_00000000000011', 'b9', 'Diagnostics (DPE…)', 'DPE 9'), fi('EFFACE_0000000000000012', 'b10', 'Diagnostics (DPE…)', 'DPE 10'), fi('EDL_OK_0000000000000013', 'b10', 'État des lieux', 'État des lieux 10'));
    save(); await detecterEquipements();
    const B = id => bien(id), out = { b7: !!B('b7').vmc, b8: B('b8').chauffage, att8: donneesPortail(bail('l8')).attendus.map(x => x.papier), b9: !!B('b9').cheminee, b10: !!B('b10').vmc, x10: (B('b10').equipLus || {}).EFFACE_0000000000000012 };
    // Drive débranché : rien noté comme lu
    S.fichiers.push(fi('EDL_HS_0000000000000014', 'b10', 'État des lieux', 'État des lieux de sortie 10')); DRIVEG = { etat: 'non' }; blobDrive = async () => { throw new Error('pas de jeton'); };
    await detecterEquipements(); out.debr = 'EDL_HS_0000000000000014' in (B('b10').equipLus || {}); out.debrVmc = !!B('b10').vmc;
    // rebranché : l'état des lieux de sortie dit "ne fonctionne pas" → l'appli décoche sa case, avec le message
    DRIVEG = { etat: 'oui' }; blobDrive = prev; await detecterEquipements();
    out.dec = !!B('b10').vmc; out.toast = document.getElementById('toast').textContent.replace(/\s+/g, ' ');
    [...document.querySelectorAll('#toast button')].find(x => x.textContent === 'Annuler').click(); out.annule = !!B('b10').vmc;
    return out; });
  t(!r7.b7, 'DPE "ventilation par ouverture des fenêtres" + ligne de travaux "Ventilation VMC simple flux" : pas de VMC');
  t(r7.b8 === 'Collectif' && !r7.att8.includes('chauffage'), 'chaudière collective gaz : "Collectif", pas d\'entretien demandé ' + JSON.stringify(r7.att8));
  t(!r7.b9, '"Travaux à envisager… poêle à granulés en remplacement" : pas de poêle');
  t(r7.b10 && r7.x10 === 'x', 'fichier effacé noté "x", l\'état des lieux du même logement lu quand même');
  t(!r7.debr && r7.debrVmc, 'Drive débranché : passage arrêté, rien noté comme lu');
  t(!r7.dec && /VMC hors service : case décochée/.test(r7.toast) && /Annuler/.test(r7.toast) && r7.annule, 'VMC décochée par l\'appli : message avec Annuler (et Annuler la recoche) : ' + r7.toast);
  // 8. 2e relecture : chaudière individuelle en immeuble collectif ; erreur passagère (jeton expiré) : rien noté, réessayé
  const r8 = await p.evaluate(async () => {
    Object.assign(PDFS, {
      DPE_GAZI_00000000000015: 'Diagnostic de performance énergétique ADEME Chauffage Chaudière individuelle gaz condensation (système individuel) chauffage Gaz naturel 9 000 Immeuble collectif',
      DPE_ELEC_00000000000016: 'Diagnostic de performance énergétique ADEME Chauffage : convecteurs électriques (système individuel) Bâtiment collectif chauffage Électrique 3 200' });
    const a = (id, nom) => ({ id, nom, adresse: id + ' rue des Pins', cp: '35000', ville: 'Rennes' });
    S.biens.push(a('b11', 'Gaz individuel'), a('b12', 'Élec en collectif'), a('b13', 'Jeton expiré'));
    const fi = (id, bienId, nom) => ({ id: 'f-' + id, bienId, cat: 'Diagnostics (DPE…)', nom, url: `https://drive.google.com/file/d/${id}/view`, date: '2026-11-10' });
    S.fichiers.push(fi('DPE_GAZI_00000000000015', 'b11', 'DPE 11'), fi('DPE_ELEC_00000000000016', 'b12', 'DPE 12'), fi('JETON_000000000000000017', 'b13', 'DPE 13'));
    const prev = blobDrive; blobDrive = async x => { if (x.id === 'JETON_000000000000000017') throw new Error('Google Drive refuse ce fichier (401)'); return prev(x); };
    save(); await detecterEquipements(); blobDrive = prev;
    return { g: bien('b11').chauffage, e: bien('b12').chauffage, j: 'JETON_000000000000000017' in (bien('b13').equipLus || {}), reste: docsEquipALire(bien('b13')).length }; });
  t(r8.g === 'Individuel gaz' && r8.e === 'Individuel électrique', '"(système individuel)" en immeuble / bâtiment collectif : chauffage individuel ' + JSON.stringify(r8));
  t(!r8.j && r8.reste === 1, 'erreur passagère (401) : papier pas noté, relu au passage suivant');
  t(!errs.length, 'aucune erreur JS ' + JSON.stringify(errs));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})();
