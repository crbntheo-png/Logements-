// Espace locataire v2 : ce qu'il doit (ou "Vous êtes à jour ✓"), tout pour payer (montant, date, référence du virement ;
// IBAN montré comme avant, sauf si le propriétaire coche "Masquer"), ses paiements, toutes ses quittances d'un geste (.zip),
// sa prochaine révision et la fin de son bail ; nouvel e-mail / téléphone envoyé au propriétaire, qui valide (ou refuse)
// en un geste dans "À faire" : rien n'est remplacé sans lui. Un locataire ne voit rien d'un autre. 390 px, aucune erreur.
// Mode local (FAKE de test2) ; le serveur est simulé ; la fonction serveur est vérifiée sur son code (même bail que le jeton).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = __dirname + '/shots155'; fs.mkdirSync(out, { recursive: true });
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const JSZIP = fs.existsSync(__dirname + '/vendor/jszip/jszip.min.js') ? __dirname + '/vendor/jszip/jszip.min.js' : '/opt/node-tools/node_modules/jszip/dist/jszip.min.js';
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route('**/jspdf.umd.min.js', r => r.fulfill({ path: __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js', contentType: 'application/javascript' }));
  await p.route('**/jszip/3.10.1/jszip.min.js', r => r.fulfill({ path: JSZIP, contentType: 'application/javascript' }));
  await p.clock.install({ time: new Date(2026, 11, 12, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { S = blank(); Object.assign(S.sci, { nom: 'SCI Test', email: 'proprio@test.fr', iban: 'FR76 3000 4000 0500 0012 3456 789' });
    S.biens.push({ id: 'b1', nom: 'Studio', adresse: '1 rue des Lilas', cp: '35000', ville: 'Rennes', chauffage: 'Individuel électrique' },
      { id: 'b2', nom: 'T2', adresse: '2 rue des Roses', cp: '35000', ville: 'Rennes', chauffage: 'Individuel électrique' });
    const base = { typeBail: 'vide', loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [], assuranceFin: '2027-09-30' };
    S.baux.push({ ...base, id: 'l1', bienId: 'b1', nom: 'Steve Martin', email: 'steve@ancien.fr', telephone: '0600000001', dateEntree: '2025-03-01', suiviDepuis: '2026-09' },
      { ...base, id: 'l2', bienId: 'b2', nom: 'Anne Durand', email: 'anne@secret.fr', telephone: '0699999999', typeBail: 'meuble', loyerHC: '610', dateEntree: '2025-06-15', suiviDepuis: '2026-07' });
    // Steve : septembre et octobre payés, novembre pas payé, décembre pas payé (en retard depuis le 5)
    S.paiements.push({ id: 'p1', bailId: 'l1', mois: '2026-09', montant: 520, date: '2026-09-04', mode: 'virement' }, { id: 'p2', bailId: 'l1', mois: '2026-10', montant: 520, date: '2026-10-06', mode: 'virement' });
    // Anne : tout payé de juillet à décembre
    ['07', '08', '09', '10', '11', '12'].forEach((m, i) => S.paiements.push({ id: 'a' + i, bailId: 'l2', mois: '2026-' + m, montant: 630, date: '2026-' + m + '-03', mode: i === 2 ? 'cheque' : 'virement' }));
    save(); render(); });
  const ownerTasks = () => p.evaluate(() => taches().map(x => x.key + '|' + x.t.replace(/<[^>]+>/g, '') + '|' + (x.acts || []).map(a => a[0]).join(',')).sort());
  const tachesAvant = await ownerTasks();
  // 1. Ce qui est publié pour chaque espace
  const D1 = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l1')))));
  const D2 = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l2')))));
  t(D1.dette === 1040 && D1.impayes.map(x => x.m).join() === '2026-11,2026-12', 'Steve : doit 1 040 € (novembre et décembre) ' + JSON.stringify([D1.dette, D1.impayes]));
  t(D1.prochain && D1.prochain.m === '2027-01' && D1.prochain.ref === 'LOYER 01-2027 STEVE MARTIN' && D1.refRetard === 'LOYER RETARD STEVE MARTIN', 'référence du virement courte, sans accent, avec son nom ' + JSON.stringify([D1.prochain, D1.refRetard]));
  t(D1.iban === 'FR76 3000 4000 0500 0012 3456 789' && D1.titulaire === 'SCI Test' && D2.iban === D1.iban, 'IBAN publié comme avant tant que "Masquer" n\'est pas coché');
  t(D1.revision && D1.revision.date === '2027-03-01' && D1.fin && D1.fin.type === 'renouv' && D1.fin.date === '2031-03-01', 'Steve (bail vide de 6 ans, SCI) : révision le 1er mars 2027, renouvellement le 1er mars 2031 ' + JSON.stringify([D1.revision, D1.fin]));
  t(D2.revision && D2.revision.date === '2027-06-15' && D2.fin && D2.fin.date === '2027-06-15', 'Anne (meublé) : révision et renouvellement le 15 juin 2027 ' + JSON.stringify([D2.revision, D2.fin]));
  t(D1.paiements.length === 2 && D1.paiements[0].date === '2026-10-06' && D2.paiements.length === 6 && D2.paiements.some(x => x.mode === 'Chèque'), 'historique des paiements (du plus récent au plus ancien, moyen de paiement)');
  t(D1.moi.email === 'steve@ancien.fr' && D1.moi.tel === '0600000001' && D1.coordAttente === null, 'ses coordonnées actuelles publiées pour lui');
  t(!/Anne|anne@secret|0699999999|Roses/.test(JSON.stringify(D1)) && !/Steve|steve@ancien|Lilas/.test(JSON.stringify(D2)), 'aucune info de l\'autre locataire dans son espace');
  const nbQ2 = D2.mois.filter(e => e.quittance).length;
  t(nbQ2 === 6, 'Anne : 6 quittances prêtes (' + nbQ2 + ')');
  // 2. Côté locataire (serveur simulé)
  const tenant = async (don, depots) => p.evaluate(([don, depots]) => { window.__mode = window.__mode || MODE; window.__appels = window.__appels || [];
    window.appelLocataire = async c => { window.__appels.push(c); if (c.action === 'coordonnees') { window.__dep.push({ id: 900 + window.__dep.length, type: 'autre', nom: 'Nouvelles coordonnées ' + JSON.stringify({ email: c.email, tel: c.tel }), statut: 'nouveau', cree_le: new Date().toISOString() }); return { ok: true }; }
      return { ok: true, donnees: don, docs: [], demandes: [], a_signer: [], depots: window.__dep }; };
    window.__dep = depots || []; MODE = 'locataire'; LOC = { etat: 'ok', donnees: don, docs: [], demandes: [], a_signer: [], depots: window.__dep }; render(); }, [don, depots]);
  await p.evaluate(() => { S.sci.ibanMasque = true; });
  const D1m = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l1')))));
  t(D1m.iban === '' && D1m.titulaire === '' && !JSON.stringify(D1m).includes('FR76'), '"Masquer mon IBAN" coché : plus publié');
  await tenant(D1m); await p.waitForTimeout(300);
  let v = await p.evaluate(() => { const pg = document.querySelector('.loc-page'), situ = document.querySelector('#loc_situ');
    const n = x => x.replace(/[\u00a0\u202f]/g, ' ');
    return { premier: pg.children[0].id, situ: n(situ.innerText), txt: n(pg.innerText), sw: document.documentElement.scrollWidth, copier: [...situ.querySelectorAll('button')].map(x => x.innerText) }; });
  await p.screenshot({ path: out + '/steve.png', fullPage: true });
  t(v.premier === 'loc_situ' && /Reste à payer : 1 040,00 €/.test(v.situ) && /novembre 2026/i.test(v.situ) && /décembre 2026/i.test(v.situ), 'Steve : ce qu\'il doit en premier, mois par mois');
  t(/Pour payer/.test(v.situ) && /LOYER RETARD STEVE MARTIN/.test(v.situ) && !/LOYER 01-2027/.test(v.situ) && /À payer maintenant[\s\S]*1 040,00 €/.test(v.situ) && /Prochain loyer/.test(v.situ) && /5 janvier 2027/.test(v.situ) && !/IBAN/.test(v.situ), 'pour payer : montant, date, référence du retard (IBAN masqué) ' + JSON.stringify(v.copier));
  t(/Prochaine révision du loyer\s*possible à partir du 1 mars 2027/i.test(v.txt.replace(/\n/g, ' ')) || /Prochaine révision du loyer[\s\S]*1(er)? mars 2027/.test(v.txt), 'sa prochaine révision');
  t(/Renouvellement du bail[\s\S]*1(er)? mars 2031[\s\S]*sauf congé/.test(v.txt), 'la fin de son bail (renouvellement tout seul, sauf congé)');
  t(/Mes paiements/.test(v.txt) && /520,00 €[\s\S]*reçu le 6 octobre 2026/.test(v.txt), 'ses paiements');
  t(v.sw <= 390, '390 px : rien ne dépasse (' + v.sw + ')');
  // IBAN : seulement quand le propriétaire coche la case
  await p.evaluate(() => { MODE = window.__mode; delete S.sci.ibanMasque; });
  await tenant(D1); await p.waitForTimeout(200);
  v = await p.evaluate(() => document.querySelector('#loc_situ').innerText);
  t(/IBAN pour le virement[\s\S]*FR76 3000[\s\S]*au nom de SCI Test/.test(v), 'son espace montre l\'IBAN avec un bouton Copier');
  await p.evaluate(() => { MODE = window.__mode; });
  // Réglages : la case existe, éteinte par défaut
  await p.evaluate(() => { location.hash = 'reglages'; view.rgl = { sci: true }; render(); });
  v = await p.evaluate(() => { const c = document.querySelector('#fSci input[name=ibanMasque]'); return c ? { coche: c.checked, lab: c.closest('label').innerText.trim() } : null; });
  t(v && !v.coche && /Masquer mon IBAN dans l'espace locataire/.test(v.lab), 'Réglages : case "Masquer mon IBAN dans l\'espace locataire", pas cochée par défaut');
  await p.evaluate(() => { document.querySelector('#fSci input[name=ibanMasque]').checked = true; saveSci(document.getElementById('fSci')); });
  t(await p.evaluate(() => S.sci.ibanMasque === true && donneesPortail(bail('l1')).iban === '' && S.sci.iban === 'FR76 3000 4000 0500 0012 3456 789'), 'cochée puis Enregistrer : masqué, IBAN gardé dans Réglages');
  await p.evaluate(() => { S.sci.ibanMasque = false; save(); location.hash = ''; });
  // 3. Anne : à jour, toutes ses quittances d'un geste
  await tenant(D2); await p.waitForTimeout(300);
  v = await p.evaluate(() => ({ situ: document.querySelector('#loc_situ').innerText, coche: !!document.querySelector('#loc_situ .gros-msg.ok > b svg.ic'), zip: document.querySelector('#loc_zip') && document.querySelector('#loc_zip').innerText, h: document.querySelector('#loc_zip') && Math.round(document.querySelector('#loc_zip').getBoundingClientRect().height), quitt: document.querySelectorAll('#loc_quitt button').length }));
  await p.screenshot({ path: out + '/anne.png', fullPage: true });
  t(/Vous êtes à jour/.test(v.situ) && v.coche && !/Reste à payer/.test(v.situ), 'Anne : "Vous êtes à jour ✓" (coche dessinée)');
  t(v.zip === '⬇️ Télécharger mes 6 quittances' && v.h >= 48, 'gros bouton "⬇️ Télécharger mes 6 quittances" (' + v.h + ' px), plus une par une (' + v.quitt + ' boutons)');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }).catch(() => null), p.click('#loc_zip')]);
  let zipOk = false, noms = [];
  if (dl) { const JSZipN = require(JSZIP); const z = await JSZipN.loadAsync(fs.readFileSync(await dl.path())); noms = Object.keys(z.files).sort();
    const premier = await z.file(noms[0]).async('string'); zipOk = noms.length === 6 && noms.every(n => /^Quittance-.*-2026-\d\d\.pdf$/.test(n)) && premier.startsWith('%PDF'); }
  t(dl && /^Quittances-.*\.zip$/.test(dl.suggestedFilename()) && zipOk, 'un .zip avec ses 6 quittances en PDF (' + (dl ? dl.suggestedFilename() : 'aucun') + ' : ' + noms.join(', ') + ')');
  // 4. Nouvel e-mail / téléphone
  await tenant(D1); await p.waitForTimeout(200);
  await p.click('#loc_coord_d summary'); await p.fill('#loc_coord_f input[name=email]', 'steve@nouveau.fr'); await p.click('#loc_coord_btn'); await p.waitForTimeout(400);
  v = await p.evaluate(() => ({ appel: window.__appels.find(c => c.action === 'coordonnees'), txt: document.querySelector('#loc_coord').innerText }));
  t(v.appel && v.appel.email === 'steve@nouveau.fr' && v.appel.tel === '' && !('bail_id' in v.appel) && !('bailId' in v.appel), 'envoyé au serveur : seulement le nouvel e-mail (aucun identifiant de bail) ' + JSON.stringify(v.appel));
  t(/Envoyées .*votre propriétaire doit les valider/.test(v.txt) && /steve@ancien\.fr/.test(v.txt), 'locataire : "✅ Envoyées : votre propriétaire doit les valider", l\'ancien e-mail reste affiché');
  const dep = await p.evaluate(() => window.__dep.map(d => ({ ...d, bail_id: 'l1', chemin: '' })));
  await p.screenshot({ path: out + '/coord-envoye.png', fullPage: true });
  // 5. Côté propriétaire : rien n'est remplacé, une tâche "Mettre à jour sa fiche / Refuser"
  await p.evaluate(depots => { MODE = window.__mode; depots.forEach(rangerDepot); depots.forEach(rangerDepot); save(); render(); }, dep);
  v = await p.evaluate(() => ({ email: bail('l1').email, cp: bail('l1').coordProposees, fichiers: S.fichiers.length, tache: taches().find(x => x.key.startsWith('coord-l1-')), att: donneesPortail(bail('l1')).coordAttente }));
  t(v.email === 'steve@ancien.fr' && v.cp && v.cp.email === 'steve@nouveau.fr' && !v.cp.tel && v.fichiers === 0, 'rien n\'est écrasé : nouvel e-mail en attente sur le bail, aucun faux document ' + JSON.stringify(v.cp));
  t(v.tache && /Steve Martin a changé son e-mail/.test(v.tache.t) && /steve@ancien\.fr → .*steve@nouveau\.fr/.test(v.tache.d) && v.tache.acts.map(a => a[0]).join() === '✓ Mettre à jour sa fiche,Refuser', 'À faire : "📇 Steve Martin a changé son e-mail" (ancien → nouveau), "✓ Mettre à jour sa fiche" / "Refuser"');
  t(v.att && v.att.email === 'steve@nouveau.fr', 'son espace dit "en attente de validation" tant que ce n\'est pas fait');
  await p.evaluate(() => { location.hash = 'afaire'; render(); });
  v = await p.evaluate(() => { const li = [...document.querySelectorAll('.task')].find(x => /a changé son e-mail/.test(x.innerText)); return li ? [...li.querySelectorAll('button')].map(x => x.innerText.trim()) : null; });
  t(v && v[0] === 'Mettre à jour sa fiche' && v[1] === 'Refuser', 'À faire : la tâche avec ses deux boutons ' + JSON.stringify(v));
  v = await p.evaluate(() => aFaireCourt(taches()).find(x => /a changé son e-mail/.test(x.t)));
  t(v && v.btn[0] === '✓ Mettre à jour sa fiche' && v.btn2 && v.btn2[0] === 'Refuser', 'accueil : les deux boutons aussi');
  await p.evaluate(() => { location.hash = ''; render(); });
  const autres = await ownerTasks();
  t(JSON.stringify(autres.filter(k => !k.startsWith('coord-'))) === JSON.stringify(tachesAvant), 'les autres tâches n\'ont pas bougé');
  await p.evaluate(() => validerCoord('l1', true));
  v = await p.evaluate(() => ({ email: bail('l1').email, tel: bail('l1').telephone, cp: bail('l1').coordProposees, t: taches().some(x => x.key.startsWith('coord-')), anne: bail('l2').email }));
  t(v.email === 'steve@nouveau.fr' && v.tel === '0600000001' && !v.cp && !v.t && v.anne === 'anne@secret.fr', 'validé en un geste : fiche mise à jour, tâche partie, Anne inchangée');
  // refus : la fiche ne bouge pas
  await p.evaluate(() => { rangerDepot({ id: 950, bail_id: 'l2', type: 'autre', nom: 'Nouvelles coordonnées {"email":"","tel":"07 11 22 33 44"}', chemin: '', statut: 'nouveau', cree_le: '2026-12-12T09:00:00Z' }); });
  v = await p.evaluate(() => { const x = taches().find(t => t.key.startsWith('coord-l2-')); validerCoord('l2', false); return { t: x && x.t, tel: bail('l2').telephone, cp: bail('l2').coordProposees }; });
  t(/Anne Durand a changé son téléphone/.test(v.t || '') && v.tel === '0699999999' && !v.cp, 'refusé : sa fiche ne change pas ' + JSON.stringify(v));
  // coordonnées invalides ou vides : ignorées
  await p.evaluate(() => rangerDepot({ id: 951, bail_id: 'l2', type: 'autre', nom: 'Nouvelles coordonnées {"email":"pas-un-mail","tel":"<script>"}', chemin: '', cree_le: '2026-12-12T09:00:00Z' }));
  t(await p.evaluate(() => !bail('l2').coordProposees && S.fichiers.length === 0), 'coordonnées illisibles : rien de noté');
  // 6. La fonction serveur : écrit seulement sur le bail du jeton, vérifie e-mail et téléphone, limite les envois
  const ts = fs.readFileSync(path.join(__dirname, '..', 'supabase/functions/locataire/index.ts'), 'utf8'), bloc = ts.split('c.action === "coordonnees"')[1].split('c.action === "signer"')[0];
  t(/espace_id: p\.espace_id, bail_id: p\.bail_id/.test(bloc) && !/c\.bail|c\.espace/.test(ts) && /\^\[\^@\\s\]\+@/.test(bloc) && /\[0-9\+ \(\)\.-\]\{6,25\}/.test(bloc) && />= 10/.test(bloc), 'fonction "locataire" : action "coordonnees" sur le bail du jeton seulement, e-mail/téléphone vérifiés, 10 envois par jour au plus');
  t(!errs.length, 'aucune erreur ' + errs.join(' | '));
  await b.close();
  console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
