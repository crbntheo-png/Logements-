// Ménage de secours : un test qui crée un espace l'inscrit ici (menage(id)). À la sortie du test, même s'il a planté
// (FATAL, erreur, Ctrl-C, délai dépassé), l'espace est supprimé s'il existe encore. Ne touche QUE les espaces dont
// tous les membres sont des comptes @gestion-test.fr et dont le nom est un nom de test (même garde que nettoyer_test.js).
const { execFileSync } = require('child_process');
const ids = new Set();
const PY = `import os,json,sys,urllib.request
r=urllib.request.Request('https://api.supabase.com/v1/projects/bcfcrqmpeyaoovluvhhn/database/query',data=json.dumps({'query':sys.argv[1]}).encode(),headers={'Authorization':'Bearer '+os.environ.get('SUPABASE_ACCESS_TOKEN','par-le-proxy'),'Content-Type':'application/json'})
try: print(urllib.request.urlopen(r, timeout=20).read().decode())
except Exception as e: print('ERR', e)`;
function vider() {
  const L = [...ids].filter(x => /^[0-9a-f-]{36}$/.test(x)); ids.clear();
  if (!L.length) return;
  const q = `delete from public.espaces e where e.id in (${L.map(x => `'${x}'`).join(',')})
    and (e.nom like 'Test %' or e.nom like 'Copie GTP%' or e.nom like 'SCI Test%')
    and exists (select 1 from public.membres m join auth.users u on u.id = m.user_id where m.espace_id = e.id and m.role = 'proprietaire' and lower(u.email) like '%@gestion-test.fr')
    and not exists (select 1 from public.membres m join auth.users u on u.id = m.user_id where m.espace_id = e.id and lower(coalesce(u.email, '')) not like '%@gestion-test.fr')
    returning e.nom`;
  try { const out = execFileSync('python3', ['-c', PY, q], { encoding: 'utf8', timeout: 30000 }).trim(); if (out && out !== '[]') console.log('🧹 ménage de secours :', out.slice(0, 200)); } catch (e) { console.log('🧹 ménage impossible :', e.message); }
}
process.on('exit', vider);
['SIGINT', 'SIGTERM'].forEach(s => process.on(s, () => process.exit(130)));
module.exports = id => { if (id) ids.add(String(id)); return id; };
