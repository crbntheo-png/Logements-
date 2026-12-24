// Rendez-vous du mois (sans banque branchée) : à partir du 3, "📄 Donne ton relevé de <mois> (1 min)" tout en haut de
// l'accueil, qui ouvre l'import du relevé ; après l'import, les loyers trouvés sont cochés et "Envoyer les N quittances"
// ouvre la liste à vérifier (seulement ces loyers, rien ne part sans "Oui"). Pas affiché avant le 3, si la banque est
// branchée, ou si le relevé du mois a déjà été donné. 390 px, aucune erreur. Mode local (FAKE de test2).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = __dirname + '/shots156'; fs.mkdirSync(out, { recursive: true });
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
async function page(b, jour, errs) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.clock.install({ time: new Date(2026, 11, jour, 10) });
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { S = blank(); Object.assign(S.sci, { nom: 'SCI Test', gerant: 'Théo', siege: '1 place', email: 'proprio@test.fr' });
    S.biens.push({ id: 'b1', nom: 'Studio', adresse: '1 rue A', cp: '35000', ville: 'Rennes' }, { id: 'b2', nom: 'T2', adresse: '2 rue B', cp: '35000', ville: 'Rennes' }, { id: 'b3', nom: 'T3', adresse: '3 rue C', cp: '35000', ville: 'Rennes' });
    const base = { typeBail: 'vide', charges: '20', jourPaiement: '1', revisions: [], dateEntree: '2025-03-01', suiviDepuis: '2026-11', email: 'x@test.fr', assuranceFin: '2027-12-31' };
    S.baux.push({ ...base, id: 'l1', bienId: 'b1', nom: 'Steve Martin', loyerHC: '500', email: 'steve@test.fr' }, { ...base, id: 'l2', bienId: 'b2', nom: 'Anne Durand', loyerHC: '610', email: 'anne@test.fr' }, { ...base, id: 'l3', bienId: 'b3', nom: 'Paul Leroy', loyerHC: '700', email: 'paul@test.fr' });
    // novembre payé par tous ; quittances de novembre déjà envoyées sauf celle de Paul
    ['l1', 'l2', 'l3'].forEach(id => { const b = bail(id); S.paiements.push({ id: 'n' + id, bailId: id, mois: '2026-11', montant: +b.loyerHC + 20, date: '2026-11-02', mode: 'virement' }); if (id !== 'l3') S.quittances[id + '|2026-11'] = '2026-11-03'; });
    save(); location.hash = ''; render(); });
  return p;
}
(async () => {
  const b = await chromium.launch(); const errs = [];
  // le 2 : pas encore
  let p = await page(b, 2, errs);
  t(await p.evaluate(() => !taches().some(x => x.key.startsWith('rel-')) && !document.querySelector('.rdv-releve')), 'le 2 du mois : pas de rendez-vous');
  await p.close();
  // le 3 : tout en haut de l'accueil
  p = await page(b, 3, errs);
  let v = await p.evaluate(() => { const li = document.querySelector('.todo li'), bt = li && li.querySelector('button');
    return { rdv: li && li.classList.contains('rdv-releve'), t: li && li.querySelector('.tx').innerText, bt: bt && bt.innerText.trim(), primary: bt && bt.classList.contains('primary'), h: bt && Math.round(bt.getBoundingClientRect().height), sw: document.documentElement.scrollWidth }; });
  await p.screenshot({ path: out + '/accueil.png' });
  t(v.rdv && /^Donne ton relevé de novembre 2026 \(1 min\)/.test(v.t), 'le 3 : "Donne ton relevé de novembre 2026 (1 min)" en premier à l\'accueil ' + JSON.stringify(v.t));
  t(v.bt === 'Donner mon relevé' && v.primary && v.h >= 36, 'bouton vert "📄 Donner mon relevé" (' + v.h + ' px)');
  t(v.sw <= 390, '390 px : rien ne dépasse (' + v.sw + ')');
  await p.click('.rdv-releve button'); await p.waitForTimeout(300);
  v = await p.evaluate(() => ({ titre: document.querySelector('#overlay h2, #overlay .modal-h, #overlay')?.innerText.slice(0, 200), file: !!document.getElementById('relfile') }));
  t(/Ton relevé de banque/.test(v.titre) && v.file, 'le bouton ouvre l\'import du relevé');
  await p.evaluate(() => closeOverlay());
  // la banque branchée : pas de rendez-vous
  t(await p.evaluate(() => { const a = SB, l = BANQUE.lien; SB = {}; BANQUE.lien = { source: 'enablebanking' }; let r; try { r = !taches().some(x => x.key.startsWith('rel-')) && !aFaireCourt(taches()).some(x => x.rdv); } finally { SB = a; BANQUE.lien = l; } return r; }), 'banque branchée : pas de rendez-vous');
  // import d'un relevé : deux loyers de décembre trouvés
  const echAvant = await p.evaluate(() => JSON.stringify(echeancesBail(bail('l3'), '2027-01')));
  await p.evaluate(() => { MCP = { faux: true }; GMAIL = { adresse: 'proprio@gmail.com' }; window.__mails = []; window.envoyerMail = async o => { window.__mails.push(o); return true; };
    lancerRevueReleve(lireReleve('02/12/2026 VIR STEVE MARTIN LOYER 520,00\n02/12/2026 VIR ANNE DURAND 630,00\n04/12/2026 PRLV EDF -45,20')); });
  await p.waitForTimeout(300);
  v = await p.evaluate(() => [...document.querySelectorAll('#overlay select[name^=m]')].map(s => s.value));
  t(v.length === 2 && v.includes('l1|2026-12') && v.includes('l2|2026-12'), 'les deux loyers sont cochés tout seuls ' + JSON.stringify(v));
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(500);
  v = await p.evaluate(() => ({ txt: document.getElementById('overlay').innerText, bt: [...document.querySelectorAll('#overlay button')].map(x => x.innerText.trim()), rel: !!S.faits['rel-2026-12'], mails: window.__mails.length }));
  await p.screenshot({ path: out + '/apres-releve.png' });
  t(/Relevé enregistré/.test(v.txt) && /2 loyers cochés et 1 dépense/.test(v.txt) && v.bt.includes('Envoyer les 2 quittances') && v.mails === 0, 'après l\'import : "2 loyers cochés…", bouton "📄 Envoyer les 2 quittances", rien d\'envoyé ' + JSON.stringify(v.bt));
  t(v.rel && await p.evaluate(() => !taches().some(x => x.key.startsWith('rel-')) && !aFaireCourt(taches()).some(x => x.rdv)), 'relevé donné : le rendez-vous disparaît');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(400);
  v = await p.evaluate(() => ({ titre: document.getElementById('overlay').innerText.split('\n')[0], lignes: [...document.querySelectorAll('#overlay li.q-lot')].map(li => li.innerText.split('\n')[0]), voir: document.querySelectorAll('#overlay li.q-lot button').length, mails: window.__mails.length }));
  await p.screenshot({ path: out + '/quittances.png' });
  t(/Quittances à envoyer \(2\)/.test(v.titre) && v.lignes.length === 2 && v.lignes.every(l => /décembre 2026/.test(l)) && !v.lignes.some(l => /Paul/.test(l)) && v.voir === 2 && v.mails === 0, 'la liste à vérifier : seulement ces 2 quittances (pas celle de Paul en attente), un "Voir" chacune, rien d\'envoyé ' + JSON.stringify(v));
  await p.evaluate(() => closeOverlay());
  t(await p.evaluate(() => toutesEcheances().filter(qAFaire).length === 3), 'la quittance de Paul reste à envoyer (rien de perdu)');
  t(await p.evaluate(() => JSON.stringify(echeancesBail(bail('l3'), '2027-01'))) === echAvant, 'Paul : ses loyers n\'ont pas bougé');
  await p.close();
  // relevé déjà entièrement dans l'appli : le rendez-vous est quand même fait
  p = await page(b, 5, errs);
  await p.evaluate(() => { S.banqueVus = { '2026-12-02|520|vir steve martin loyer': 1 }; lancerRevueReleve([{ date: '2026-12-02', lib: 'VIR STEVE MARTIN LOYER', montant: 520, cle: 'x' }].map(o => (S.banqueVus[o.cle] = 1, o))); });
  t(await p.evaluate(() => !!S.faits['rel-2026-12'] && !document.querySelector('.rdv-releve')), 'relevé déjà connu ("tout est déjà dans l\'appli") : plus de rendez-vous ce mois-ci');
  await p.close();
  t(!errs.length, 'aucune erreur ' + errs.join(' | '));
  await b.close();
  console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
