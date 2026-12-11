// Avant / après : compare la version publiée (dernier commit) et la version modifiée de l'appli
// sur une copie des vraies données d'un espace (GTP INVEST par défaut), à plusieurs dates.
// Rien n'est écrit dans la base ; la copie reste sur cette machine (dossier temporaire) et est effacée à la fin.
//   node tests/avant_apres.js                 -> GTP INVEST
//   node tests/avant_apres.js <id d'espace>    -> un autre espace (avec l'accord de son propriétaire)
// Différences attendues (nouveaux champs, nouvel écran) : à expliquer dans le compte rendu, jamais à ignorer.
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, execSync } = require('child_process');
const RACINE = path.join(__dirname, '..'), ESP = process.argv[2] || '1be09613-be2e-49f7-85ca-583ebecc723c';
if (!/^[0-9a-f-]{36}$/.test(ESP)) { console.log('Identifiant d\'espace pas valable'); process.exit(1); }
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const src = fs.readFileSync(__dirname + '/test4.js', 'utf8'), mcpBlock = src.split("FAKE = FAKE.replace(/const mcp = \\{[\\s\\S]*?\\};\\n/, `")[1].split("`);")[0];
FAKE = FAKE.replace(/const mcp = \{[\s\S]*?\};\n/, mcpBlock);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'avap-')), copie = path.join(tmp, 'donnees.json'), copieBq = path.join(tmp, 'banque.json'), AVANT = path.join(RACINE, '.avant_apres.html');
const py = `import os,json,urllib.request
q="select coll, doc_id, data from docs where espace_id='${ESP}'"
r=urllib.request.Request('https://api.supabase.com/v1/projects/bcfcrqmpeyaoovluvhhn/database/query',data=json.dumps({'query':q}).encode(),headers={'Authorization':'Bearer '+os.environ.get('SUPABASE_ACCESS_TOKEN','par-le-proxy'),'Content-Type':'application/json'})
open(${JSON.stringify(copie)},'w').write(urllib.request.urlopen(r).read().decode())
q="select tx_id, date, montant, libelle, source from banque where espace_id='${ESP}' order by date desc limit 2000"
r=urllib.request.Request('https://api.supabase.com/v1/projects/bcfcrqmpeyaoovluvhhn/database/query',data=json.dumps({'query':q}).encode(),headers={'Authorization':'Bearer '+os.environ.get('SUPABASE_ACCESS_TOKEN','par-le-proxy'),'Content-Type':'application/json'})
open(${JSON.stringify(copieBq)},'w').write(urllib.request.urlopen(r).read().decode())`;
const T0 = new Date(), dates = [0, 5, 15, 45].map(j => { const d = new Date(T0); d.setDate(d.getDate() + j); return [d.getFullYear(), d.getMonth(), d.getDate()]; });
async function capture(b, fichier, date, docs, bq) {
  const p = await b.newPage({ viewport: { width: 390, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date(...date, 10) }); await p.addInitScript(FAKE); await p.goto('file://' + fichier); await p.waitForTimeout(600);
  const r = await p.evaluate(async ([docs, bq]) => {
    S = blank(); S.sci = {}; docs.forEach(d => { if (d.coll === 'meta') Object.assign(S, d.data); else (S[d.coll] = S[d.coll] || []).push(d.data); }); S.sci.soldeTreso = S.sci.soldeTreso || { montant: 5000, date: iso(TODAY) }; save();
    // opérations de la banque (lecture seule, comme dans l'appli : la banque en direct est la référence si elle existe)
    if (bq.length) { const tous = bq.map(x => ({ ...x, montant: +x.montant, tx_id: String(x.tx_id), source: x.source || 'pennylane' })), src = tous.some(o => o.source === 'enablebanking') ? 'enablebanking' : 'pennylane';
      BANQUE = { etat: 'ok', principal: src, lien: { source: src }, comptes: [], comptesTous: [], opsTous: tous, ops: tous.filter(o => o.source === src) }; }
    const out = { ech: S.baux.map(b => echeancesBail(b, addM(CUR, 3)).map(e => [b.id, e.m, e.du, e.paye, e.reste, e.statut, e.retardJ])), dette: S.baux.map(b => [b.id, detteBail(b), JSON.stringify(planEtat(b))]),
      taches: taches().map(t => t.key + '|' + t.t + '|' + t.d + '|' + (t.acts || []).map(a => a[0] + a[1]).join(',')).sort(), quitt: S.baux.map(b => { const d = echeance(b, CUR) && docQuittance(b.id, CUR); return d ? d.html.replace(/<[^>]+>/g, ' ') : ''; }) };
    try { out.treso = JSON.stringify((tresorerie() || {}).mois); } catch (e) { out.treso = 'ERREUR ' + e.message; }
    try { out.connecteur = JSON.stringify(donneesConnecteur(), (k, v) => k === 'maj' ? undefined : v); } catch (e) { out.connecteur = 'ERREUR ' + e.message; }
    out.pages = {};
    for (const h of ['locataires', 'loyers', 'afaire', 'compta', ...S.baux.map(b => 'bail-' + b.id)]) { location.hash = h; render(); await new Promise(r => setTimeout(r, 150)); out.pages[h] = document.getElementById('app').innerText; }
    return out;
  }, [docs, bq]);
  await p.close(); return { r, errs };
}
(async () => {
  let diff = 0;
  try {
    execFileSync('python3', ['-c', py]);
    const docs = JSON.parse(fs.readFileSync(copie, 'utf8')); if (!Array.isArray(docs)) throw new Error('lecture de la base impossible');
    let bq = []; try { bq = JSON.parse(fs.readFileSync(copieBq, 'utf8')); if (!Array.isArray(bq)) bq = []; } catch (e) { bq = []; }
    fs.writeFileSync(AVANT, execSync('git show HEAD:index.html', { cwd: RACINE, maxBuffer: 1 << 26 }));
    console.log(`${docs.length} documents et ${bq.length} opérations de banque copiés (espace ${ESP.slice(0, 8)}…), comparaison à ${dates.length} dates`);
    const b = await chromium.launch();
    for (const dt of dates) {
      const k = `${dt[2]}/${dt[1] + 1}/${dt[0]}`, A = await capture(b, AVANT, dt, docs, bq), B = await capture(b, path.join(RACINE, 'index.html'), dt, docs, bq);
      for (const key of ['ech', 'dette', 'taches', 'quitt', 'treso', 'connecteur']) { const a = JSON.stringify(A.r[key]), c = JSON.stringify(B.r[key]); if (a !== c) { diff++; console.log(`✗ ${k} · ${key} différent\n   avant : ${a.slice(0, 400)}\n   après : ${c.slice(0, 400)}`); } }
      for (const h of Object.keys(B.r.pages)) if (A.r.pages[h] !== B.r.pages[h]) { diff++; const la = (A.r.pages[h] || '').split('\n'), lb = B.r.pages[h].split('\n'); console.log(`✗ ${k} · page #${h} différente`); lb.forEach((l, i) => { if (l !== la[i]) console.log(`   - ${la[i] ?? ''}\n   + ${l}`); }); }
      if (B.errs.length) { diff++; console.log(`✗ ${k} · erreurs dans la nouvelle version : ${B.errs.join(' | ')}`); }
      console.log(`  ${k} : vérifié`);
    }
    await b.close();
  } catch (e) { console.log('ÉCHEC', e.message); diff++; }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); fs.rmSync(AVANT, { force: true }); }
  console.log(diff ? `\n${diff} différence(s) : à expliquer avant de publier` : '\nAucune différence : rien ne change pour cet espace');
  process.exit(diff ? 1 : 0);
})();
