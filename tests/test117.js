// Amortissements d'une SCI à l'IS (mode local : calculs à la main, reprise du comptable, travaux, résultat, FEC, écrans) + prêts et amortissements enregistrés en ligne (compte de test réel).
const { chromium, devices } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http'), { execSync } = require('child_process');
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const DIST = path.join(__dirname, '..', 'dist');
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'application/javascript' : 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(8096);
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date(2026, 10, 30, 10) });
  await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => { S = demo(); S.sci.forme = 'sci'; S.sci.regime = 'IR'; S.sci.nom = 'SCI Les Tests'; S.immos = []; S.depenses = S.depenses.filter(d => d.categorie !== "Travaux d'amélioration"); save(); render(); });
  ok('SCI à l\'IR : pas de carte ni de tâche amortissements', await p.evaluate(() => sectionAmort(2026) === '' && !taches().some(t => t.key === 'amort-depart')));
  await p.evaluate(() => { S.sci.regime = 'IS'; save(); render(); });
  ok('SCI à l\'IS sans amortissements : tâche "Commencer"', await p.evaluate(() => { const t = taches().find(t => t.key === 'amort-depart'); return !!t && t.acts[0][1] === 'ouvrirAmort()'; }));
  await p.evaluate(() => ouvrirAmort()); await p.waitForTimeout(500);
  let txt = await p.locator('#app').innerText();
  ok('Compta › Comptable : carte avec "Repartir du tableau du comptable" et "Calculer depuis le prix d\'achat"', /Repartir du tableau du comptable/.test(txt) && /Calculer depuis le prix d'achat/.test(txt));
  // depuis le prix d'achat : 200 000 € le 01/07/2020, terrain 15 %
  const bid = await p.evaluate(() => biensImmo()[0].id);
  await p.evaluate(id => amortDepuisAchat(id), bid); await p.waitForTimeout(250);
  await p.fill('#mform [name=prix]', '200000'); await p.fill('#mform [name=date]', '2020-07-01');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(500);
  const r1 = await p.evaluate(id => { const L = S.immos.filter(x => x.bienId === id); return { n: L.length, terrain: L.find(x => x.nature === 'terrain').valeur, tot: L.reduce((s, x) => s + x.valeur, 0), d20: r2(L.reduce((s, l) => s + dotImmo(l, 2020), 0)), d26: r2(L.reduce((s, l) => s + dotImmo(l, 2026), 0)), d30: r2(L.reduce((s, l) => s + dotImmo(l, 2030), 0)), d31: r2(L.reduce((s, l) => s + dotImmo(l, 2031), 0)) }; }, bid);
  ok(`prix d'achat : 5 lignes, terrain 30 000, total 200 000 (${JSON.stringify(r1)})`, r1.n === 5 && r1.terrain === 30000 && r1.tot === 200000);
  ok('dotation par an 6 035 € (2 040 + 1 020 + 1 275 + 1 700), moitié en 2020 (achat le 1er juillet)', r1.d26 === 6035 && r1.d20 === 3017.5);
  ok('agencements finis mi-2030 : 5 185 € en 2030, 4 335 € en 2031', r1.d30 === 5185 && r1.d31 === 4335);
  ok('2e essai sur le même bien : refusé (pas de doublon)', await p.evaluate(id => { const n = S.immos.length; amortDepuisAchat(id); document.getElementById('mform').requestSubmit(); return S.immos.length === n; }, bid));
  await p.evaluate(() => closeOverlay());
  // reprise du comptable au 31/12/2025
  await p.evaluate(() => repriseComptable()); await p.waitForTimeout(250);
  await p.fill('#mform [name=an]', '2025'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(500);
  ok('reprise : la 1re ligne s\'ouvre toute seule avec "Déjà amorti au 31/12/2025"', await p.evaluate(() => S.sci.repriseAmort === 2025 && /Déjà amorti au 31\/12\/2025/.test(document.getElementById('overlay').textContent)));
  await p.fill('#mform [name=libelle]', 'Immeuble rue du Test'); await p.fill('#mform [name=valeur]', '100000'); await p.fill('#mform [name=date]', '2010-01-01'); await p.fill('#mform [name=duree]', '50'); await p.fill('#mform [name=cumul]', '32000');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(500);
  ok('après la ligne : bouton "+ Ligne suivante"', /Ligne suivante/.test(await p.evaluate(() => document.body.innerText)));
  const r2_ = await p.evaluate(() => { const l = S.immos.find(x => x.libelle === 'Immeuble rue du Test'); return { c: l.cumul, au: l.cumulAu, d26: dotImmo(l, 2026), cum26: r2(cumulImmo(l, 2026)) }; });
  ok('ligne reprise : 32 000 déjà amortis → 2 000 en 2026, 34 000 au 31/12/2026', r2_.c === 32000 && r2_.au === 2025 && r2_.d26 === 2000 && r2_.cum26 === 34000);
  const r3 = await p.evaluate(() => { const l = { valeur: 10000, duree: 10, date: '2016-03-01', cumul: 9500, cumulAu: 2025 }; return [dotImmo(l, 2026), dotImmo(l, 2027)]; });
  ok('ligne presque finie (9 500 sur 10 000) : 500 en 2026, puis 0', r3[0] === 500 && r3[1] === 0);
  // travaux d'amélioration saisis en dépense en 2026 : ligne toute seule, 10 ans, au prorata
  const r4 = await p.evaluate(id => { const avIR = (S.sci.regime = 'IR', resultatAnnee(2026)); S.sci.regime = 'IS';
    S.depenses.push({ id: 'trv1', date: '2026-07-01', montant: 12000, categorie: "Travaux d'amélioration", libelle: 'Isolation des combles', bienId: id }); save();
    const l = immos().find(x => x.depId === 'trv1'), resIR = (S.sci.regime = 'IR', resultatAnnee(2026)); S.sci.regime = 'IS';
    return { auto: !!l && l.auto, d: l && dotImmo(l, 2026), dot: dotationsAnnee(2026), resIR, resIS: resultatAnnee(2026), avIR }; }, bid);
  ok(`travaux de 12 000 € le 01/07/2026 : ligne automatique, 600 € en 2026 (${r4.d})`, r4.auto && r4.d === 600);
  ok(`dotations 2026 : 6 035 + 2 000 + 600 = 8 635 (${r4.dot})`, r4.dot === 8635);
  ok(`résultat IS = résultat sans les travaux (+12 000) moins les dotations (${r4.resIS} = ${r4.resIR} + 12000 - 8635)`, Math.abs(r4.resIS - (r4.resIR + 12000 - 8635)) < 0.01);
  const fec = await p.evaluate(() => contenuFEC(2026).texte);
  const l6811 = fec.split('\r\n').filter(l => l.split('\t')[4] === '6811'), totFec = l6811.reduce((s, l) => s + +l.split('\t')[11].replace(',', '.'), 0);
  ok(`FEC 2026 : dotations au 31/12 en 6811 = 8 635 (${l6811.length} lignes, ${totFec})`, Math.abs(totFec - 8635) < 0.01 && l6811.every(l => l.split('\t')[3] === '20261231') && /\t28131\t/.test(fec) && /\t28135\t/.test(fec));
  // écran
  await p.evaluate(() => { view.amortOuvert = true; render(); }); await p.waitForTimeout(300);
  txt = (await p.locator('#amort').innerText()).replace(/[  ]/g, ' ');
  ok('carte : "Déduit en 2026 : 8 635,00", ligne des travaux "vient de tes dépenses", résultat après amortissements', /Déduit en 2026 : 8 635,00/.test(txt) && /vient de tes dépenses/.test(txt) && /après amortissements/.test(txt) && /Repris du tableau du comptable au 31\/12\/2025/.test(txt));
  // modifier la durée d'une ligne automatique : elle devient une ligne enregistrée, sans doublon
  await p.evaluate(() => editImmo('deptrv1')); await p.waitForTimeout(250); await p.fill('#mform [name=duree]', '15'); await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(400);
  ok('travaux passés à 15 ans : 400 € en 2026, une seule ligne', await p.evaluate(() => { const L = immos().filter(x => x.depId === 'trv1'); return L.length === 1 && !L[0].auto && dotImmo(L[0], 2026) === 400; }));
  await p.evaluate(() => tableauAmort(2026)); await p.waitForTimeout(400);
  const doc = await p.evaluate(() => document.getElementById('overlay').textContent.replace(/[  ]/g, ' '));
  ok('tableau complet : en-têtes, total des dotations 8 435,00', /Tableau des amortissements 2026/.test(doc) && /Dotation 2026/.test(doc) && /8 435,00/.test(doc));
  await p.evaluate(() => fermerDoc());
  ok('nom propre : pas de carte', await p.evaluate(() => { S.sci.forme = 'perso'; const r = sectionAmort(2026) === ''; S.sci.forme = 'sci'; return r; }));
  ok('aucune erreur (mode local)', !errs.length); if (errs.length) console.log(errs);
  // en ligne : un prêt et une ligne d'amortissement sont bien enregistrés sur le serveur (ils étaient refusés avant le 30/11)
  const ctx = await b.newContext({ ...devices['iPhone 13'], ignoreHTTPSErrors: true, serviceWorkers: 'block' }), q = await ctx.newPage(); await q.route(/accounts\.google\.com\/gsi/, r => r.abort());
  await q.goto('http://localhost:8096/'); await q.waitForTimeout(1200);
  await q.evaluate(async () => { const r = await SB.auth.signInWithPassword({ email: 'test-a@gestion-test.fr', password: 'TestMotDePasse-2026!' }); await apresConnexion(r.data.user); }); await q.waitForTimeout(2500);
  const esp = await q.evaluate(() => ESPACE);
  if (!esp) { ok('compte de test : espace ouvert', false); } else {
    await q.evaluate(() => { S.prets = S.prets || []; S.immos = S.immos || []; S.prets.push({ id: 'test117p', banque: 'Banque test117', bienId: '', montant: 50000, taux: 3, duree: 120, premiere: '2026-01-05', assurance: 0, differe: 0, differeType: 'partiel' }); S.immos.push({ id: 'test117i', bienId: '', nature: 'travaux', libelle: 'Test117', valeur: 1000, date: '2026-01-01', duree: 10 }); save(); }); await q.waitForTimeout(3500);
    const lignes = JSON.parse(execSync(`python3 ${__dirname}/sql.py "select coll from docs where espace_id = '${esp}' and doc_id in ('test117p','test117i') order by coll"`).toString());
    ok(`en ligne : le prêt et la ligne d'amortissement sont enregistrés (${lignes.map(l => l.coll).join(', ')})`, lignes.length === 2);
    const file = await q.evaluate(() => Object.keys(lireFile()).length);
    ok('plus rien en attente sur le téléphone', file === 0);
    execSync(`python3 ${__dirname}/sql.py "delete from docs where espace_id = '${esp}' and doc_id in ('test117p','test117i')"`);
  }
  await b.close(); srv.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
