// Ouverture instantanée (copie gardée sur l'appareil) contre la vraie base Supabase, comptes de test uniquement
const { chromium } = require('playwright');
const menage = require('./menage');
const http = require('http'), fs = require('fs'), path = require('path');
const DIST = path.join(__dirname, '..', 'dist');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(8099);
const MDP = 'TestMotDePasse-2026!';
let ok = 0, ko = 0; const verif = (nom, c) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + nom); };
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } } : {});
  const errs = [];
  const nouvelle = async (vp) => { const ctx = await b.newContext({ viewport: vp, ignoreHTTPSErrors: true, serviceWorkers: 'block' }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.route('**/jspdf.umd.min.js', r => r.fulfill({ path: __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js', contentType: 'application/javascript' })); return p; };
  const A = await nouvelle({ width: 390, height: 844 });
  await A.goto('http://localhost:8099/'); await A.waitForTimeout(1500);
  await A.evaluate(async m => { const r = await SB.auth.signInWithPassword({ email: 'test-a@gestion-test.fr', password: m }); if (r.error) throw new Error(r.error.message); await apresConnexion(r.data.user); }, MDP);
  await A.waitForTimeout(800);
  // toujours un espace neuf (le compte de test peut en avoir d'autres, laissés par d'autres tests), supprimé à la fin
  await A.evaluate(() => { MODE = 'nouvel-espace'; render(); }); await A.fill('#esp_nom', 'SCI Test cache'); await A.click('#esp_btn'); await A.waitForTimeout(1500);
  const esp = menage(await A.evaluate(() => ESPACE)); // supprimé à la fin même si le test plante (tests/menage.js)
  // dates relatives au jour du test : entrée il y a 11 mois, suivie depuis le mois dernier (le loyer du mois dernier est attendu)
  const MP = await A.evaluate(() => addM(CUR, -1));
  await A.evaluate(MP => { S.biens.push({ id: 'c1', nom: 'Studio cache', type: 'Studio', meuble: 'vide' }); S.baux.push({ id: 'cl1', bienId: 'c1', nom: 'Léa Cache', typeBail: 'vide', dateEntree: addM(CUR, -11) + '-01', suiviDepuis: MP, loyerHC: '500', charges: '20', jourPaiement: '5' }); save(); render(); }, MP);
  await A.waitForTimeout(2500);
  verif('copie gardée sur l\'appareil', await A.evaluate(() => !!localStorage.getItem('gestion-sci-cache')));
  // Pendant que A est fermé, un changement arrive par le serveur (comme un associé) : loyer modifié + bien supprimé + paiement ajouté
  await A.evaluate(async ([id, MP]) => {
    await SB.from('docs').upsert({ espace_id: id, coll: 'paiements', doc_id: 'cp1', data: { id: 'cp1', bailId: 'cl1', mois: MP, montant: 520, date: MP + '-05', mode: 'virement' } });
    await SB.from('docs').upsert({ espace_id: id, coll: 'biens', doc_id: 'c2', data: { id: 'c2', nom: 'Garage', type: 'Garage' } });
  }, [esp, MP]);
  // Réouverture : les données doivent être là tout de suite, avant même la réponse du serveur
  await A.route('**/rest/v1/docs*', async r => { await new Promise(x => setTimeout(x, 2500)); r.continue(); });
  await A.reload(); await A.waitForTimeout(400);
  const vite = await A.evaluate(() => [MODE, S.baux.length, document.querySelector('#app').innerText.includes('Léa')]);
  verif('ouverture instantanée (avant la réponse du serveur) : ' + JSON.stringify(vite), vite[0] === 'partage' && vite[1] === 1 && vite[2]);
  await A.waitForTimeout(4500);
  const apres = await A.evaluate(() => [S.paiements.length, S.biens.map(x => x.nom).sort().join(','), APERCU]);
  verif('mise à jour en arrière-plan : ' + JSON.stringify(apres), apres[0] === 1 && apres[1] === 'Garage,Studio cache' && apres[2] === false);
  // Suppression faite ailleurs : disparaît à la réouverture suivante
  await A.unroute('**/rest/v1/docs*');
  await A.evaluate(async id => { await SB.from('docs').delete().match({ espace_id: id, coll: 'biens', doc_id: 'c2' }); }, esp);
  await A.waitForTimeout(3000); await A.reload(); await A.waitForTimeout(3000);
  verif('suppression faite ailleurs reprise', await A.evaluate(() => S.biens.map(x => x.nom).join(',')) === 'Studio cache');
  // Une modification faite pendant la mise à jour n'est pas écrasée
  await A.route('**/rest/v1/docs?select*', async r => { await new Promise(x => setTimeout(x, 2500)); r.continue(); });
  await A.reload(); await A.waitForTimeout(400);
  await A.evaluate(() => { bail('cl1').loyerHC = '555'; save(); });
  await A.waitForTimeout(5000); await A.unroute('**/rest/v1/docs?select*');
  verif('modif faite pendant la mise à jour gardée', await A.evaluate(() => bail('cl1').loyerHC) === '555');
  await A.reload(); await A.waitForTimeout(3000);
  verif('modif bien enregistrée en ligne', await A.evaluate(async id => (await SB.from('docs').select('data').match({ espace_id: id, coll: 'baux', doc_id: 'cl1' }).single()).data.data.loyerHC, esp) === '555');
  // Hors connexion : on voit quand même ses données
  await A.route('**/*.supabase.co/**', r => r.abort());
  await A.reload(); await A.waitForTimeout(2500);
  const hors = await A.evaluate(() => [MODE, S.baux.length, document.querySelector('#app').innerText.includes('Léa')]);
  verif('hors connexion : données visibles ' + JSON.stringify(hors), hors[0] === 'partage' && hors[1] === 1 && hors[2]);
  await A.unroute('**/*.supabase.co/**'); await A.reload(); await A.waitForTimeout(2500);
  // Ne rien perdre : modif faite sans réseau, appli fermée puis rouverte, ni perdue ni écrasée, puis envoyée au retour du réseau
  await A.route('**/rest/v1/docs**', r => r.abort());
  await A.evaluate(() => { bail('cl1').loyerHC = '777'; save(); }); await A.waitForTimeout(2500);
  verif('hors réseau : modif gardée dans la file', await A.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gestion-sci-file-' + ESPACE) || '{}')).includes('baux/cl1')));
  verif('badge "1 modif en attente"', await A.evaluate(() => /1 modif en attente/.test(document.getElementById('brandSub').innerText)));
  await A.route('**/*.supabase.co/**', r => r.abort());
  await A.reload(); await A.waitForTimeout(2500);  // appli fermée puis rouverte, toujours sans réseau
  verif('rouverte sans réseau : modif toujours là (777)', await A.evaluate(() => bail('cl1') && bail('cl1').loyerHC) === '777');
  await A.unroute('**/*.supabase.co/**'); await A.unroute('**/rest/v1/docs**');
  // pendant ce temps, la version en ligne est toujours l'ancienne (555) : à l'ouverture, elle ne doit pas écraser la modif
  await A.reload(); await A.waitForTimeout(4000);
  verif('rouverte avec réseau : pas écrasée par la version en ligne', await A.evaluate(() => bail('cl1').loyerHC) === '777');
  verif('modif partie toute seule (en ligne : 777)', await A.evaluate(async id => (await SB.from('docs').select('data').match({ espace_id: id, coll: 'baux', doc_id: 'cl1' }).single()).data.data.loyerHC, esp) === '777');
  verif('file vide et badge parti', await A.evaluate(() => !localStorage.getItem('gestion-sci-file-' + ESPACE) && !/en attente/.test(document.getElementById('brandSub').innerText)));
  // retour du réseau sans recharger (événement online)
  await A.route('**/rest/v1/docs**', r => r.abort());
  await A.evaluate(() => { bail('cl1').loyerHC = '888'; save(); }); await A.waitForTimeout(2000);
  await A.unroute('**/rest/v1/docs**');
  await A.evaluate(() => dispatchEvent(new Event('online'))); await A.waitForTimeout(3500);
  verif('retour du réseau : modif envoyée sans recharger', await A.evaluate(async id => (await SB.from('docs').select('data').match({ espace_id: id, coll: 'baux', doc_id: 'cl1' }).single()).data.data.loyerHC, esp) === '888' && await A.evaluate(() => !localStorage.getItem('gestion-sci-file-' + ESPACE)));
  // Connexion de plus d'une heure (le serveur doit la renouveler) : les données s'affichent tout de suite, sans attendre
  const perimer = () => A.evaluate(() => { const k = 'gestion-sci-auth', x = JSON.parse(localStorage.getItem(k)); x.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem(k, JSON.stringify(x)); });
  await A.route('**/auth/v1/token*', async r => { await new Promise(x => setTimeout(x, 2500)); r.continue(); });
  await perimer(); await A.reload(); await A.waitForTimeout(500);
  const exp = await A.evaluate(() => [MODE, document.querySelector('#app').innerText.includes('Léa')]);
  verif('connexion à renouveler : données tout de suite (avant la réponse du serveur) ' + JSON.stringify(exp), exp[0] === 'partage' && exp[1]);
  await A.waitForTimeout(4000); await A.unroute('**/auth/v1/token*');
  verif('connexion renouvelée, mise à jour faite', await A.evaluate(() => MODE === 'partage' && !APERCU && !!SB_USER));
  // … et sans réseau : avant, écran "Chargement" jusqu'à 30 s puis écran de connexion
  await perimer(); await A.route('**/*.supabase.co/**', r => r.abort('internetdisconnected'));
  await A.reload(); await A.waitForTimeout(1200);
  const exp2 = await A.evaluate(() => [MODE, document.querySelector('#app').innerText.includes('Léa')]);
  verif('connexion à renouveler, sans réseau : données visibles ' + JSON.stringify(exp2), exp2[0] === 'partage' && exp2[1]);
  await A.unroute('**/*.supabase.co/**'); await A.reload(); await A.waitForTimeout(3500);
  verif('réseau revenu : connexion renouvelée', await A.evaluate(() => MODE === 'partage' && !!SB_USER && !APERCU));
  // Nettoyage puis déconnexion : la copie est effacée
  await A.evaluate(async id => { await SB.from('espaces').delete().eq('id', id); }, esp);
  await A.evaluate(() => SB.auth.signOut()); await A.waitForTimeout(1500);
  verif('déconnexion : copie effacée', await A.evaluate(() => !localStorage.getItem('gestion-sci-cache') && !localStorage.getItem('gestion-sci-v1')));
  await A.reload(); await A.waitForTimeout(1500);
  verif('déconnexion : écran de connexion', await A.evaluate(() => MODE) === 'connexion');
  console.log('ERREURS', errs.filter(e => !/Failed to load resource|ERR_FAILED|fetch/i.test(e)));
  console.log(`${ok}/${ok + ko}`);
  await b.close(); srv.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
