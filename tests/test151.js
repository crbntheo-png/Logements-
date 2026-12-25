// Audit téléphone "débutant" n° 2 (24/12), mode local (FAKE de test2), 390 et 360 px, mode sombre, horloge fixée au 20/04/2027.
// Même SCI à l'IS que test138 (bilan de départ, 12 mois de loyers, 4 impayés, 12 quittances à envoyer). Interface seulement :
// fiche du locataire courte (tâches regroupées, 3 visibles, le reste replié), fiche du logement (l'essentiel d'abord), Compta › Comptable rangée
// (moins de boutons, contribution à 0 en une ligne, assemblée juste sous les comptes), Résumé / Comptable : deux résultats expliqués,
// déclarer pas à pas (consigne courte), AG (bouton qui dit ce qu'il fait), vente (simulation sans gros bouton vert "Enregistrer"),
// espace locataire (6 mois de quittances puis replié), cibles ≥ 44 px, "Attestation d'assurance" partout, boîte de question lisible en sombre.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const txt = s => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ');
const SETUP = () => { S = blank(); S.sci = Object.assign(S.sci, { forme: 'sci', regime: 'IS', nom: 'SCI Les Comptes', siren: '123456789', siege: '1 rue Test, 75001 Paris', ville: 'Paris', gerant: 'Camille',
    associes: [{ nom: 'Camille', parts: 60, email: 'camille@exemple.fr' }, { nom: 'Dominique', parts: 40, email: 'dominique@exemple.fr' }] });
  S.biens = [{ id: 'b1', nom: 'Appart 1', adresse: '1 rue Test', cp: '75001', ville: 'Paris', annee: 2015, cheminee: true, vmc: true, chauffage: 'gaz individuel' }];
  S.baux = [{ id: 'l1', nom: 'Locataire Un', bienId: 'b1', loyerHC: 1000, charges: 50, dateEntree: '2025-01-01', suiviDepuis: '2026-01', jourPaiement: 5, depot: 1000, typeBail: 'vide', email: 'loc@exemple.fr' }];
  for (let m = 1; m <= 11; m++) { const mm = String(m).padStart(2, '0'); S.paiements.push({ id: 'p' + m, bailId: 'l1', mois: '2026-' + mm, montant: 1050, date: '2026-' + mm + '-05', mode: 'virement' }); }
  S.paiements.push({ id: 'p12', bailId: 'l1', mois: '2026-12', montant: 1050, date: '2027-01-06', mode: 'virement' }, { id: 'p13', bailId: 'l1', mois: '2027-01', montant: 1050, date: '2026-12-28', mode: 'virement' });
  const d = (id, date, montant, categorie) => S.depenses.push({ id, date, montant, categorie, bienId: 'b1', libelle: categorie });
  d('tf', '2026-10-15', 1200, 'Taxe foncière'); d('pno', '2026-02-01', 300, 'Assurance propriétaire (PNO)'); d('ent', '2026-05-10', 500, "Travaux d'entretien / réparation"); d('int', '2026-12-31', 2000, "Intérêts d'emprunt");
  d('cap', '2026-12-31', 6000, 'Remboursement capital emprunt'); d('is', '2026-03-15', 4000, 'Impôt sur les sociétés'); d('trv', '2026-07-01', 5000, "Travaux d'amélioration");
  S.sci.repriseAmort = 2025; S.immos = [{ id: 'g', bienId: 'b1', nature: 'gros', libelle: 'Immeuble', valeur: 100000, date: '2020-01-01', duree: 50, cumul: 12000, cumulAu: 2025 }];
  S.sci.ouverture = { an: 2025, capital: 1000, reserves: 0, report: 5000, resultat: 3000, emprunts: 70000, cca: 20000, dettes: 0, creances: 0, dispo: 12000, deficits: 2000, is: 4000 };
  S.sci.dispoFin = { 2026: 5600 }; save(); view.comptaAnnee = 2026; };
(async () => {
  const b = await chromium.launch(); const errs = [], out = process.env.SHOT;
  for (const W of [390, 360]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(W + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource|net::/.test(m.text()) && errs.push(W + ' ' + m.text()));
    await p.route(/accounts\.google\.com|unpkg|jsdelivr|cdnjs|geopf|insee/, r => r.abort());
    await p.clock.install({ time: new Date(2027, 3, 20, 10) });
    await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
    await p.evaluate(SETUP);
    const att = ms => p.waitForTimeout(ms || 300);
    const va = async js => { await p.evaluate(js); await att(); };
    const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    const shot = async n => { if (out) await p.screenshot({ path: `${out}/${W}-${n}.png`, fullPage: true }); };
    // petites cibles parmi les "replis" (Pourquoi ?, Voir les autres, 30 prochains jours, À surveiller)
    const replisPetits = () => p.evaluate(() => [...document.querySelectorAll('#app details.pq > summary, #app details.pli-mini > summary, #app details.pli > summary, #app details.surv > summary, #overlay details.pq > summary, #overlay details.pli-mini > summary')]
      .filter(e => e.offsetParent).map(e => [e.innerText.trim().slice(0, 30), Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 44));

    // 1. Fiche du locataire : courte
    await va(() => { location.hash = 'bail-l1'; render(); }); await shot('bail');
    let r = await p.evaluate(() => { const s = [...document.querySelectorAll('#app section.tasks')].find(x => /À faire pour/.test(x.innerText)); if (!s) return null;
      const dir = [...s.children].filter(c => c.matches('.task, details.grp-t')); const pli = s.querySelector(':scope > details.t-autres');
      return { dir: dir.length, pli: pli ? pli.querySelector('summary').innerText : '', h: document.documentElement.scrollHeight, grp: [...s.querySelectorAll('details.grp-t summary b')].map(x => x.innerText),
        envoiGlobal: [...s.querySelectorAll('.grp-go')].length, count: (s.querySelector('h2 .count') || {}).innerText }; });
    t(r && r.dir <= 3 && /Voir les \d+ autres choses à faire/.test(r.pli), `${W} fiche locataire : 3 choses visibles, le reste replié ("${r && r.pli}")`);
    t(r && r.grp.some(x => /^\d+ loyers impayés$/.test(x)) && r.grp.some(x => /^\d+ quittances à envoyer$/.test(x)), `${W} fiche locataire : impayés et quittances regroupés (${r && r.grp})`);
    t(r && r.envoiGlobal === 0, `${W} fiche locataire : pas de bouton "Envoyer les N quittances" (de tous les locataires) dans la fiche d'un seul`);
    t(r && r.h < (W === 390 ? 4200 : 4600), `${W} fiche locataire : page courte (${r && r.h} px, avant 7 047 px à 390)`);
    t(replisPetits && !(await replisPetits()).length, `${W} fiche locataire : replis ≥ 44 px ${JSON.stringify(await replisPetits())}`);
    t(!(await deborde()), `${W} fiche locataire : rien ne dépasse`);

    // 2. Fiche du logement : l'essentiel d'abord
    await va(() => { location.hash = 'bien-b1'; render(); }); await shot('bien');
    r = await p.evaluate(() => { const k = document.querySelector('#app .kpis'), c = document.querySelector('#app .a-completer'), dl = [...document.querySelectorAll('#app .bien dt')].find(x => x.innerText === 'Type');
      const h = [...document.querySelectorAll('#app section.card')].find(x => /Historique du logement/.test(x.innerText));
      return { ordre: k && c && !!(k.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING), type: dl && dl.nextElementSibling.innerText, histo: h && !!h.querySelector('details.pli-mini') && !h.querySelector(':scope > p.note.small') }; });
    t(r.ordre, `${W} fiche logement : occupant et loyer d'abord, "Fiche remplie à X %" ensuite`);
    t(r.type === 'vide', `${W} fiche logement : type "vide" (plus de "— · vide") ("${r.type}")`);
    t(r.histo, `${W} fiche logement : l'explication de l'historique sous "Pourquoi ?"`);
    t(!(await replisPetits()).length && !(await deborde()), `${W} fiche logement : replis ≥ 44 px, rien ne dépasse`);

    // 3. Compta › Résumé : le résultat de trésorerie renvoie au résultat des comptes
    await va(() => { view.comptaOnglet = 'resume'; view.comptaAnnee = 2026; location.hash = 'compta'; render(); });
    r = await p.evaluate(() => { const k = document.querySelector('#app button.kpi-go'); return k && { t: k.innerText, h: k.getBoundingClientRect().height }; });
    t(r && /Entrées − sorties/.test(r.t) && /Résultat des comptes : 6 350,00/.test(txt(r.t)), `${W} Résumé (IS) : "Entrées − sorties" + "Résultat des comptes : 6 350 €" (${r && txt(r.t).replace(/\n/g, ' ')})`);
    await p.click('#app button.kpi-go'); await att();
    t(await p.evaluate(() => view.comptaOnglet === 'comptable' && !!document.getElementById('comptesIS')), `${W} toucher le résultat ouvre Compta › Comptable`);

    // 4. Compta › Comptable : rangée
    await shot('comptable');
    r = await p.evaluate(() => { const c = document.getElementById('comptesIS'), vis = e => !!e.offsetParent;
      const bt = [...c.querySelectorAll('button, summary.btn')].filter(vis).filter(x => !x.closest('.menu') && !x.closest('.pli-mini') && !x.closest('.kpis')).map(x => x.innerText.trim());
      const menu = [...c.querySelectorAll('.menu-plus .menu button')].map(x => x.textContent.trim());
      const crl = c.querySelector('.crl-rien'), ag = document.getElementById('carteAG'), am = document.getElementById('amort');
      return { bt, menu, crl: crl && { t: crl.innerText, h: crl.getBoundingClientRect().height }, ordre: ag && am && !!(ag.compareDocumentPosition(am) & Node.DOCUMENT_POSITION_FOLLOWING) && !!(c.compareDocumentPosition(ag) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
    t(!r.bt.includes('Compte de résultat') && !r.bt.includes('Bilan') && r.menu.some(x => /Compte de résultat/.test(x)) && r.menu.some(x => /⚖️ Bilan/.test(x)), `${W} carte Comptes : "Compte de résultat" et "Bilan" rangés sous "Plus" (${r.bt.length} boutons visibles : ${r.bt.join(' · ')} ; menu : ${r.menu.join(' · ')})`);
    t(r.bt.some(x => /Déclarer en ligne, pas à pas/.test(x)) && r.bt.some(x => /Comparer avec le comptable/.test(x)) && r.bt.some(x => /Liasse 2065/.test(x)), `${W} carte Comptes : Déclarer, Comparer, Liasse toujours visibles`);
    t(r.crl && /rien à payer/.test(r.crl.t) && r.crl.h >= 44, `${W} contribution sur les loyers à 0 : une seule ligne touchable (${r.crl && Math.round(r.crl.h)} px)`);
    t(r.ordre, `${W} l'assemblée générale juste sous les comptes, avant les amortissements`);
    t(!(await replisPetits()).length && !(await deborde()), `${W} Comptable : replis ≥ 44 px, rien ne dépasse`);

    // 5. Déclarer pas à pas : consigne courte, le conseil dans "Les pièges"
    await va(() => declarerEnLigne(2026)); await shot('declarer');
    r = await p.evaluate(() => { const n = [...document.querySelectorAll('#overlay p.note')].find(x => /Déclarer et payer › Résultat › Déclarer/.test(x.innerText)); const pg = [...document.querySelectorAll('#overlay details.pq')].find(x => /pièges/.test(x.innerText));
      return { n: n && n.innerText, phrases: n ? n.innerText.split(/[.!?](\s|$)/).filter(x => x && x.trim().length > 3).length : 9, pieges: pg && /Commence par les annexes/.test(pg.textContent) }; });
    t(r.n && !/Commence par les annexes/.test(r.n) && r.phrases <= 2 && r.pieges, `${W} déclarer : consigne en 2 phrases courtes, "Commence par les annexes" dans "Les pièges" ("${r.n}")`);
    t(!(await deborde()), `${W} déclarer : rien ne dépasse`);
    await va(() => closeOverlay());

    // 6. Convocation : le bouton dit ce qu'il fait
    await va(() => preparerAG(2026));
    r = await p.evaluate(() => (document.querySelector('#mform button.primary') || {}).innerText);
    t(/Préparer la convocation/.test(r || ''), `${W} convocation : bouton "✉️ Préparer la convocation" (plus "Enregistrer") ("${r}")`);
    await va(() => closeOverlay()); await va(() => preparerAG(2026, 'rapport'));
    t(/Voir le rapport/.test(await p.evaluate(() => (document.querySelector('#mform button.primary') || {}).innerText) || ''), `${W} rapport du gérant : bouton "📄 Voir le rapport"`);
    await va(() => closeOverlay());

    // 7. Vente : une simulation, pas de gros bouton vert "Enregistrer la vente"
    await va(() => vendreBien('b1')); await shot('vendre');
    r = await p.evaluate(() => { const bs = [...document.querySelectorAll('#mform > .row button, #mform .full.row button')].map(x => ({ t: x.innerText.trim(), p: x.classList.contains('primary'), h: x.getBoundingClientRect().height })); return bs; });
    const enr = r.find(x => /Enregistrer la vente/.test(x.t)), fer = r.find(x => x.t === 'Fermer');
    t(enr && !enr.p && fer, `${W} vente : "Enregistrer la vente" n'est plus le gros bouton vert, "Fermer" à côté (${JSON.stringify(r)})`);
    await va(() => closeOverlay());

    // 8. Espace du locataire : 6 mois de quittances, le reste replié
    await va(() => { const don = JSON.parse(JSON.stringify(donneesPortail(bail('l1')))); window.__m = MODE; MODE = 'locataire'; LOC = { etat: 'ok', donnees: don, docs: [], demandes: [], a_signer: [], depots: [] }; render(); }); await shot('locataire');
    r = await p.evaluate(() => { const s = [...document.querySelectorAll('.loc-page section')].find(x => /Mes quittances/.test(x.innerText)); const ul = s.querySelector(':scope > ul.loc-l');
      const d = ul.querySelector('li.loc-plus details'); return { vis: [...ul.children].filter(li => !li.classList.contains('loc-plus')).length, pli: d && d.querySelector('summary').innerText, dedans: d ? d.querySelectorAll('li').length : 0, tot: (LOC.donnees.mois || []).length, h: document.documentElement.scrollHeight }; });
    t(r.vis === 6 && r.pli && r.vis + r.dedans === r.tot, `${W} espace locataire : 6 mois visibles, "${r.pli}" (${r.vis} + ${r.dedans} = ${r.tot})`);
    t(!(await deborde()), `${W} espace locataire : rien ne dépasse`);
    await va(() => { MODE = window.__m; render(); });

    // 9. Accueil : même mot que partout, repli des 30 jours ≥ 44 px
    await va(() => { location.hash = 'locataires'; render(); }); await shot('accueil');
    const ac = txt(await p.evaluate(() => document.getElementById('app').textContent /* le reste de l'accueil est replié (test164) */));
    t(/Attestation d'assurance habitation à demander/.test(ac) && !/Preuve d'assurance/.test(ac), `${W} accueil : "Attestation d'assurance habitation" (comme dans À faire et l'espace locataire)`);
    t(!(await replisPetits()).length, `${W} accueil : replis ≥ 44 px ${JSON.stringify(await replisPetits())}`);
    await va(() => { location.hash = 'afaire'; render(); });
    t(!(await replisPetits()).length, `${W} À faire : "Pourquoi ?" et "À surveiller" ≥ 44 px ${JSON.stringify(await replisPetits())}`);
    await va(() => { location.hash = 'reglages'; render(); });
    t(await p.evaluate(() => { const a = [...document.querySelectorAll('#app a[href="#legal"]')].find(x => x.offsetParent); return a && a.getBoundingClientRect().height >= 40; }), `${W} Réglages : lien des mentions légales assez grand pour le doigt`);

    // 10. La boîte "Une question… ?" lisible en mode sombre (plus de fond blanc)
    r = await p.evaluate(() => { const o = [SB, MCP, SB_USER, MEMBRES]; MCP = null; SB_USER = { id: 'u1' }; MEMBRES = { membres: [{ user_id: 'u1', role: 'proprietaire' }], invitations: [] }; SB = { from: () => ({}), rpc: async () => ({}) };
      location.hash = 'afaire'; render(); const q = document.querySelector('#app .pose-q'); const bg = q && getComputedStyle(q).backgroundColor, h = q && q.getBoundingClientRect().height; [SB, MCP, SB_USER, MEMBRES] = o; return { bg, h }; });
    t(r.bg && r.bg !== 'rgb(255, 255, 255)' && r.h >= 44, `${W} mode sombre : "Une question… ?" sur fond sombre (${r.bg}, ${Math.round(r.h)} px)`);
    await va(() => render());
    await ctx.close();
  }
  t(!errs.length, 'aucune erreur JS' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
