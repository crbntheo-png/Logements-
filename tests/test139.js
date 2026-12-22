// Refus du serveur quand on écrit dans une période clôturée (supabase/cloture.sql, supabase/exercices_figes.sql) — mode local, horloge fixée.
// Le serveur ignore l'écriture sans erreur : la ligne ne revient pas dans sa réponse. On simule ce serveur (SB factice) :
// message clair, ce que le serveur a vraiment revient à l'écran, la saisie est gardée sur le téléphone, rien n'est renvoyé en boucle.
// Cas réel : un téléphone qui ne sait pas encore que l'exercice 2025 est clôturé (mois clôturés jusqu'à novembre seulement chez lui).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const txt = s => String(s).replace(/[\u00a0\u202f]/g, ' ');
// serveur factice : refuse (ignore) paiements et dépenses datés d'une année figée, comme le déclencheur a_docs_exercice_fige
const SBFAUX = `
window.__sb = { store: {}, appels: { upsert: 0, delete: 0, lire: 0 }, figees: [2025] };
(() => {
  const st = window.__sb, an = d => { const x = String((d && (d.date || d.mois)) || ''); return /^\\d{4}/.test(x) ? +x.slice(0, 4) : null; };
  const fige = (coll, d) => ['paiements', 'depenses'].includes(coll) && d && st.figees.includes(an(d));
  const res = v => ({ then: (a, b) => Promise.resolve(v).then(a, b) });
  const chaine = fin => { const c = new Proxy(function () {}, { get: (t, k) => k === 'then' ? (a, b) => Promise.resolve(fin()).then(a, b) : () => c, apply: () => c }); return c; };
  const docs = () => ({
    upsert: rows => { let sel = false; const go = () => { st.appels.upsert++; const ok = [];
        rows.forEach(r => { const k = r.coll + '/' + r.doc_id, avant = st.store[k]; if (fige(r.coll, avant) || fige(r.coll, r.data)) return; st.store[k] = JSON.parse(JSON.stringify(r.data)); ok.push({ coll: r.coll, doc_id: r.doc_id }); });
        return { data: sel ? ok : null, error: null }; };
      const o = { select: () => { sel = true; return o; }, setHeader: () => o, then: (a, b) => Promise.resolve(go()).then(a, b) }; return o; },
    delete: () => { let m = null, sel = false; const go = () => { st.appels.delete++; const k = m.coll + '/' + m.doc_id, avant = st.store[k];
        if (avant === undefined || fige(m.coll, avant)) return { data: sel ? [] : null, error: null }; delete st.store[k]; return { data: sel ? [{ coll: m.coll, doc_id: m.doc_id }] : null, error: null }; };
      const o = { match: x => { m = x; return o; }, select: () => { sel = true; return o; }, setHeader: () => o, then: (a, b) => Promise.resolve(go()).then(a, b) }; return o; },
    select: () => { let ids = null; const o = { eq: () => o, in: (c, v) => { ids = v; return o; }, then: (a, b) => { st.appels.lire++; const rows = Object.entries(st.store).filter(([k]) => !ids || ids.includes(k.slice(k.indexOf('/') + 1))).map(([k, data]) => ({ coll: k.split('/')[0], doc_id: k.slice(k.indexOf('/') + 1), data })); return Promise.resolve({ data: rows, error: null }).then(a, b); } }; return o; }
  });
  window.__installerSB = () => { SB = new Proxy({}, { get: (t, k) => k === 'from' ? n => n === 'docs' ? docs() : n === 'espaces' ? chaine(() => ({ data: { cloture_jusqua: st.cloture || null }, error: null })) : chaine(() => ({ data: [], error: null })) : chaine(() => ({ data: null, error: null })) }); };
})();`;
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date(2026, 2, 20, 10) }); await p.addInitScript(FAKE); await p.addInitScript(SBFAUX);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  // une SCI à l'IS : sur le serveur, l'exercice 2025 est clôturé pour de bon et les mois jusqu'à décembre 2025
  await p.evaluate(() => {
    S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Test' });
    S.biens = [{ id: 'b1', nom: 'Appart 1' }]; S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', jourPaiement: 5 }];
    S.paiements = [{ id: 'p25', bailId: 'l1', mois: '2025-12', montant: 1050, date: '2025-12-05' }, { id: 'p26', bailId: 'l1', mois: '2026-01', montant: 1050, date: '2026-01-05' }];
    S.depenses = [{ id: 'd25', date: '2025-12-15', montant: 1200, categorie: 'Taxe foncière', libelle: 'Taxe foncière' }, { id: 'd26', date: '2026-02-01', montant: 300, categorie: 'Assurance propriétaire (PNO)', libelle: 'PNO' }];
    __installerSB(); ESPACE = 'e1'; ESPACES = [{ id: 'e1', nom: 'SCI Test', cloture_jusqua: '2025-11' }]; SB_USER = { id: 'u1', email: 'a@b.fr' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }] };
    // le serveur a déjà tout (même contenu) + l'exercice 2025 figé ; ce téléphone ne le sait pas encore
    const st = window.__sb; st.cloture = '2025-12';
    ['biens', 'baux', 'paiements', 'depenses'].forEach(c => S[c].forEach(it => { st.store[c + '/' + it.id] = JSON.parse(JSON.stringify(it)); synced[c + '/' + it.id] = JSON.stringify(it); }));
    const m = JSON.parse(JSON.stringify(metaObj())); synced['meta/main'] = JSON.stringify(metaObj());
    m.sci.exercices = { 2025: { le: '2026-03-01T10:00:00Z', par: 'a@b.fr', cr: { produits: 12600 } } }; st.store['meta/main'] = m;
    location.hash = 'compta'; render();
  });
  await p.waitForTimeout(200);
  ok('au départ : rien en attente, mode partagé avec serveur', await p.evaluate(() => MODE === 'partage' && !!SB && nbEnAttente() === 0));

  // 1. un lot mélangé : une dépense ajoutée en décembre 2025 (refusée) + la PNO 2026 modifiée (acceptée)
  await p.evaluate(() => { S.depenses.push({ id: 'n25', date: '2025-12-20', montant: 80, categorie: 'Frais bancaires', libelle: 'Frais' }); S.depenses.find(d => d.id === 'd26').montant = 320; save(); });
  await p.waitForTimeout(400);
  let r = await p.evaluate(() => ({ toast: (document.getElementById('toast') || {}).textContent || '', s: S.depenses.map(d => d.id + ':' + d.montant).join(','), srv: Object.keys(window.__sb.store).filter(k => k.startsWith('depenses/')).map(k => k.slice(9) + ':' + window.__sb.store[k].montant).join(','), file: nbEnAttente(), refus: lireRefus(), ex: !!(S.sci.exercices || {})[2025], clo: clotureJusqua() }));
  ok(`message clair avec "Voir" (${r.toast})`, /Changement pas enregistré : l'exercice 2025 est clôturé pour de bon\. Ta saisie est gardée\./.test(txt(r.toast)) && /Voir/.test(r.toast));
  ok(`la PNO 2026 est bien partie (320 sur le serveur), la dépense de 2025 n'y est pas (${r.srv})`, r.srv === 'd25:1200,d26:320');
  ok(`à l'écran : ce que le serveur a vraiment (plus de dépense refusée) (${r.s})`, r.s === 'd25:1200,d26:320');
  ok(`file vide : rien ne repartira (${r.file})`, r.file === 0);
  ok(`saisie gardée sur le téléphone (${JSON.stringify(r.refus.map(x => [x.k, x.v && x.v.montant, x.avant]))})`, r.refus.length === 1 && r.refus[0].k === 'depenses/n25' && r.refus[0].v.montant === 80 && r.refus[0].avant === null);
  ok(`le téléphone apprend que 2025 est clôturé (réglages et mois relus : ${r.ex}, ${r.clo})`, r.ex && r.clo === '2025-12');

  // 2. pas de boucle : retour dans l'appli / réseau revenu → aucun envoi
  const avant = await p.evaluate(() => window.__sb.appels.upsert + window.__sb.appels.delete);
  await p.evaluate(() => { viderFile(); save(); }); await p.waitForTimeout(400);
  ok('pas de renvoi en boucle (aucun envoi de plus)', await p.evaluate(a => window.__sb.appels.upsert + window.__sb.appels.delete === a, avant));

  // 3. modification et suppression d'une fiche de 2025 (téléphone pas à jour : on contourne garderClotures en effaçant ce qu'il sait)
  await p.evaluate(() => { S.sci.exercices = {}; ESPACES[0].cloture_jusqua = '2025-11'; window.__sb.cloture = '2025-11'; synced['meta/main'] = JSON.stringify(metaObj());
    S.depenses.find(d => d.id === 'd25').montant = 999; save(); });
  await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ m: S.depenses.find(d => d.id === 'd25').montant, refus: lireRefus().map(x => [x.k, x.avant && x.avant.montant]) }));
  ok(`modification d'une dépense de 2025 : refusée, l'écran revient à 1 200 (${r.m}) ; gardée avec l'ancien montant (${JSON.stringify(r.refus)})`, r.m === 1200 && r.refus.length === 2 && r.refus[1][0] === 'depenses/d25' && r.refus[1][1] === 1200);
  await p.evaluate(() => { S.sci.exercices = {}; synced['meta/main'] = JSON.stringify(metaObj()); S.paiements = S.paiements.filter(x => x.id !== 'p25'); save(); });
  await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ p: S.paiements.map(x => x.id).join(','), srv: !!window.__sb.store['paiements/p25'], n: lireRefus().length, toast: (document.getElementById('toast') || {}).textContent || '' }));
  ok(`suppression d'un loyer de 2025 : refusée, il revient à l'écran (${r.p}), toujours sur le serveur`, r.p.split(',').includes('p25') && r.srv && r.n === 3);
  // une suppression d'une fiche déjà partie du serveur : pas un refus
  await p.evaluate(() => { delete window.__sb.store['paiements/p26']; S.paiements = S.paiements.filter(x => x.id !== 'p26'); save(); });
  await p.waitForTimeout(400);
  ok('suppression d\'une fiche déjà effacée sur le serveur : pas de refus noté', await p.evaluate(() => lireRefus().length === 3 && nbEnAttente() === 0));

  // 4. l'appli toute seule (saveAuto) : refus noté, écran corrigé, mais pas de message
  await p.evaluate(() => { S.sci.exercices = {}; synced['meta/main'] = JSON.stringify(metaObj()); const t = document.getElementById('toast'); if (t) { t.hidden = true; t.textContent = ''; } S.paiements.push({ id: 'a25', bailId: 'l1', mois: '2025-12', montant: 1050, date: '2025-12-05' }); saveAuto(); });
  await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ t: (document.getElementById('toast') || {}).hidden !== false, s: S.paiements.some(x => x.id === 'a25'), n: lireRefus().length }));
  ok(`écriture automatique refusée : pas de message, retirée de l'écran, gardée (${JSON.stringify(r)})`, r.t && !r.s && r.n === 4);

  // 5. "Voir" : la liste, et "Refaire" un ajout refusé au 1er jour de la période ouverte (PCG art. 1031-4) — seulement pour un ajout
  await p.evaluate(() => { window.__sb.cloture = '2025-12'; return relireCloture(); }); await p.waitForTimeout(100);
  await p.evaluate(() => voirRefus()); await p.waitForTimeout(200);
  r = await p.evaluate(() => ({ t: document.getElementById('overlay').innerText, b: [...document.querySelectorAll('#overlay button')].map(x => x.textContent).filter(x => /Refaire/.test(x)) }));
  ok(`liste : 4 lignes (ajout, modification, suppression, auto) ; "Refaire au 01/01/2026" seulement pour les 2 ajouts (${JSON.stringify(r.b)})`, /\(modification\)/.test(r.t) && /\(suppression\)/.test(r.t) && r.b.length === 2 && r.b.every(x => txt(x) === 'Refaire au 01/01/2026'));
  await p.click('#overlay button:has-text("Refaire")'); await p.waitForTimeout(400); // la ligne du haut = la plus récente : le loyer auto
  const i = await p.evaluate(() => lireRefus().findIndex(x => x.k === 'depenses/n25'));
  await p.evaluate(i => refaireRefus(i), i); await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ d: S.depenses.filter(d => d.survenuLe).map(d => [d.date, d.montant, d.libelle, d.survenuLe]), pa: S.paiements.filter(x => x.survenuLe).map(x => [x.date, x.mois, x.montant]), srv: Object.values(window.__sb.store).filter(x => x && x.survenuLe).length, n: lireRefus().length }));
  ok(`dépense refaite au 01/01/2026, vraie date dans le libellé (${JSON.stringify(r.d)})`, r.d.length === 1 && r.d[0][0] === '2026-01-01' && r.d[0][1] === 80 && r.d[0][2] === 'Frais (du 20/12/2025)' && r.d[0][3] === '2025-12-20');
  ok(`loyer refait au 01/01/2026, toujours pour décembre 2025 (${JSON.stringify(r.pa)})`, r.pa.length === 1 && r.pa[0][0] === '2026-01-01' && r.pa[0][1] === '2025-12');
  ok(`les 2 corrections sont acceptées par le serveur ; il reste 2 lignes dans la liste (${r.srv}, ${r.n})`, r.srv === 2 && r.n === 2);
  await p.evaluate(() => voirRefus()); await p.waitForTimeout(150); await p.click('#overlay button:has-text("vider la liste")'); await p.waitForTimeout(200);
  ok('"C\'est noté, vider la liste" : liste vide', await p.evaluate(() => lireRefus().length === 0));

  // 6. erreur réseau (le serveur ne répond pas) : la modif reste en attente, message "pas de connexion" (comportement d'avant)
  await p.evaluate(() => { const vrai = SB.from; SB = new Proxy({}, { get: (t, k) => k === 'from' ? () => ({ upsert: () => ({ select: () => ({ setHeader: () => Promise.resolve({ data: null, error: { message: 'Failed to fetch' } }) }) }) }) : vrai }); S.depenses.find(d => d.id === 'd26').montant = 330; save(); });
  await p.waitForTimeout(400);
  r = await p.evaluate(() => ({ file: nbEnAttente(), t: (document.getElementById('toast') || {}).textContent || '', n: lireRefus().length }));
  ok(`réseau coupé : modif gardée en attente, pas notée comme refus (${r.file}, ${r.n}) : ${r.t}`, r.file === 1 && r.n === 0 && /Pas de connexion/.test(r.t));
  ok('aucune erreur JavaScript', !errs.length); if (errs.length) console.log(errs);
  console.log(KO ? `\n${KO} ÉCHEC(S)` : '\nTOUT EST BON'); await b.close(); process.exit(KO ? 1 : 0);
})();
