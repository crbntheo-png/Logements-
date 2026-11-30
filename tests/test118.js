// Aide CAF versée au bailleur + tutelle (mode local, cas Margottet – Fravelle) : deux parts, attente CAF jusqu'au 10, retard CAF, mois versé à la tutelle, montant à confirmer puis connu, nouveau montant, signalement d'impayé, quittance, banque, trésorerie, connecteur.
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http'), { execSync } = require('child_process');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const DIST = path.join(__dirname, '..', 'dist');
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[  ]/g, ' ');
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  let etat = null;
  // une page à une date donnée, avec l'état gardé d'une page à l'autre
  async function page(an, mois, jour) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(an, mois - 1, jour, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    await p.evaluate(e => { if (e) { S = JSON.parse(e); save(); render(); } }, etat);
    return p;
  }
  const garder = async p => { etat = await p.evaluate(() => JSON.stringify(S)); await p.close(); };
  // 30/11/2026 : on paramètre comme sur GTP
  let p = await page(2026, 11, 30);
  await p.evaluate(() => { S = demo(); S.sci.forme = 'sci'; S.sci.nom = 'SCI Test'; S.biens.push({ id: 'bea41', nom: 'Beauchamps · 41', adresse: '41 rue Test', cp: '50000', ville: 'Saint-Lô', type: 'Appartement' });
    S.baux.push({ id: 'margottet', nom: 'Margottet – Fravelle', bienId: 'bea41', loyerHC: 612, charges: 0, dateEntree: '2015-01-09', suiviDepuis: '2026-11', jourPaiement: 10, email: 'locataire@exemple.fr', typeBail: 'vide' }); save(); render(); });
  const avant = await p.evaluate(() => JSON.stringify(S.baux.filter(b => b.id !== 'margottet').map(b => echeancesBail(b, addM(CUR, 2)).map(e => [e.m, e.du, e.paye, e.reste, e.statut]))));
  await p.evaluate(() => { location.hash = 'bail-margottet'; render(); }); await p.waitForTimeout(300); await p.evaluate(() => editCAF('margottet')); await p.waitForTimeout(300);
  await p.selectOption('#mform [name=payeurType]', 'tutelle'); await p.fill('#mform [name=organisme]', 'UDAF de la Manche'); await p.fill('#mform [name=temail]', 'comptatutelles@udaf50.asso.fr');
  await p.check('#mform [name=direct]'); await p.fill('#mform [name=allocataire]', '0560811'); await p.fill('#mform [name=debut]', '2026-12'); await p.fill('#mform [name=tiers]', '501 155491 0001');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(400);
  await p.evaluate(() => moisAuPayeur('margottet')); await p.waitForTimeout(200); await p.fill('#mform [name=mois]', '2026-11'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  const cfg = await p.evaluate(() => ({ c: bail('margottet').caf, pay: bail('margottet').payeur, tiers: S.sci.cafTiers }));
  ok('fiche : tutelle UDAF, CAF directe depuis décembre, montant à confirmer, novembre versé à la tutelle, tiers SCI', cfg.pay.organisme === 'UDAF de la Manche' && cfg.c.direct && cfg.c.debut === '2026-12' && cfg.c.aides[0].montant === null && cfg.c.auPayeur.includes('2026-11') && cfg.tiers === '501 155491 0001');
  let r = await p.evaluate(() => { const n = echeance(bail('margottet'), '2026-11'), d = echeance(bail('margottet'), '2026-12'); return { n: [n.du, n.reste, n.statut, !!n.caf, n.aidePayeur, sousTitreLoyer(n)], d: [d.caf && d.caf.statut, d.caf && d.caf.inconnu, d.duLoc, d.statut] }; });
  ok(`novembre : 612 € dus par la tutelle, en retard, pas de part CAF (${r.n.join(' | ')})`, r.n[0] === 612 && r.n[1] === 612 && r.n[2] === 'retard' && !r.n[3] && r.n[4] && /aide versée à UDAF de la Manche/.test(r.n[5]));
  ok('décembre : part CAF "à venir", montant à confirmer, rien d\'attendu du locataire tant que l\'aide est inconnue', r.d[0] === 'avenir' && r.d[1] === true && r.d[2] === 0 && r.d[3] === 'paye');
  let t = txt(await p.locator('#app').innerText());
  ok('fiche : carte "Aide au logement et tutelle" (UDAF, allocataire, tiers)', /Aide au logement et tutelle/.test(t) && /Payé par UDAF de la Manche/.test(t) && /allocataire 0560811/.test(t) && /tiers SCI 501 155491 0001/.test(t));
  ok('relance de novembre : adressée à la tutelle', await p.evaluate(() => { relance('margottet', '2026-11'); const v = document.getElementById('maildest') ? document.getElementById('maildest').value : CURDOC.o.to; return v === 'comptatutelles@udaf50.asso.fr' && /représenté\(e\) par UDAF de la Manche/.test(document.getElementById('overlay').textContent); }));
  ok('les autres locataires : exactement comme avant', avant === await p.evaluate(() => JSON.stringify(S.baux.filter(b => b.id !== 'margottet').map(b => echeancesBail(b, addM(CUR, 2)).map(e => [e.m, e.du, e.paye, e.reste, e.statut])))));
  await p.evaluate(() => fermerDoc());
  // la tutelle paie novembre (612) le 03/12
  await p.evaluate(() => { S.paiements.push({ id: 'n1', bailId: 'margottet', mois: '2026-11', montant: 612, date: '2026-12-03', mode: 'virement' }); save(); });
  await garder(p);
  // 15/12/2026 : décembre, la CAF n'a pas encore payé : "en attente CAF", gris, pas un retard
  p = await page(2026, 12, 15);
  r = await p.evaluate(() => { const d = echeance(bail('margottet'), '2026-12'); return { s: d.caf.statut, dette: detteBail(bail('margottet')), pill: pillStatut(d), imp: taches().some(t => t.key.startsWith('imp-margottet')), caf: taches().some(t => t.key.startsWith('cafr-')) }; });
  ok(`15/12 : décembre "en attente CAF" (gris), le locataire ne doit rien, pas d'impayé ni de retard CAF (${r.pill.replace(/<[^>]+>/g, ' ')})`, r.s === 'attente' && r.dette === 0 && /pill info">En attente CAF/.test(r.pill) && !r.imp && !r.caf);
  ok('15/12 : tâche "Montant de l\'aide CAF à confirmer"', await p.evaluate(() => taches().some(t => t.key.startsWith('cafm-margottet'))));
  await p.evaluate(() => { location.hash = 'locataires'; render(); }); await p.waitForTimeout(250); t = txt(await p.locator('#app').innerText());
  ok('accueil : compteur "attente CAF" et carte "en attente, normal jusqu\'au 10 janvier"', /1\s*attente CAF/.test(t) && /en attente, normal jusqu'au 10 janvier/.test(t));
  ok('quittance de novembre (612 € payés par la tutelle) : quittance complète', await p.evaluate(() => { const d = docQuittance('margottet', '2026-11'); return /Quittance de loyer/.test(d.html) && !/dont aide/.test(d.html); }));
  await garder(p);
  // 12/01/2027 : toujours rien de la CAF pour décembre -> "retard CAF" (orange), le locataire n'est pas en retard
  p = await page(2027, 1, 12);
  r = await p.evaluate(() => { const d = echeance(bail('margottet'), '2026-12'), T = taches(); return { s: d.caf.statut, pill: pillStatut(d), dette: detteBail(bail('margottet')), cafr: T.find(t => t.key === 'cafr-margottet2026-12'), impLoc: T.some(t => t.key === 'imp-margottet2026-12'), conn: donneesConnecteur() }; });
  ok('12/01 : décembre "retard CAF" (orange) + tâche "CAF : aide de décembre pas reçue"', r.s === 'retard' && /pill warn">Retard CAF/.test(r.pill) && r.cafr && /✓ La CAF a payé/.test(r.cafr.acts[0][0]));
  ok('12/01 : le locataire n\'est pas compté en retard pour décembre', r.dette === 0 && !r.impLoc);
  ok('connecteur : impayés "qui_doit : CAF" pour décembre, pas le locataire', r.conn.impayes.some(x => x.locataire === 'Margottet – Fravelle' && x.mois === '2026-12' && /^CAF/.test(x.qui_doit)) && !r.conn.impayes.some(x => x.locataire === 'Margottet – Fravelle' && x.mois === '2026-12' && !/^CAF/.test(x.qui_doit)) && r.conn.resume.retard_caf.length === 1);
  ok('connecteur : janvier en "attente_caf" (normal), fiche locataire avec payeur tutelle et aide CAF', r.conn.resume.attente_caf.some(x => x.mois === '2027-01') && r.conn.locataires.find(l => l.id === 'margottet').payeur.organisme === 'UDAF de la Manche' && r.conn.locataires.find(l => l.id === 'margottet').aide_caf_versee_au_bailleur.montant_mensuel === 'à confirmer');
  // la banque : virement de la CAF (300 €) le 13/01 avec le n° d'allocataire, puis virement de l'UDAF (312 €)
  await p.evaluate(() => { BANQUE.ops = [{ tx_id: 'c1', date: '2027-01-13', montant: 300, libelle: 'VIR CAF DE LA MANCHE AL 0560811 DEC' }, { tx_id: 'u1', date: '2027-01-14', montant: 312, libelle: 'VIR UDAF DE LA MANCHE MAJ PROT' }]; rapprocherBanque(); });
  r = await p.evaluate(() => S.paiements.filter(x => x.bailId === 'margottet' && x.tx).map(x => [x.tx, x.mois, x.montant, x.mode]));
  ok(`banque : CAF 300 → part CAF de décembre ; UDAF 312 → part de la tutelle (${JSON.stringify(r)})`, r.some(x => x[0] === 'c1' && x[1] === '2026-12' && x[2] === 300 && x[3] === 'caf') && r.some(x => x[0] === 'u1' && x[3] === 'virement'));
  await p.evaluate(() => { location.hash = 'bail-margottet'; render(); }); await p.waitForTimeout(250); t = txt(await p.locator('#app').innerText());
  ok('fiche : "La CAF a versé 300,00 € pour décembre. C\'est le montant de l\'aide ?"', /La CAF a versé\s*300,00 €\s*pour décembre 2026\. C'est le montant de l'aide \?/.test(t) && /Oui, 300,00 € par mois/.test(t));
  await p.evaluate(() => confirmerMontantCAF('margottet', '2026-12', 300)); await p.waitForTimeout(200);
  r = await p.evaluate(() => { const d = echeance(bail('margottet'), '2026-12'), j = echeance(bail('margottet'), '2027-01'); return { d: [d.caf.attendu, d.caf.reste, d.duLoc, d.reste, solde(d)], j: [j.caf.attendu, j.duLoc], aides: bail('margottet').caf.aides }; });
  ok(`aide confirmée 300 € dès décembre : décembre soldé (CAF 300 + tutelle 312), janvier 300 / 312 (${JSON.stringify(r)})`, r.d[0] === 300 && r.d[1] === 0 && r.d[2] === 312 && r.d[3] === 0 && r.d[4] && r.j[0] === 300 && r.j[1] === 312);
  const q = await p.evaluate(() => { quittance('margottet', '2026-12'); return document.getElementById('overlay').textContent; });
  ok('quittance de décembre : 612 €, "dont aide au logement versée par la CAF 300" et "reste payé par le locataire 312"', /Quittance de loyer/.test(q) && /612,00/.test(txt(q)) && /dont aide au logement versée par la CAF \(allocataire 0560811\)\s*300,00/.test(txt(q)) && /reste payé par le locataire \(via UDAF de la Manche\)\s*312,00/.test(txt(q)));
  await p.evaluate(() => fermerDoc());
  // trésorerie : la part CAF de janvier arrive en février
  r = await p.evaluate(() => { S.sci.soldeTreso = { montant: 1000, date: iso(TODAY) }; const T = tresorerie(); return T.mois.slice(0, 3).map(x => [x.m, x.caf]); });
  ok(`trésorerie : 300 € de CAF attendus en février (pour janvier) (${JSON.stringify(r)})`, r[1][0] === '2027-02' && r[1][1] === 300);
  await garder(p);
  // 05/03/2027 : la tutelle n'a payé ni janvier ni février (CAF payée) -> "Signaler l'impayé à la CAF"
  p = await page(2027, 3, 5);
  await p.evaluate(() => { S.paiements.push({ id: 'cj', bailId: 'margottet', mois: '2027-01', montant: 300, date: '2027-02-05', mode: 'caf' }, { id: 'cf', bailId: 'margottet', mois: '2027-02', montant: 300, date: '2027-03-04', mode: 'caf' }); save(); });
  r = await p.evaluate(() => { const T = taches(), s = T.find(t => t.key.startsWith('caf-imp-margottet')); return { s, dette: detteBail(bail('margottet')) }; });
  ok(`05/03 : 2 mois de la part tutelle impayés (624 €) → tâche urgente "Signaler l'impayé à la CAF"`, r.dette === 624 && r.s && r.s.prio === 'urgent' && /Signaler l'impayé à la CAF/.test(r.s.t));
  const sig = await p.evaluate(() => { signalerImpayeCAF('margottet'); return document.getElementById('overlay').textContent; });
  ok('courrier de signalement : allocataire 0560811, tiers 501 155491 0001, 624 €, janvier et février', /0560811/.test(sig) && /501 155491 0001/.test(sig) && /624,00/.test(txt(sig)) && /janvier 2027/.test(sig) && /février 2027/.test(sig));
  await p.evaluate(() => fermerDoc());
  // nouveau montant à partir de mars : 350 €, les mois passés ne bougent pas
  await p.evaluate(() => nouveauMontantCAF('margottet')); await p.waitForTimeout(200); await p.fill('#mform [name=montant]', '350'); await p.fill('#mform [name=depuis]', '2027-03');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  r = await p.evaluate(() => ['2026-12', '2027-02', '2027-03', '2027-04'].map(m => echeance(bail('margottet'), m).caf.attendu));
  ok(`nouveau montant 350 € dès mars : décembre et février restent à 300 (${r.join(', ')})`, r.join() === '300,300,350,350');
  // la CAF verse une fois à la tutelle (mois de transition) : tout est dû par la tutelle
  await p.evaluate(() => { bail('margottet').caf.auPayeur.push('2027-04'); save(); });
  r = await p.evaluate(() => { const e = echeance(bail('margottet'), '2027-04'); return [!!e.caf, e.reste, e.aidePayeur]; });
  ok('avril versé à la tutelle : pas de part CAF, 612 € dus par la tutelle', !r[0] && r[1] === 612 && r[2]);
  ok('aucune erreur', !errs.length); if (errs.length) console.log(errs);
  await p.close(); await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
