// Vérifie la version FABRIQUÉE (dist/index.html, celle qui part en ligne) : elle doit démarrer sans erreur.
// Lancé par deploy.sh avant la publication : si ça échoue, rien n'est publié.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'index.html')); await p.waitForTimeout(800);
  const ok = await p.evaluate(() => typeof render === 'function' && typeof save === 'function' && typeof taches === 'function');
  const graves = errs.filter(m => /SyntaxError|Unexpected|is not defined|Invalid or unexpected/i.test(m));
  await b.close();
  if (!ok || graves.length) { console.log('❌ La version fabriquée ne démarre pas :', graves.join(' | ') || 'fonctions de base absentes'); process.exit(1); }
  console.log('✅ Version fabriquée : démarre sans erreur');
})().catch(e => { console.log('❌', e.message); process.exit(1); });
