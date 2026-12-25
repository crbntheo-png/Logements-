// Ordures ménagères, suites : 1) "jamais" sur un bail qui paie déjà la taxe chaque mois (provision ou forfait) → message court
// + 2 boutons ("✓ Il continue de la payer" = le bon choix, ou "La retirer de ses charges / de son forfait") ; 2) bail mobilité
// jamais régularisé (art. 25-18) et, s'il est noté en "provision", tâche "Passer au forfait" (montants inchangés).
// Téléphone 390 × 844, mode local (FAKE de test2), aucune erreur.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = __dirname + '/shots162'; fs.mkdirSync(out, { recursive: true });
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.clock.install({ time: new Date(2026, 11, 24, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { S = blank(); Object.assign(S.sci, { nom: 'SCI Test', gerant: 'Théo', siege: '1 place', email: 'proprio@test.fr' });
    ['b1', 'b2', 'b3', 'b4', 'b5'].forEach((id, i) => S.biens.push({ id, nom: 'Logement ' + (i + 1), adresse: i + ' rue A', cp: '35000', ville: 'Rennes' }));
    const base = { typeBail: 'vide', charges: '40', jourPaiement: '1', revisions: [], dateEntree: '2025-03-01', suiviDepuis: '2026-11', email: 'x@test.fr', assuranceFin: '2027-12-31', chargesMode: 'provision' };
    S.baux.push({ ...base, id: 'p1', bienId: 'b1', nom: 'Paul Provision', loyerHC: '500', teomMensuel: { montant: 8, depuis: '2026-01' } },
      { ...base, id: 'f1', bienId: 'b2', nom: 'Fanny Forfait', loyerHC: '450', chargesMode: 'forfait', typeBail: 'meuble', teomMensuel: { montant: 7, depuis: '2026-01' } },
      { ...base, id: 's1', bienId: 'b3', nom: 'Sam Sansmensuel', loyerHC: '600' },
      { ...base, id: 'm1', bienId: 'b4', nom: 'Emma Mobilite', loyerHC: '520', typeBail: 'mobilite', dateEntree: '2026-09-01', dureeMobilite: '10' },
      { ...base, id: 'm2', bienId: 'b5', nom: 'Marc Mobforfait', loyerHC: '520', typeBail: 'mobilite', chargesMode: 'forfait', dateEntree: '2026-09-01', dureeMobilite: '10' });
    save(); location.hash = ''; render(); });
  const toastInfo = () => p.evaluate(() => { const x = document.getElementById('toast'); return x && !x.hidden ? { txt: x.querySelector('span').innerText, bt: [...x.querySelectorAll('button')].map(b => b.innerText.trim()), w: Math.round(x.getBoundingClientRect().right), h: [...x.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().height)) } : null; });

  // 1. Provision + mensuel : "jamais" → message court + 2 boutons
  await p.evaluate(() => teomJamaisBail('p1', true)); await p.waitForTimeout(1100);
  let v = await toastInfo(); await p.screenshot({ path: out + '/provision.png' });
  t(v && /Paul Provision paie déjà 8,00 € par mois d'ordures ménagères dans ses charges\./.test(v.txt.replace(/\u202f|\u00a0/g, ' ')) && v.txt.length < 110, 'provision : une phrase courte ' + JSON.stringify(v && v.txt));
  t(v && /Il continue de la payer$/.test(v.bt[0]) && v.bt[1] === 'La retirer de ses charges', 'provision : 2 boutons, le bon choix d\'abord ' + JSON.stringify(v && v.bt));
  t(v && v.w <= 390 && v.h.every(h => h >= 40), '390 px : le message et les boutons tiennent (' + (v && v.w) + ', ' + (v && v.h) + ')');
  await p.click('#toast button >> nth=0'); await p.waitForTimeout(300);
  v = await p.evaluate(() => ({ sans: bail('p1').sansTeom || null, regul: calculRegul(bail('p1'), 2026).lignes.length, toast: document.getElementById('toast').innerText }));
  t(!v.sans && /continue de la payer chaque mois/.test(v.toast) && /Annuler/.test(v.toast), '"Il continue de la payer" enlève "jamais" (avec Annuler) ' + JSON.stringify(v));

  // 2. Forfait + mensuel : bons mots ; "La retirer de son forfait" ouvre l'avenant (charges − la part)
  await p.evaluate(() => teomJamaisBail('f1', true)); await p.waitForTimeout(1100);
  v = await toastInfo();
  t(v && /dans son forfait\./.test(v.txt) && !/régularisation/.test(v.txt) && v.bt[1] === 'La retirer de son forfait', 'forfait : "son forfait", pas de "régularisation" ' + JSON.stringify(v));
  await p.click('#toast button >> nth=1'); await p.waitForTimeout(400);
  v = await p.evaluate(() => ({ ov: !document.getElementById('overlay').hidden, txt: document.getElementById('overlay').innerText.slice(0, 600), ch: (document.querySelector('#overlay [name=charges]') || {}).value }));
  t(v.ov && /avenant/i.test(v.txt) && +v.ch === 33, 'forfait : l\'avenant s\'ouvre avec 40 − 7 = 33 € ' + JSON.stringify(v.ch));
  await p.evaluate(() => closeOverlay()); await p.waitForTimeout(500);

  // 3. Fiche : les 2 boutons tant que "jamais" + mensuel
  await p.evaluate(() => { bail('p1').sansTeom = '2026-12-24'; save(); location.hash = 'bail-p1'; render(); }); await p.waitForTimeout(400);
  v = await p.evaluate(() => [...document.querySelectorAll('#app button')].map(b => b.textContent.trim()).filter(x => /continue de la payer|retirer de ses charges|demander à nouveau/.test(x)));
  t(v.length === 2, 'fiche : "✓ Il continue de la payer" et "La retirer de ses charges" ' + JSON.stringify(v));

  // 4. Sans mensualisation : aucun message
  await p.evaluate(() => { document.getElementById('toast') && (document.getElementById('toast').hidden = true); teomJamaisBail('s1', true); }); await p.waitForTimeout(1100);
  v = await toastInfo();
  t(!v || !/paie déjà/.test(v.txt), 'pas de mensualisation : pas d\'alerte');

  // 5. Bail mobilité : jamais régularisé, tâche "Passer au forfait" s'il est noté en provision
  v = await p.evaluate(() => { const T = taches(); regulTous(2026); const l = [...document.querySelectorAll('#overlay li')].map(x => x.innerText); closeOverlay();
    return { mob: T.filter(x => x.key.startsWith('mobforf-')).map(x => x.key), regul: T.filter(x => x.key.startsWith('regul-')).map(x => x.key), liste: l, acts: (T.find(x => x.key === 'mobforf-m1') || {}).acts }; });
  t(v.mob.length === 1 && v.mob[0] === 'mobforf-m1', 'tâche seulement pour le bail mobilité en "provision" ' + JSON.stringify(v.mob));
  t(!v.regul.some(k => /m1|m2/.test(k)) && !v.liste.some(x => /Emma|Marc/.test(x)), 'aucune régularisation proposée en bail mobilité (tâche et "Régulariser les charges") ' + JSON.stringify(v.liste));
  t(v.acts && v.acts[0][0] === 'Passer au forfait' && v.acts[0][2] === 'primary', 'bouton vert "Passer au forfait"');
  await p.evaluate(() => { location.hash = 'afaire'; render(); }); await p.waitForTimeout(300);
  const ECH = "JSON.stringify(echeancesBail(bail('m1'), '2027-06').map(e => ({ ...e, b: undefined })))"; const ech0 = await p.evaluate(ECH);
  v = await p.evaluate(() => { const x = [...document.querySelectorAll('.task')].find(d => /Bail mobilité de Emma/.test(d.innerText)); return x ? { bt: [...x.querySelectorAll('button')].map(b => b.innerText.trim()), pq: !!x.querySelector('details.pq'), sw: document.documentElement.scrollWidth } : null; });
  await p.screenshot({ path: out + '/afaire.png', fullPage: true });
  t(v && v.bt.length === 1 && v.bt[0] === 'Passer au forfait' && v.pq && v.sw <= 390, 'À faire : la tâche, un seul bouton, "Pourquoi ?" replié ' + JSON.stringify(v));
  await p.evaluate(() => { const x = [...document.querySelectorAll('.task')].find(d => /Bail mobilité de Emma/.test(d.innerText)); x.querySelector('button').click(); }); await p.waitForTimeout(300);
  v = await p.evaluate(() => ({ mode: bail('m1').chargesMode, tache: taches().some(x => x.key === 'mobforf-m1'), toast: document.getElementById('toast').innerText }));
  v.ech = await p.evaluate(ECH);
  t(v.mode === 'forfait' && !v.tache && /forfait pour Emma/.test(v.toast) && /Annuler/.test(v.toast), '"Passer au forfait" corrige la fiche, la tâche part (avec Annuler)');
  t(v.ech === ech0, 'les échéances d\'Emma ne bougent pas');

  // 6. Formulaire : un bail mobilité s'enregistre toujours au forfait
  await p.evaluate(() => { bail('m1').chargesMode = 'provision'; save(); editBail('m1'); }); await p.waitForTimeout(300);
  v = await p.evaluate(() => document.querySelector('#mform [name=chargesMode]').value);
  t(v === 'forfait', 'formulaire d\'un bail mobilité : "Forfait" affiché ' + v);
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(400);
  t(await p.evaluate(() => bail('m1').chargesMode === 'forfait'), 'enregistré au forfait');
  await p.evaluate(() => editBail(null, 'b3')); await p.waitForTimeout(300);
  v = await p.evaluate(() => { const f = document.getElementById('mform'); f.typeBail.value = 'mobilite'; f.typeBail.dispatchEvent(new Event('change')); return f.chargesMode.value; });
  t(v === 'forfait', 'nouveau bail : choisir "mobilité" met "Forfait" ' + v);
  await p.evaluate(() => closeOverlay());

  t(!errs.length, 'aucune erreur ' + JSON.stringify(errs.slice(0, 3)));
  await b.close();
  console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
