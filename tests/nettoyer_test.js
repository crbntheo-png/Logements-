// Nettoie les espaces laissés par des tests interrompus, sur les comptes de test (@gestion-test.fr) SEULEMENT.
//   node tests/nettoyer_test.js              → liste ce qui serait supprimé (rien n'est touché)
//   node tests/nettoyer_test.js --supprimer  → liste, puis supprime
// Un espace n'est supprimé que si TOUT est vrai :
//   - son propriétaire a une adresse @gestion-test.fr, et AUCUN de ses membres n'a une autre adresse (aucun vrai utilisateur dedans) ;
//   - son nom commence par "Test " ou est un nom créé par un test (lu dans tests/*.js : #esp_nom, creer_espace) ;
//   - il a été créé il y a plus d'une heure (un test en cours n'est pas touché).
// La suppression refait les mêmes vérifications dans la requête elle-même (rien d'autre ne peut partir).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
// même appel que tests/sql.py (jeton ajouté par l'environnement cloud ou lu dans .env), mais sans couper la réponse
const PY = `import os,json,sys,urllib.request
r=urllib.request.Request('https://api.supabase.com/v1/projects/bcfcrqmpeyaoovluvhhn/database/query',data=json.dumps({'query':sys.argv[1]}).encode(),headers={'Authorization':'Bearer '+os.environ.get('SUPABASE_ACCESS_TOKEN','par-le-proxy'),'Content-Type':'application/json'})
try: print(urllib.request.urlopen(r).read().decode())
except urllib.error.HTTPError as e: print('ERR',e.code,e.read().decode()[:2000])`;
const sql = q => { const out = execFileSync('python3', ['-c', PY, q], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim(); if (/^ERR/.test(out)) throw new Error(out); return JSON.parse(out || '[]'); };

// noms d'espaces créés par les tests
const noms = new Set();
for (const f of fs.readdirSync(__dirname).filter(f => /\.js$/.test(f) && f !== 'nettoyer_test.js')) {
  const t = fs.readFileSync(path.join(__dirname, f), 'utf8');
  for (const m of t.matchAll(/esp_nom['"],\s*['"]([^'"]{3,60})['"]/g)) noms.add(m[1]);
  for (const m of t.matchAll(/creer_espace[^;]{0,200}?nom:\s*['"]([^'"]{3,60})['"]/g)) noms.add(m[1]);
}
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
const listeNoms = [...noms].map(lit).join(', ') || "''";
const CONDITIONS = `
  e.cree_le < now() - interval '1 hour'
  and (e.nom like 'Test %' or e.nom in (${listeNoms}))
  and exists (select 1 from public.membres m join auth.users u on u.id = m.user_id where m.espace_id = e.id and m.role = 'proprietaire' and lower(u.email) like '%@gestion-test.fr')
  and not exists (select 1 from public.membres m join auth.users u on u.id = m.user_id where m.espace_id = e.id and lower(coalesce(u.email, '')) not like '%@gestion-test.fr')`;

const L = sql(`select e.id, e.nom, e.cree_le, (select string_agg(u.email || ' (' || m.role || ')', ', ') from public.membres m join auth.users u on u.id = m.user_id where m.espace_id = e.id) as membres
  from public.espaces e where ${CONDITIONS} order by e.cree_le`);
console.log(`${L.length} espace(s) de test à supprimer :`);
L.forEach(x => console.log(`  - ${String(x.cree_le).slice(0, 16)}  "${x.nom}"  ${x.id.slice(0, 8)}  · ${x.membres}`));
if (!process.argv.includes('--supprimer')) { console.log(L.length ? 'Rien n\'est supprimé. Pour supprimer : node tests/nettoyer_test.js --supprimer' : 'Rien à faire.'); process.exit(0); }
if (!L.length) process.exit(0);
const ids = L.map(x => lit(x.id)).join(', ');
const sup = sql(`delete from public.espaces e where e.id in (${ids}) and ${CONDITIONS} returning e.id, e.nom`);
console.log(`✓ ${sup.length} espace(s) supprimé(s).`);
