// Lexique pour débutant : "?" sur PNO (fiche logement), Dépôt de garantie / Provision / IRL (formulaire du bail),
// Déclaration d'occupation (À faire) ; la liste des révisions est repliée dans la fiche du locataire. Mode local, données d'exemple.
const { chromium } = require('playwright'); const path = require('path');
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); await p.route(/^https?:\/\//, r => r.abort());
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { S = demo(); const b = S.baux[0]; b.revisions = [{ depuis: addM(CUR, -12), date: addM(CUR, -12) + '-01', loyerHC: 550, charges: 40, trimestre: 'T2 2025', irlNouveau: 145.1 }]; save(); render(); });
  const cqDe = sel => p.evaluate(s => [...document.querySelectorAll(s + ' .cq')].map(x => x.getAttribute('onclick').match(/cestQuoi\('([^']+)'/)[1]), sel);
  // fiche logement : PNO
  await p.evaluate(() => { location.hash = 'bien-' + S.biens[0].id; render(); }); await p.waitForTimeout(200);
  t((await cqDe('#app')).includes('pno'), 'fiche logement : "?" à côté de "Assurance PNO"');
  // fiche locataire : révisions repliées
  await p.evaluate(() => { location.hash = 'bail-' + S.baux[0].id; view.ficheOuverte = S.baux[0].id; render(); }); await p.waitForTimeout(200);
  const rev = await p.evaluate(() => { const s = [...document.querySelectorAll('details > summary')].find(x => /Révisions et avenants \(1\)/.test(x.textContent)), d = s && s.parentNode; return d ? { ouvert: d.open, courrier: !!d.querySelector('button[onclick^="docRevisionOpen"]') } : null; });
  t(rev && !rev.ouvert && rev.courrier, 'fiche locataire : "Révisions et avenants (1)" replié, le courrier est dedans');
  t((await cqDe('#app')).includes('depot'), 'fiche locataire : "?" sur le dépôt de garantie');
  // formulaire du bail
  await p.evaluate(() => editBail(S.baux[0].id)); await p.waitForTimeout(300);
  const f = await cqDe('#overlay');
  t(['depot', 'provision', 'irl'].every(k => f.includes(k)), 'formulaire du bail : "?" sur Dépôt de garantie, Charges (provision), Trimestre de l\'indice : ' + f.join(','));
  await p.locator('#overlay label:has(#f_depot) .cq').click(); await p.waitForTimeout(200);
  t(/Dépôt de garantie/.test(await p.locator('#bulle').innerText()) && await p.evaluate(() => document.activeElement.id !== 'f_depot'), 'appui sur "?" : l\'explication s\'ouvre (le champ ne prend pas la main)');
  // À faire : déclaration d'occupation
  const g = await p.evaluate(() => { const x = taches().find(t => /occupation|occupants/.test(t.t)); return x ? /cestQuoi\('gmbi'\)/.test(x.d) : 'absente'; });
  t(g === true || g === 'absente', 'À faire : "?" sur la déclaration d\'occupation (' + g + ')');
  const gm = await p.evaluate(() => { const L = LEXIQUE.gmbi; return !!L && /Déclaration d'occupation/.test(L[0]); });
  t(gm, 'lexique : "Déclaration d\'occupation" expliquée');
  t(!errs.length, 'aucune erreur ' + errs.join(' | '));
  console.log(`\n${ok} OK, ${ko} KO`); await b.close(); process.exit(ko ? 1 : 0);
})();
