// Ordures ménagères : "je ne la demande jamais à ce locataire" (case sur le bail) et bail mobilité (jamais à part) — téléphone 390 × 844
const { chromium } = require('playwright');
const fs = require('fs');
const out = __dirname + '/shots121';
fs.mkdirSync(out, { recursive: true });
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const ok = [], ko = [];
const check = (c, msg) => (c ? ok : ko).push(msg);
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [name, scheme] of [['m', 'light'], ['md', 'dark']]) {
    const vp = { width: 390, height: 844 };
    const p = await b.newPage({ viewport: vp, colorScheme: scheme });
    p.on('pageerror', e => errs.push(name + ':' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(name + ':' + m.text()));
    await p.addInitScript(FAKE);
    await p.route('**/jspdf.umd.min.js', r => r.fulfill({ path: __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js', contentType: 'application/javascript' }));
    await p.goto('file://' + require('path').join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
    await p.evaluate(() => { S = demo(); save(); render(); }); await p.waitForTimeout(300);
    const shot = async (n, full = false) => { await p.waitForTimeout(250); await p.screenshot({ path: `${out}/${name}-${n}.png`, fullPage: full }); const sw = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.modal')].map(m => m.scrollWidth - m.clientWidth + 390))); if (sw > vp.width) errs.push(`${name}-${n} overflow ${sw}`); };
    // L'état d'un bail vis-à-vis des ordures ménagères, partout où l'appli en parle
    const etat = (x) => p.evaluate(x => { const t = S.taxes.find(y => y.id === x.t), b = bail(x.b), an = t.annee;
      return { tache: taches().some(k => k.key === 'teom-' + x.t + x.b), point: etapesPoint().some(s => s.type === 'teom' && s.bailId === x.b),
        accueil: taches().filter(k => k.key.startsWith('teom-')).some(k => k.bailId === x.b),
        regul: calculRegul(b, an).lignes.some(l => /ordures/i.test(l.l)), motifTeom: (() => { avenant(x.b); const r = [...document.querySelectorAll('#f_motif option')].some(o => o.value === 'teom'); closeOverlay(); return r; })(),
        sansTeom: b.sansTeom || null }; }, x);

    // 0. Départ : une taxe 2026 avec une part pour un locataire → tâche "à récupérer"
    const tx = await p.evaluate(() => { const t = S.taxes[0]; const pt = t.parts.find(x => x.montant > 0); const b = bail(pt.bailId); b.chargesMode = 'provision'; save(); return { t: t.id, b: pt.bailId, annee: t.annee, bien: t.bienId }; });
    let e = await etat(tx);
    check(e.tache && e.point && e.regul && e.motifTeom, name + ' : au départ, tâche + Faire le point + ligne dans la régularisation + avenant possible ' + JSON.stringify(e));

    // 1. Écran "Que faire ?" : "Je ne la demande jamais à …"
    await p.evaluate(x => teomChoix(x.t, x.b), tx); await p.waitForTimeout(150);
    check(await p.isVisible('input[name=choix][value=jamais]'), name + ' : le choix "jamais" est proposé à côté de "pas cette année"');
    await p.check('input[name=choix][value=jamais]'); await p.waitForTimeout(100);
    check(await p.isHidden('#tqMensChoix'), name + ' : la mensualisation disparaît quand on choisit "jamais"');
    await shot('1-teom-choix-jamais');
    await p.click('#mform button.primary'); await p.waitForTimeout(300);
    e = await etat(tx);
    check(!!e.sansTeom && !e.tache && !e.point && !e.accueil, name + ' : plus de tâche, ni dans Faire le point, ni sur l\'accueil ' + JSON.stringify(e));
    check(!e.regul, name + ' : la régularisation des charges ne compte plus la taxe');
    check(!e.motifTeom, name + ' : l\'avenant "ordures ménagères chaque mois" n\'est plus proposé');
    check(await p.evaluate(x => !document.getElementById('app').innerText.includes('Ordures ménagères à récupérer'), tx), name + ' : la page ne parle plus de la récupérer');
    // la fiche le rappelle, avec un bouton pour revenir en arrière
    await p.evaluate(x => location.hash = 'bail-' + x.b, tx); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelectorAll('#app details').forEach(d => d.open = true)); await shot('2-fiche-jamais', true);
    check(await p.evaluate(() => /jamais demandées/.test(document.getElementById('app').innerText)), name + ' : la fiche dit "jamais demandées"');
    await p.click('text=Les lui demander à nouveau'); await p.waitForTimeout(300);
    e = await etat(tx);
    check(!e.sansTeom && e.tache && e.regul, name + ' : réversible depuis la fiche (la tâche revient) ' + JSON.stringify(e));

    // 2. Même chose par le formulaire du bail (Modifier)
    await p.evaluate(x => editBail(x.b), tx); await p.waitForTimeout(200);
    check(await p.isVisible('input[name=sansTeom]'), name + ' : la case est dans le formulaire du bail');
    await p.check('input[name=sansTeom]'); await shot('3-form-bail');
    await p.click('#mform button.primary'); await p.waitForTimeout(300);
    e = await etat(tx); check(!!e.sansTeom && !e.tache, name + ' : cochée dans le formulaire → plus de tâche');
    await p.evaluate(x => editBail(x.b), tx); await p.waitForTimeout(200);
    check(await p.isChecked('input[name=sansTeom]'), name + ' : la case reste cochée à la réouverture');
    await p.uncheck('input[name=sansTeom]'); await p.click('#mform button.primary'); await p.waitForTimeout(300);
    e = await etat(tx); check(!e.sansTeom && e.tache && !('sansTeom' in await p.evaluate(x => bail(x.b), tx)), name + ' : décochée → la tâche revient, plus de champ sur le bail');

    // 3. "Pas cette année" : n'est plus perdu si on ressaisit la taxe, et ne part plus dans la régularisation
    await p.evaluate(x => { const t = S.taxes.find(y => y.id === x.t); t.parts.find(y => y.bailId === x.b).renonce = iso(TODAY); enregistrerTaxe(t.bienId, t.annee, t.total, t.teom); save(); }, tx);
    e = await etat(tx); check(!e.tache && !e.regul && await p.evaluate(x => !!S.taxes.find(y => y.id === x.t).parts.find(y => y.bailId === x.b).renonce, tx), name + ' : "pas cette année" gardé après une nouvelle saisie, pas dans la régularisation');
    await p.evaluate(x => { const t = S.taxes.find(y => y.id === x.t); delete t.parts.find(y => y.bailId === x.b).renonce; save(); }, tx);

    // 4. Bail mobilité : jamais proposée, même sans la case
    await p.evaluate(x => { const b = bail(x.b); b.typeBail = 'mobilite'; b.chargesMode = 'forfait'; save(); render(); }, tx);
    e = await etat(tx);
    check(!e.tache && !e.point && !e.regul && !e.motifTeom && !e.sansTeom, name + ' : bail mobilité → ni tâche, ni demande, ni mensualisation ' + JSON.stringify(e));
    await p.evaluate(x => teomChoix(x.t, x.b), tx); await p.waitForTimeout(150);
    check(await p.evaluate(() => document.getElementById('overlay').hidden || !document.querySelector('#overlay input[name=choix]')), name + ' : "Que faire ?" ne s\'ouvre pas pour un bail mobilité');
    await p.evaluate(x => taxeFonciere(x.bien, x.annee), tx); await p.waitForTimeout(250);
    const calc = await p.textContent('#teomCalc');
    check(/Bail mobilité : pas récupérable/.test(calc) && /À la charge de la SCI/.test(calc), name + ' : la saisie de la taxe le dit en une phrase (' + calc.replace(/\s+/g, ' ').trim().slice(0, 120) + ')');
    await shot('4-saisie-taxe-mobilite');
    await p.evaluate(() => closeOverlay());
    await p.evaluate(x => editBail(x.b), tx); await p.waitForTimeout(200);
    check(await p.isHidden('input[name=sansTeom]'), name + ' : pas de case en bail mobilité (inutile)');
    await p.selectOption('#f_typeBail', 'meuble'); await p.waitForTimeout(100);
    check(await p.isVisible('input[name=sansTeom]'), name + ' : la case réapparaît si on change le type de bail');
    await p.evaluate(() => closeOverlay());
    check(await p.evaluate(x => { const b = bail(x.b); b.dateSortie = iso(addDays(TODAY, 20)); const r = teomDepart(b); delete b.dateSortie; return r === null; }, tx), name + ' : pas d\'étape "ordures ménagères" au départ d\'un bail mobilité');

    // 5. Cas réel GTP 2026 : Emma (mobilité) et Sofiane (meublé, jamais) ne paient pas, Antoine paie 98 € le 03/12
    const g = await p.evaluate(() => { const bi = S.biens[0], an = TODAY.getFullYear(), d0 = an + '-01-01';
      S.baux = S.baux.filter(x => x.bienId !== bi.id); S.taxes = []; S.depenses = S.depenses.filter(d => !d.taxeId);
      const mk = (nom, type, extra) => { const x = { id: uid(), bienId: bi.id, nom, typeBail: type, dateEntree: d0, suiviDepuis: CUR, loyerHC: 500, charges: 30, chargesMode: type === 'mobilite' ? 'forfait' : 'provision', jourPaiement: 5, revisable: true, revisions: [], ...extra }; S.baux.push(x); return x; };
      const emma = mk('Emma TEST', 'mobilite', { dateSortie: an + '-04-30' }), sof = mk('Sofiane TEST', 'meuble', { dateEntree: an + '-05-01', dateSortie: an + '-08-31', sansTeom: an + '-12-01' }), ant = mk('Antoine TEST', 'vide', { dateEntree: an + '-09-01' });
      enregistrerTaxe(bi.id, an, 900, 294); const t = taxeDe(bi.id, an); t.parts.find(x => x.bailId === ant.id).payeLe = an + '-12-03'; save(); render();
      const recettes = (S.taxes || []).reduce((s, tx) => s + tx.parts.filter(q => q.payeLe).reduce((a, q) => a + q.montant, 0), 0);
      return { taches: taches().filter(k => k.key.startsWith('teom-')).length, point: etapesPoint().filter(s => s.type === 'teom').length, recettes, ant: t.parts.find(x => x.bailId === ant.id).montant,
        regul: [emma, sof, ant].map(b => calculRegul(b, an).lignes.filter(l => /ordures/i.test(l.l)).length), bien: bi.id, an }; });
    check(g.taches === 0 && g.point === 0, name + ' : GTP-like : aucune tâche ordures ménagères (Emma mobilité, Sofiane jamais, Antoine payé) ' + JSON.stringify(g));
    check(g.recettes === g.ant && g.regul.every(n => n === 0), name + ` : seule la part d'Antoine (${g.ant} €) est une recette, rien à régulariser`);
    await p.evaluate(x => taxeFonciere(x.bien, x.an), g); await p.waitForTimeout(250); await shot('5-saisie-gtp');
    const c2 = await p.textContent('#teomCalc');
    check(/Bail mobilité : pas récupérable/.test(c2) && /Jamais demandée à ce locataire/.test(c2), name + ' : saisie : Emma "Bail mobilité", Sofiane "Jamais demandée"');
    await p.evaluate(() => closeOverlay());
    await p.evaluate(() => location.hash = 'accueil'); await shot('6-accueil', true);
    check(await p.evaluate(() => !document.getElementById('app').innerText.includes('Ordures ménagères à récupérer')), name + ' : rien sur l\'accueil');
  }
  console.log('OK', ok.length); ok.forEach(x => console.log('  ✓', x));
  console.log('KO', ko.length); ko.forEach(x => console.log('  ✗', x));
  console.log('ERRORS', errs);
  await b.close();
  process.exit(ko.length || errs.length ? 1 : 0);
})();
