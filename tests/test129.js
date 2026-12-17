// Cheminée / poêle (ramonage) et VMC : deux cases dans la fiche du logement. Ramonage : certificat demandé chaque année
// (même mécanique que l'attestation de chauffage : carte en haut de l'espace locataire, "reçue, à vérifier", "C'est bon"
// noté pour l'année) ; regroupé avec l'entretien du chauffage s'il y a une chaudière (pas de double demande, bois compris).
// VMC : rappel annuel à la date anniversaire du bail, bouton "C'est fait" sans document, noté côté propriétaire ;
// tâche "info" seulement 30 jours après. Bail mobilité pas exclu du ramonage. 390 px, aucune erreur.
// Mode local (FAKE de test2) ; le serveur est simulé (l'action "fait" du serveur est à déployer).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = __dirname + '/shots129'; fs.mkdirSync(out, { recursive: true });
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.clock.install({ time: new Date(2026, 9, 15, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { S = blank(); S.sci = { nom: 'SCI Test', email: 'proprio@test.fr' };
    const a = (id, nom, x) => ({ id, nom, adresse: id + ' rue des Lilas', cp: '35000', ville: 'Rennes', ...x });
    S.biens.push(a('b1', 'Gaz et poêle', { chauffage: 'Individuel gaz', cheminee: true }),
      a('b2', 'Bois', { chauffage: 'Individuel bois / granulés', cheminee: true }),
      a('b3', 'Élec cheminée VMC', { chauffage: 'Individuel électrique', cheminee: true, vmc: true, vmcDepuis: '2026-01-10' }),
      a('b4', 'Mobilité VMC', { chauffage: 'Individuel électrique', vmc: true, vmcDepuis: '2026-01-10' }),
      a('b5', 'Mobilité poêle', { chauffage: 'Individuel électrique', cheminee: true }),
      a('b6', 'VMC cochée aujourd\'hui', { chauffage: 'Pompe à chaleur', vmc: true, vmcDepuis: '2026-10-15' }),
      a('b7', 'Rien', { chauffage: 'Individuel électrique' }));
    const base = { typeBail: 'vide', suiviDepuis: CUR, loyerHC: '500', charges: '20', jourPaiement: '5', revisions: [], assuranceFin: '2027-06-30', dateEntree: '2025-03-01' };
    S.baux.push({ ...base, id: 'l1', bienId: 'b1', nom: 'Paul Gaz' }, { ...base, id: 'l2', bienId: 'b2', nom: 'Bea Bois' },
      { ...base, id: 'l3', bienId: 'b3', nom: 'Steve Martin' }, { ...base, id: 'l4', bienId: 'b4', nom: 'Max Mobile', typeBail: 'mobilite', dateEntree: '2026-09-01', dateSortie: '2027-05-31' },
      { ...base, id: 'l5', bienId: 'b5', nom: 'Lou Mobile', typeBail: 'mobilite', dateEntree: '2026-09-01', dateSortie: '2027-05-31' },
      { ...base, id: 'l6', bienId: 'b6', nom: 'Zoé Récente', dateEntree: '2024-05-01' }, { ...base, id: 'l7', bienId: 'b7', nom: 'Rémi Rien' });
    save(); render(); });
  const etat = () => p.evaluate(() => ({ att: Object.fromEntries(S.baux.map(b => [b.id, donneesPortail(b).attendus.map(x => x.papier + (x.ramonage ? '+ram' : ''))])),
    taches: taches().filter(x => /^(leg-chaud|leg-ram|vmc-|depv-)/.test(x.key)).map(x => ({ key: x.key, bail: x.bailId || '', prio: x.prio, t: x.t.replace(/<[^>]+>/g, ''), a: (x.acts || []).map(y => y[0]) })),
    l7: taches().filter(x => x.bailId === 'l7' || /Rien/.test(x.t)).map(x => x.key).sort().join(',') }));
  // 1. Ce que le propriétaire attend
  const e0 = await etat(); const K = e0.taches.map(x => x.key);
  t(JSON.stringify(e0.att) === JSON.stringify({ l1: ['chauffage+ram'], l2: ['chauffage+ram'], l3: ['ramonage', 'vmc'], l4: [], l5: ['ramonage'], l6: ['vmc'], l7: [] }), 'papiers attendus publiés pour chaque espace ' + JSON.stringify(e0.att));
  t(K.includes('leg-chaud-b1-2026') && !K.includes('leg-ram-b1-2026') && K.includes('leg-chaud-b2-2026') && !K.includes('leg-ram-b2-2026'), 'chaudière + poêle, ou chauffage bois : une seule tâche (pas de double demande) ' + JSON.stringify(K));
  t(/entretien annuel du chauffage et ramonage/.test(e0.taches.find(x => x.key === 'leg-chaud-b1-2026').t), 'le titre regroupe chauffage et ramonage');
  const ram = e0.taches.find(x => x.key === 'leg-ram-b3-2026');
  t(ram && ram.bail === 'l3' && /ramonage de la cheminée ou du poêle/.test(ram.t), 'électrique + cheminée : tâche ramonage sur le bail de Steve (bouton "📲 Lui demander" seulement connecté, testé plus bas) ' + JSON.stringify(ram));
  t(K.includes('leg-ram-b5-2026'), 'bail mobilité : le ramonage est quand même demandé (obligation du locataire, art. 7 applicable, art. 25-12)');
  const vm = e0.taches.filter(x => /^vmc-/.test(x.key));
  t(vm.length === 1 && vm[0].key === 'vmc-l3-2026' && vm[0].prio === 'info', 'VMC côté propriétaire : une info seulement 30 jours après le rappel (Steve), rien pour Zoé (case cochée aujourd\'hui) ni le bail mobilité ' + JSON.stringify(vm));
  t(!/leg-ram|vmc|leg-chaud/.test(e0.l7), 'logement sans case cochée : rien de nouveau ' + e0.l7);
  // 2. Fiche du logement : les deux cases
  await p.evaluate(() => editBien('b7')); await p.waitForTimeout(300);
  const cases = await p.evaluate(() => [...document.querySelectorAll('#mform input[type=checkbox]')].map(c => c.name + ':' + c.closest('label').innerText.trim()));
  t(cases.includes('cheminee:Cheminée ou poêle (bois, granulés)') && cases.includes('vmc:VMC'), 'fiche du logement : cases "Cheminée ou poêle (bois, granulés)" et "VMC" ' + JSON.stringify(cases));
  await p.screenshot({ path: out + '/fiche-logement.png', fullPage: true });
  await p.check('#mform [name=cheminee]'); await p.check('#mform [name=vmc]'); await p.click('#mform button.primary[type=submit], #mform button.primary'); await p.waitForTimeout(400);
  const b7 = await p.evaluate(() => { const x = bien('b7'); return { c: x.cheminee, v: x.vmc, d: x.vmcDepuis, att: donneesPortail(bail('l7')).attendus.map(y => y.papier) }; });
  t(b7.c === true && b7.v === true && b7.d === '2026-10-15' && JSON.stringify(b7.att) === '["ramonage","vmc"]', 'cases cochées → enregistrées, et les demandes arrivent dans son espace ' + JSON.stringify(b7));
  await p.evaluate(() => { const x = bien('b7'); x.cheminee = false; x.vmc = false; x.vmcDepuis = ''; save(); });
  // 3. Espace locataire de Steve (cheminée + VMC), serveur simulé
  const DON = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l3')))));
  const DON1 = await p.evaluate(() => JSON.parse(JSON.stringify(donneesPortail(bail('l1')))));
  const OWNER = await p.evaluate(() => JSON.stringify(S));
  const tenant = async (don, serveurAJour = true) => p.evaluate(([don, aj]) => { window.__dep = window.__dep || []; window.__mode = window.__mode || MODE;
    window.appelLocataire = async c => { const push = (type, nom, chemin, mime) => window.__dep.push({ id: window.__dep.length + 1, bail_id: don.__bail, type, nom, chemin, mime, statut: 'nouveau', cree_le: new Date().toISOString() });
      if (c.action === 'deposer') { push(c.type === 'assurance' ? 'assurance' : 'autre', c.nom, 'esp/locataires/' + (window.__dep.length + 1) + '.jpg', c.data.slice(5, c.data.indexOf(';'))); return { ok: true }; }
      if (c.action === 'fait' && aj) { if (c.quoi !== 'vmc') throw new Error('quoi'); push('autre', 'Bouches de VMC nettoyées', '', null); return { ok: true, fait: true }; }
      return { ok: true, donnees: don, docs: [], demandes: [], a_signer: [], depots: window.__dep.filter(d => d.bail_id === don.__bail).map(d => ({ id: d.id, type: d.type, nom: d.nom, statut: d.statut, cree_le: d.cree_le })) }; };
    MODE = 'locataire'; LOC = { etat: 'ok', donnees: don, docs: [], demandes: [], a_signer: [], depots: [] }; render(); }, [don, serveurAJour]);
  await tenant({ ...DON, __bail: 'l3' }, false); await p.waitForTimeout(300);
  let v = await p.evaluate(() => { const pg = document.querySelector('.loc-page'), c = pg.children;
    return { ids: [c[0].id, c[1].id], ram: document.querySelector('#loc_att_ramonage').innerText.trim(), h: Math.round(document.querySelector('#loc_att_ramonage').getBoundingClientRect().height),
      vmc: document.querySelector('#loc_att_vmc').innerText.trim(), hv: Math.round(document.querySelector('#loc_att_vmc').getBoundingClientRect().height), sw: document.documentElement.scrollWidth, haut: Math.round(document.querySelector('#loc_att_vmc').getBoundingClientRect().bottom) }; });
  await p.screenshot({ path: out + '/locataire-ramonage-vmc.png', fullPage: true });
  t(v.ids[0] === 'att_ramonage' && v.ids[1] === 'att_vmc', 'locataire : ramonage puis VMC tout en haut ' + v.ids);
  t(v.ram === '📷 Envoyer mon certificat de ramonage' && v.h >= 48 && /C'est fait$/.test(v.vmc) && v.hv >= 48, 'gros boutons "📷 Envoyer mon certificat de ramonage" et "✅ C\'est fait" ' + JSON.stringify(v));
  t(v.sw <= 390 && v.haut < 844, '390 px : rien ne dépasse, les deux boutons se voient sans défiler ' + v.sw + ' / ' + v.haut);
  // serveur pas encore à jour : pas de faux "c'est noté"
  await p.click('#loc_att_vmc'); await p.waitForTimeout(400);
  t(await p.evaluate(() => !!document.querySelector('#loc_att_vmc') && !window.__dep.length), 'serveur pas encore à jour : rien n\'est faussement noté, le bouton reste');
  await tenant({ ...DON, __bail: 'l3' }); await p.waitForTimeout(200);
  await p.setInputFiles('#loc_att_ramonage input', { name: 'ramoneur.png', mimeType: 'image/png', buffer: PNG }); await p.waitForTimeout(900);
  await p.click('#loc_att_vmc'); await p.waitForTimeout(600);
  v = await p.evaluate(() => ({ r: document.querySelector('#att_ramonage').innerText, v: document.querySelector('#att_vmc').innerText, btn: !!document.querySelector('#loc_att_vmc'), dep: window.__dep.map(d => ({ type: d.type, nom: d.nom, mime: d.mime })) }));
  t(/Envoyé .*Merci/.test(v.r) && /C'est noté .*Merci/.test(v.v) && !v.btn, 'après : "✅ Envoyé… Merci !" et "✅ C\'est noté… Merci !" ' + JSON.stringify({ r: v.r, v: v.v }));
  t(v.dep.length === 2 && v.dep[0].nom === 'Certificat de ramonage (ramoneur.png)' && v.dep[0].mime === 'image/jpeg' && v.dep[1].nom === 'Bouches de VMC nettoyées', 'envoyé au serveur : certificat (photo) + VMC faite (sans document) ' + JSON.stringify(v.dep));
  await p.screenshot({ path: out + '/locataire-apres.png', fullPage: true });
  const depL3 = await p.evaluate(() => window.__dep.slice());
  // Paul (chaudière gaz + poêle) : une seule carte, deux photos possibles
  await p.evaluate(() => { window.__dep = []; }); await tenant({ ...DON1, __bail: 'l1' }); await p.waitForTimeout(200);
  v = await p.evaluate(() => ({ n: document.querySelectorAll('.loc-attendu').length, h: document.querySelector('#att_chauffage h2').innerText, b: document.querySelector('#loc_att_chauffage').innerText.trim(), m: document.querySelector('#loc_att_chauffage input').multiple }));
  t(v.n === 1 && /chauffage et certificat de ramonage/.test(v.h) && v.b === '📷 Envoyer mes attestations' && v.m, 'chaudière + poêle : une seule carte "📷 Envoyer mes attestations" (plusieurs photos) ' + JSON.stringify(v));
  await p.setInputFiles('#loc_att_chauffage input', [{ name: 'chaudiere.png', mimeType: 'image/png', buffer: PNG }, { name: 'ramonage.png', mimeType: 'image/png', buffer: PNG }]); await p.waitForTimeout(1200);
  const depL1 = await p.evaluate(() => window.__dep.map(d => d.nom));
  t(depL1.length === 2 && depL1.every(x => /^Attestation d'entretien du chauffage \(/.test(x)), 'les deux photos partent comme papiers du chauffage ' + JSON.stringify(depL1));
  // 4. Côté propriétaire
  await p.evaluate(([o, deps]) => { MODE = window.__mode; S = JSON.parse(o); const r = deps.map(d => ({ ...d, cree_le: '2026-10-15T08:00:00.000Z' })).map(rangerDepot); window.__r = r; deps.forEach(d => rangerDepot({ ...d, cree_le: '2026-10-15T08:00:00.000Z' })); save(); render(); }, [OWNER, depL3]);
  const f = await p.evaluate(() => ({ r: window.__r, f: S.fichiers.filter(x => x.parLocataire).map(x => ({ bail: x.bailId, bien: x.bienId, nom: x.nom, pp: papierFichier(x) })), vmc: S.faits['vmc-l3-2026'] }));
  t(f.f.length === 1 && f.f[0].bail === 'l3' && f.f[0].bien === 'b3' && f.f[0].pp === 'ramonage' && /^Certificat de ramonage envoyé par Steve Martin/.test(f.f[0].nom), 'certificat rangé sur le bail de Steve, sans doublon ; VMC : aucun fichier ' + JSON.stringify(f.f));
  t(f.vmc === '2026-10-15' && f.r[1] === 'note', 'VMC "C\'est fait" noté pour Steve (vmc-l3-2026)');
  const e1 = await etat(); const K1 = e1.taches.map(x => x.key);
  t(!K1.includes('leg-ram-b3-2026') && !K1.includes('vmc-l3-2026'), 'À faire : demande de ramonage et info VMC disparaissent ' + JSON.stringify(K1));
  const rec = e1.taches.find(x => /^depv-/.test(x.key));
  t(rec && /🧹 Steve Martin a envoyé le certificat de ramonage/.test(rec.t) && rec.a.join() === "Voir,C'est bon", 'À faire : "🧹 Steve Martin a envoyé le certificat de ramonage" (Voir / C\'est bon) ' + JSON.stringify(rec));
  t(JSON.stringify(e1.att.l3) === '[]' && JSON.stringify(e1.att.l1) === JSON.stringify(e0.att.l1) && e1.l7 === e0.l7, 'son espace ne lui redemande rien ; les autres ne bougent pas');
  await p.evaluate(() => go('bail-l3')); await p.waitForTimeout(300);
  t(await p.evaluate(() => /Bouches de VMC nettoyées : noté le 15\/10/.test(document.body.textContent)), 'fiche du bail : "💨 Bouches de VMC nettoyées : noté le 15/10…"');
  await p.screenshot({ path: out + '/proprio-bail.png', fullPage: true });
  await p.evaluate(id => traiterDepot(id, 'ok'), (await p.evaluate(() => S.fichiers.find(x => papierFichier(x) === 'ramonage').id))); await p.waitForTimeout(200);
  t(await p.evaluate(() => !!S.faits['leg-ram-b3-2026'] && !taches().some(x => /ramonage/.test(x.t) && x.bailId === 'l3')), 'ramonage "C\'est bon" : noté pour cette année, plus rien dans À faire');
  // 5. Rappel VMC par le téléphone (pas d'e-mail envoyé par l'appli)
  const msg = await p.evaluate(() => { bail('l6').portail = 'x'.repeat(43); let m = null; window.partagerTexte = (a, b) => { m = a + '|' + b; }; demanderPapierEspace('l6', 'vmc'); return m; });
  t(/^Bouches de VMC\|Bonjour Zoé,/.test(msg || '') && /nettoyer les bouches de VMC/.test(msg) && /#locataire=/.test(msg), 'rappel VMC : message à relire dans le partage du téléphone ' + JSON.stringify(msg));
  // 6. Hors saison (juin) : pas de ramonage demandé ; la VMC suit la date anniversaire
  const OWNER2 = await p.evaluate(() => JSON.stringify(S));
  const p2 = await b.newPage({ viewport: { width: 390, height: 844 } }); p2.on('pageerror', e => errs.push(e.message));
  await p2.clock.install({ time: new Date(2026, 5, 15, 10) }); await p2.addInitScript(FAKE);
  await p2.goto('file://' + path.join(__dirname, '..', 'index.html')); await p2.waitForTimeout(600);
  const e2 = await p2.evaluate(o => { S = JSON.parse(o); return S.baux.map(b => b.id + ':' + papiersAttendus(b).map(x => x.papier).join('+')).join(' '); }, OWNER2);
  t(!/ramonage|chauffage/.test(e2), 'en juin : ni chauffage ni ramonage demandés ' + e2);
  t(!errs.length, 'aucune erreur JS ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
