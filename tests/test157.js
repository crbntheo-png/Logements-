// Assistant "Pose ta question" : des BOUTONS d'action sous la réponse (24/12), mode local (FAKE de test2), fnIA simulée.
// L'IA choisit dans une liste fermée {a, cible} ; l'appli revérifie (locataire, logement, tâche qui existent, relance seulement s'il y a un retard,
// révision seulement si elle est prête) et écrit elle-même le bouton. Actions invalides ignorées ; au plus 3 boutons.
// Les boutons ouvrent les bons écrans ; une relance ouvre l'aperçu, rien n'est envoyé. Serveur ancien ("boutons" = pages) : repli propre.
// 10 questions types : le contexte envoyé contient bien les chiffres justes à citer (et les clés des tâches pour les boutons).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route(/accounts\.google\.com|unpkg|jsdelivr|cdnjs|geopf|insee/, r => r.abort());
  await p.addInitScript(FAKE);
  await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(700);
  await p.evaluate(() => { S = demo(); save(); render(); }); await p.waitForTimeout(300);
  const att = ms => p.waitForTimeout(ms || 350);

  // Propriétaire connecté (simulé) ; fnIA simulée ; tout envoi (e-mail, fonction serveur) est noté
  await p.evaluate(() => {
    const ch = () => new Proxy(function () {}, { get: (o, k) => k === 'then' ? (res => res({ data: [], error: null })) : ch(), apply: () => ch() });
    MCP = null; SB = ch(); SB_USER = { id: 'u1' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }] };
    window.__envoisReseau = []; const f0 = window.fetch; window.fetch = (u, o) => { if (/functions\/v1\/(envoyer|gmail|mail)/i.test(String(u))) window.__envoisReseau.push(String(u)); return f0(u, o); };
    window.__rep = { reponse: '…', actions: [] };
    window.fnIA = async c => { window.__envoye = c; return JSON.parse(JSON.stringify(window.__rep)); };
    location.hash = 'biens'; // (l'accueil a besoin d'une vraie connexion)
  }); await att(400);
  const ids = await p.evaluate(() => {
    const ret = S.baux.find(b => echeancesBail(b).some(e => e.statut === 'retard')), sans = S.baux.find(b => isActive(b) && !echeancesBail(b).some(e => e.statut === 'retard'));
    const rev = S.baux.find(b => (revInfo(b) || {}).statut === 'pret'), gele = S.baux.find(b => (revInfo(b) || {}).statut === 'gele');
    const bi = S.biens.find(x => !x.immeuble); bi.prixAchat = ''; const bi2 = S.biens.find(x => !x.immeuble && x !== bi); bi2.prixAchat = 150000; // sans save() : en mode connecté simulé, la synchro remplacerait les logements
    const ta = taches().find(t => !t.done && actsTache(t)[0] && /^go\('/.test(actsTache(t)[0][1]));
    return { ret: ret.id, retNom: ret.nom, sans: sans && sans.id, rev: rev && rev.id, gele: gele && gele.id, bien: bi.id, bienNom: bi.nom, bien2: bi2.id, tache: ta && ta.key, tacheCode: ta && actsTache(ta)[0][1] };
  });
  t(ids.ret && ids.rev && ids.tache, `données d'exemple : un retard (${ids.retNom}), une révision prête, une tâche "${ids.tache}"`);
  const demander = async (rep, q = 'Une question ?') => { await p.evaluate(r => { window.__rep = r; if (document.getElementById('overlay').hidden) poserQuestion(); }, rep); await att(300);
    await p.evaluate(q => demanderReponse(q), q); await att(400);
    return p.evaluate(() => [...document.querySelectorAll('.q-acts button')].map(x => ({ t: x.textContent.trim(), ico: !!x.querySelector('svg.ic'), a: x.dataset.qa, h: x.getBoundingClientRect().height }))); };
  const fermer = () => p.evaluate(() => { if (!document.getElementById('overlay').hidden) closeOverlay(); location.hash = 'biens'; });

  // 1. Actions valides + invalides mélangées : seules les valides s'affichent, 3 au plus, libellés écrits par l'appli
  let L = await demander({ reponse: 'Lucas te doit 480 €.', actions: [
    { a: 'relance', cible: ids.ret }, { a: 'fiche_bail', cible: ids.ret },
    { a: 'relance', cible: 'pas-un-locataire' }, { a: 'page', cible: "javascript:alert(1)" }, { a: 'tache', cible: 'pas-une-tache' },
    { a: 'pirate', cible: ids.ret }, { a: 'relance', cible: ids.sans }, { a: 'revision', cible: ids.gele || 'x' }, { a: 'prix_achat', cible: ids.bien2 },
    { a: 'fiche_bail', cible: ids.ret } ] });
  t(L.length === 2 && L[0].a === 'relance' && L[1].a === 'fiche_bail', `actions invalides ignorées : ${L.map(x => x.t).join(' | ')}`);
  t(/^Relancer Lucas$/.test(L[0].t) && /^\S*\s*Voir la fiche de Lucas$/.test(L[1].t) && L[0].ico, 'libellés clairs avec icône : "Relancer Lucas", "Voir la fiche de Lucas"');
  t(L.every(x => x.h >= 44), 'boutons ≥ 44 px');
  t(await p.evaluate(() => document.querySelector('.q-acts button').classList.contains('primary')), 'le premier bouton est mis en avant');
  t(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'rien ne dépasse à 390 px');
  t(await p.evaluate(() => !/javascript|alert/.test(document.querySelector('.q-rep').innerHTML)), 'aucun code venu de l\'IA dans la page');

  // 2. Relancer : ouvre l'aperçu de la lettre (rien n'est envoyé)
  await p.locator('.q-acts button[data-qa=relance]').click(); await att(500);
  const rl = await p.evaluate(() => ({ ov: !document.getElementById('overlay').hidden, txt: (document.getElementById('overlay').innerText || ''), envois: window.__envoisReseau.length, rel: S.relances.length }));
  t(rl.ov && /relance|rappel|loyer/i.test(rl.txt), 'Relancer → aperçu de la lettre de relance');
  t(rl.envois === 0, 'Relancer : aucun envoi sans confirmation');
  await fermer(); await att();

  // 3. Voir la fiche → page du locataire
  await demander({ reponse: 'x', actions: [{ a: 'fiche_bail', cible: ids.ret }] });
  await p.locator('.q-acts button').first().click(); await att(500);
  t(await p.evaluate(id => location.hash === '#bail-' + id && document.getElementById('overlay').hidden, ids.ret), 'Voir la fiche → fiche du locataire, la fenêtre se ferme');

  // 4. Révision prête → fenêtre de révision ; révision gelée (DPE F/G) → pas de bouton
  L = await demander({ reponse: 'x', actions: [{ a: 'revision', cible: ids.rev }] });
  t(L.length === 1 && /Augmenter le loyer de \S+$/.test(L[0].t), `révision prête : "${L[0] && L[0].t}"`);
  await p.locator('.q-acts button').first().click(); await att(400);
  t(await p.evaluate(() => /Révision du loyer/.test(document.getElementById('overlay').innerText)), 'Augmenter le loyer → fenêtre de révision (à valider)');
  await fermer(); await att();
  if (ids.gele) { L = await demander({ reponse: 'x', actions: [{ a: 'revision', cible: ids.gele }] }); t(!L.length, 'révision gelée (DPE F/G) : pas de bouton'); await fermer(); await att(); }

  // 5. Rentabilité sans prix d'achat → "Ajouter le prix d'achat" ouvre la fiche sur la bonne case ; avec un prix → ignoré
  L = await demander({ reponse: "Il me manque le prix d'achat.", actions: [{ a: 'prix_achat', cible: ids.bien }, { a: 'prix_achat', cible: ids.bien2 }, { a: 'fiche_bien', cible: ids.bien }] });
  t(L.length === 2 && /^Ajouter le prix d'achat$/.test(L[0].t) && /Voir .+/.test(L[1].t), `prix d'achat : ${L.map(x => x.t).join(' | ')}`);
  await p.locator('.q-acts button').first().click(); await att(400);
  t(await p.evaluate(() => { const i = document.querySelector('#overlay [name="prixAchat"]'); return !!i && document.activeElement === i; }), "Ajouter le prix d'achat → fiche du logement, curseur dans la case");
  await fermer(); await att();
  L = await demander({ reponse: 'x', actions: [{ a: 'edit_bien', cible: ids.bien }] });
  await p.locator('.q-acts button').first().click(); await att(400);
  t(/Compléter /.test(L[0].t) && await p.evaluate(() => /Modifier le logement/.test(document.getElementById('overlay').innerText)), 'Compléter → fenêtre du logement');
  await fermer(); await att();

  // 6. Tâche : le bouton fait l'action de la tâche (libellé = action + tâche)
  L = await demander({ reponse: 'Commence par ça.', actions: [{ a: 'tache', cible: ids.tache }] }, 'Par quoi je commence ?');
  t(L.length === 1 && L[0].t.includes(' : '), `tâche : "${L[0] && L[0].t}"`);
  await p.locator('.q-acts button').first().click(); await att(500);
  const h = ids.tacheCode.match(/go\('([^']+)'\)/)[1];
  t(await p.evaluate(h => location.hash === '#' + h, h), `tâche → ${ids.tacheCode}`);
  await fermer(); await att();

  // 7. Page : liste fermée seulement
  L = await demander({ reponse: 'x', actions: [{ a: 'page', cible: 'loyers' }, { a: 'page', cible: 'admin' }] });
  t(L.length === 1 && /loyers/i.test(L[0].t), 'page : seulement les pages connues');
  await p.locator('.q-acts button').first().click(); await att(400);
  t(await p.evaluate(() => location.hash === '#loyers'), 'Voir les loyers → page Loyers');
  await fermer(); await att();

  // 8. Serveur ancien (seulement "boutons") : repli propre, vérifié pareil
  L = await demander({ reponse: 'x', boutons: [{ texte: 'Voir la fiche', page: 'bail-' + ids.ret }, { texte: 'Bidon', page: 'bail-inconnu' }, { texte: 'A faire', page: 'afaire' }] });
  t(L.length === 2 && L[0].a === 'fiche_bail' && L[1].a === 'page', `serveur ancien : ${L.map(x => x.t).join(' | ')}`);
  L = await demander({ reponse: 'Aucune action.' });
  t(!L.length && await p.evaluate(() => /Aucune action/.test(document.querySelector('.q-rep').innerText)), 'pas d\'actions : la réponse seule, sans erreur');
  await fermer(); await att();

  // 9. 10 questions types : le contexte contient les chiffres justes à citer et les clés pour les boutons
  const Q = await p.evaluate(() => { const c = contexteQuestion(null), loc = c.locataires;
    return { loc: loc.map(l => ({ id: l.id, nom: l.nom, doit: l.doit, rev: l.revision && l.revision.statut, nv: l.revision && l.revision.nouveau_loyer_hc, loyer: l.loyer_hc })), cles: c.a_faire.map(x => x.cle), aFaire: c.a_faire.length,
      annee: c.annee, logements: c.logements.map(x => ({ id: x.id, prix: x.prix_achat, dpe: x.dpe })), vrai: S.baux.filter(b => isActive(b)).map(b => ({ id: b.id, doit: detteBail(b), loyer: loyerAt(b, CUR).hc })),
      taille: JSON.stringify(c).length, keysOk: taches().filter(t => !t.done || t.prio !== 'info').slice(0, 25).every(t => /^[\w.:-]{1,100}$/.test(t.key)) }; });
  const vrai = Object.fromEntries(Q.vrai.map(x => [x.id, x]));
  t(Q.loc.every(l => !vrai[l.id] || (vrai[l.id].doit === l.doit && vrai[l.id].loyer === l.loyer)), '1. "Qui me doit de l\'argent ?" / 2. "Combien me doit Lucas ?" : montants dus et loyers justes dans le contexte');
  t(Q.loc.some(l => l.rev === 'pret' && l.nv > l.loyer), '3. "Quand augmenter le loyer ?" : révision prête + nouveau loyer dans le contexte');
  t(Q.cles.length === Q.aFaire && Q.cles.every(Boolean) && Q.keysOk, '4. "Par quoi je commence ?" : chaque tâche a sa clé (bouton possible)');
  t(Q.logements.some(x => !x.prix), '5. "Ce logement est-il rentable ?" : prix d\'achat manquant visible (bouton Ajouter le prix d\'achat)');
  t(Q.annee.loyers_recus >= 0 && Q.annee.loyers_attendus >= Q.annee.loyers_recus, `6. "Combien j'ai encaissé cette année ?" : ${Q.annee.loyers_recus} € reçus sur ${Q.annee.loyers_attendus} €`);
  t(Q.logements.every(x => 'dpe' in x), '7. "Mes DPE sont-ils à jour ?" : DPE de chaque logement');
  t(Q.taille < 60000, `8-10. contexte de ${Q.taille} caractères (< 60 000, coût inchangé)`);
  // le contexte de la page À faire porte aussi les clés
  t(await p.evaluate(() => contextePage({ page: 'afaire' }).toutes_les_taches.every(x => x.cle)), 'page À faire : les tâches ont leur clé');

  // 10. Le serveur : liste fermée, sortie structurée, ids vérifiés, compatibilité ancienne appli
  const srv = fs.readFileSync(path.join(__dirname, '..', 'supabase/functions/ia/index.ts'), 'utf8');
  t(/required: \["reponse", "actions"\]/.test(srv) && /enum: ACTIONS_Q/.test(srv), 'serveur : sortie structurée {reponse, actions[{a ∈ liste fermée, cible}]}');
  t(/donnees\.includes\(JSON\.stringify\(x\.cible\)\)/.test(srv) && /PAGES_Q\.includes/.test(srv) && /slice\(0, 3\)/.test(srv), 'serveur : cibles présentes dans les données, pages connues, 3 au plus');
  t(/boutons/.test(srv.split('async function repondreQuestion')[1].split('const CONSIGNE =')[0]), 'serveur : renvoie aussi "boutons" pour une appli pas encore à jour');
  t(/effort: "low"/.test(srv.split('async function repondreQuestion')[1].split('const CONSIGNE =')[0]) && /max_tokens: 4000/.test(srv.split('async function repondreQuestion')[1]), 'serveur : mêmes réglages de coût (effort bas, 4000 jetons)');

  t(!errs.length, 'aucune erreur JS'); if (errs.length) console.log(errs);
  await b.close(); console.log(ko ? `\n${ko} échec(s) / ${ok} OK` : `\nTout est bon (${ok})`); process.exit(ko ? 1 : 0);
})();
