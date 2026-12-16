// Papiers attendus du locataire (attestation d'assurance habitation, entretien du chauffage) : ce que le propriétaire attend
// dans "À faire" s'affiche EN HAUT de l'espace du locataire, avec un gros bouton "Envoyer mon attestation" ; l'envoi range
// le papier sur le bon bail ; la tâche du propriétaire passe en "reçue, à vérifier" ; un autre locataire ne voit rien et
// ses tâches ne bougent pas ; ancienne "photo" de l'espace encore comprise ; téléphone 390 px ; aucune erreur.
// Mode local (FAKE de test2) ; le serveur est simulé (l'envoi réel est couvert par test77, vraie base).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = __dirname + '/shots128'; fs.mkdirSync(out, { recursive: true });
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.clock.install({ time: new Date(2026, 9, 15, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { S = blank(); S.sci = { nom: 'SCI Test', email: 'proprio@test.fr' };
    S.biens.push({ id: 'b1', nom: 'Studio gaz', adresse: '1 rue des Lilas', cp: '35000', ville: 'Rennes', chauffage: 'Chaudière gaz individuelle' },
      { id: 'b2', nom: 'T2 électrique', adresse: '2 rue des Roses', cp: '35000', ville: 'Rennes', chauffage: 'Individuel électrique' },
      { id: 'b3', nom: 'Chambre', adresse: '3 rue des Iris', cp: '35000', ville: 'Rennes' });
    const base = { typeBail: 'vide', suiviDepuis: CUR, loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [] };
    S.baux.push({ ...base, id: 'l1', bienId: 'b1', nom: 'Steve Martin', dateEntree: '2025-03-01', assuranceFin: '' },
      { ...base, id: 'l2', bienId: 'b2', nom: 'Anne Durand', dateEntree: '2025-03-01', assuranceFin: '2027-06-30' },
      { ...base, id: 'l3', bienId: 'b3', nom: 'Emma Mobile', typeBail: 'mobilite', dateEntree: '2026-09-01', dateSortie: '2027-05-31', assuranceFin: '' });
    save(); render(); });
  const etat = () => p.evaluate(() => ({ att: Object.fromEntries(S.baux.map(b => [b.id, donneesPortail(b).attendus.map(x => x.papier)])),
    taches: taches().filter(x => !/^leg-pno/.test(x.key) && /attestation|assurance|chauffage|a envoyé/i.test(x.t)).map(x => ({ key: x.key, bail: x.bailId || '', t: x.t.replace(/<[^>]+>/g, ''), a: (x.acts || []).map(y => y[0]) })),
    autres: taches().filter(x => x.bailId === 'l2').map(x => x.key + '|' + x.t).sort().join('\n') }));
  // 1. Côté propriétaire : ce qu'il attend
  const e0 = await etat();
  t(e0.taches.some(x => x.key === 'ass-l1-x') && e0.taches.some(x => x.key === 'leg-chaud-b1-2026' && x.bail === 'l1'), 'À faire : attestation d\'assurance de Steve + entretien du chauffage du studio gaz ' + JSON.stringify(e0.taches.map(x => x.key)));
  t(JSON.stringify(e0.att) === JSON.stringify({ l1: ['assurance', 'chauffage'], l2: [], l3: [] }), 'mêmes papiers publiés pour son espace (Anne assurée, Emma en bail mobilité : rien) ' + JSON.stringify(e0.att));
  // 2. Côté locataire (Steve) : serveur simulé
  const DON = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l1')))));
  const DON2 = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l2')))));
  const OWNER = await p.evaluate(() => JSON.stringify(S));
  const tenant = async (don) => p.evaluate(don => { window.__dep = window.__dep || []; window.__mode = MODE;
    window.appelLocataire = async c => { if (c.action === 'deposer') { if (!/^data:(application\/pdf|image\/jpeg);base64,/.test(c.data)) throw new Error('mauvais fichier ' + String(c.data).slice(0, 30));
        window.__dep.push({ id: window.__dep.length + 1, bail_id: 'l1', type: c.type === 'assurance' ? 'assurance' : 'autre', nom: c.nom, chemin: 'esp/locataires/' + (window.__dep.length + 1) + '.pdf', mime: c.data.slice(5, c.data.indexOf(';')), statut: 'nouveau', cree_le: new Date().toISOString() }); return { ok: true }; }
      return { ok: true, donnees: don, docs: [], demandes: [], a_signer: [], depots: don.locataire === 'Steve Martin' ? window.__dep.map(d => ({ id: d.id, type: d.type, nom: d.nom, statut: d.statut, cree_le: d.cree_le })) : [] }; };
    MODE = 'locataire'; LOC = { etat: 'ok', donnees: don, docs: [], demandes: [], a_signer: [], depots: [] }; render(); }, don);
  await tenant(DON); await p.waitForTimeout(300);
  let v = await p.evaluate(() => { const pg = document.querySelector('.loc-page'), c = pg && pg.children;
    return { premier: c && c[0].id, second: c && c[1].id, txt: pg.innerText, boutons: [...pg.querySelectorAll('.loc-attendu label.loc-envoi')].map(l => l.innerText.trim() + '@' + Math.round(l.getBoundingClientRect().height)), haut: Math.round(document.querySelector('#loc_att_assurance').getBoundingClientRect().top), sw: document.documentElement.scrollWidth }; });
  await p.screenshot({ path: out + '/locataire-demande.png', fullPage: true });
  t(v.premier === 'att_assurance' && v.second === 'att_chauffage', 'locataire : les deux demandes sont tout en haut de son espace ' + v.premier + ',' + v.second);
  t(v.boutons.length === 2 && v.boutons.every(x => /^📷 Envoyer mon attestation@(\d+)$/.test(x) && +x.split('@')[1] >= 48), 'gros bouton "📷 Envoyer mon attestation" (≥ 48 px) ' + v.boutons.join(' | '));
  t(v.haut < 844, 'le bouton se voit sans faire défiler (' + v.haut + ' px)');
  t(!/Mon assurance habitation/.test(v.txt), 'pas de deuxième encadré assurance en double plus bas');
  t(v.sw <= 390, '390 px : rien ne dépasse (' + v.sw + ')');
  // envoi de l'assurance (PDF) puis du chauffage (photo)
  await p.setInputFiles('#loc_att_assurance input', { name: 'attestation.pdf', mimeType: 'application/pdf', buffer: PDF }); await p.waitForTimeout(800);
  v = await p.evaluate(() => ({ txt: document.querySelector('#att_assurance').innerText, btn: !!document.querySelector('#loc_att_assurance'), n: (window.__dep || []).length }));
  t(/Envoyée .*Merci/.test(v.txt) && !v.btn, 'après l\'envoi : "✅ Envoyée… Merci !", plus de bouton ' + JSON.stringify(v));
  await p.setInputFiles('#loc_att_chauffage input', { name: 'chaudiere.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(1200);
  const dep = await p.evaluate(() => window.__dep.map(d => ({ type: d.type, nom: d.nom, mime: d.mime })));
  t(dep.length === 2 && dep[0].type === 'assurance' && dep[1].type === 'autre' && /^Attestation d'entretien du chauffage \(chaudiere\.png\)$/.test(dep[1].nom) && dep[1].mime === 'image/jpeg', 'envoyé au serveur : assurance (PDF) + chauffage (photo réduite) ' + JSON.stringify(dep));
  await p.screenshot({ path: out + '/locataire-envoye.png', fullPage: true });
  // Anne (rien d'attendu) : pas de demande, son encadré assurance habituel
  await tenant(DON2); await p.waitForTimeout(200);
  v = await p.evaluate(() => ({ att: document.querySelectorAll('.loc-attendu').length, ass: /Mon assurance habitation/.test(document.querySelector('.loc-page').innerText) && /Valable jusqu'au/.test(document.querySelector('.loc-page').innerText), btn: !!document.querySelector('#loc_ass') }));
  t(v.att === 0 && v.ass && v.btn, 'Anne (assurée) : aucune demande en haut, "✅ Valable jusqu\'au…" et un bouton pour une nouvelle attestation ' + JSON.stringify(v));
  // ancienne photo publiée avant cette version (sans "attendus") : la demande d'assurance s'affiche quand même
  const vieux = { ...DON }; delete vieux.attendus; await p.evaluate(() => { window.__dep = []; }); await tenant(vieux); await p.waitForTimeout(200);
  t(await p.evaluate(() => document.querySelector('.loc-page').children[0].id === 'att_assurance'), 'ancienne photo de l\'espace : la demande d\'assurance est quand même en haut');
  // 3. Côté propriétaire : les papiers arrivent sur le bon bail
  const depots = dep.map((d, i) => ({ id: 100 + i, bail_id: 'l1', type: d.type, nom: d.nom, chemin: 'esp/locataires/' + i + '.x', mime: d.mime, statut: 'nouveau', cree_le: '2026-10-15T08:00:00.000Z' }));
  await p.evaluate(([o, depots]) => { MODE = window.__mode; S = JSON.parse(o); depots.forEach(rangerDepot); rangerDepot(depots[0]); save(); render(); }, [OWNER, depots]);
  const f = await p.evaluate(() => S.fichiers.filter(x => x.parLocataire).map(x => ({ bail: x.bailId, bien: x.bienId, cat: x.cat, date: x.date, nom: x.nom, pp: papierFichier(x) })));
  t(f.length === 2 && f.every(x => x.bail === 'l1' && x.bien === 'b1' && x.cat === 'Locataire (pièces, garant…)' && x.date === '2026-10-15') && f[0].pp === 'assurance' && f[1].pp === 'chauffage' && /^Attestation d'entretien du chauffage envoyée par Steve Martin/.test(f[1].nom), 'rangés sur le bail de Steve, catégorie "Locataire", à la date d\'envoi, sans doublon ' + JSON.stringify(f));
  const e1 = await etat();
  t(!e1.taches.some(x => x.key === 'ass-l1-x' || x.key === 'leg-chaud-b1-2026'), 'À faire : les deux demandes disparaissent ' + JSON.stringify(e1.taches.map(x => x.key)));
  const rec = e1.taches.filter(x => /^depv-/.test(x.key));
  t(rec.length === 2 && /Steve Martin a envoyé son attestation d'assurance/.test(rec[0].t + rec[1].t) && /Steve Martin a envoyé l'attestation d'entretien du chauffage/.test(rec[0].t + rec[1].t) && rec.every(x => x.a.includes('Voir') && x.a.includes("C'est bon")), 'À faire : "reçue, à vérifier" (Voir / C\'est bon) ' + JSON.stringify(rec));
  t(JSON.stringify(e1.att) === JSON.stringify({ l1: [], l2: [], l3: [] }), 'son espace ne lui redemande plus rien ' + JSON.stringify(e1.att));
  t(e1.autres === e0.autres, 'Anne : ses tâches n\'ont pas bougé');
  // 4. "C'est bon"
  const fch = await p.evaluate(() => S.fichiers.find(x => papierFichier(x) === 'chauffage').id);
  await p.evaluate(id => traiterDepot(id, 'ok'), fch); await p.waitForTimeout(200);
  const e2 = await etat();
  t(!e2.taches.some(x => /chauffage/i.test(x.t)) && await p.evaluate(() => !!S.faits['leg-chaud-b1-2026']), 'chauffage "C\'est bon" : noté pour cette année, plus rien dans À faire');
  const fas = await p.evaluate(() => S.fichiers.find(x => papierFichier(x) === 'assurance').id);
  await p.evaluate(id => traiterDepot(id, 'ok'), fas); await p.waitForTimeout(300);
  await p.fill('#overlay [name=fin]', '2027-10-31'); await p.click('#overlay button.primary'); await p.waitForTimeout(600);
  const e3 = await etat();
  t(await p.evaluate(() => bail('l1').assuranceFin) === '2027-10-31' && !e3.taches.length, 'assurance "C\'est bon" : assuré jusqu\'au 31/10/2027, plus rien dans À faire ' + JSON.stringify(e3.taches));
  await p.screenshot({ path: out + '/proprio-afaire.png' });
  t(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
