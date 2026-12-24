// Audit "propriétaire novice" (18/12), mode local (FAKE de test2) :
// connexion sur iPhone : le formulaire d'abord, l'installation repliée en dessous (pas de blocage) ; installation proposée après un premier succès ;
// mode "en mon nom" : pas de SIREN / régime / SCI familiale / associés dans Réglages › Tes infos, pas de "SCI" ni "associé" visibles en Compta et À faire ;
// un seul guide (#demarrage = mêmes étapes que l'accueil, faites à la main comptées, Drive facultatif) ; Drive : une méthode + "Copier l'adresse" ;
// Gmail refusé par Google → message + envoi par WhatsApp ; lexique trouvable depuis l'Aide ; nom "Gestion locative" ; 390 et 360 px ; aucune erreur JS.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const W of [390, 360]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 800 }, hasTouch: true, isMobile: true, userAgent: UA });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(W + ' ' + e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(W + ' ' + m.text()));
    await p.route(/accounts\.google\.com|unpkg|jsdelivr|cdnjs|geopf|insee/, r => r.abort());
    await p.addInitScript(FAKE);
    await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(700);
    const att = ms => p.waitForTimeout(ms || 350);
    const deborde = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    const texte = () => p.evaluate(() => document.getElementById('app').innerText);

    // 1. Connexion sur iPhone
    await p.evaluate(() => { MODE = 'connexion'; CONNEXION = { etape: 'email' }; render(); }); await att();
    const cx = await p.evaluate(() => { const g = document.getElementById('gbtn'), d = document.querySelector('.install-pli');
      return { gbtn: !!g, avant: !!(g && d && (g.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING)), ferme: d && !d.open, titre: d && d.querySelector('summary').innerText, bloque: /D'abord, installe/.test(document.body.innerText) }; });
    t(cx.gbtn && !cx.bloque, `${W} connexion : le bouton Google d'abord, plus de "D'abord, installe l'appli"`);
    t(cx.avant && cx.ferme && /Tu l'utiliseras souvent/.test(cx.titre || ''), `${W} connexion : l'installation est une ligne repliée sous l'entrée ("${cx.titre}")`);
    await p.click('.install-pli summary'); await att(200);
    t(await p.evaluate(() => /reconnecter dans l'appli installée/.test(document.querySelector('.install-pli').innerText) && !!document.querySelector('.install-pli .tuto')), `${W} connexion : dépliée, la raison + le tuto iPhone`);
    t(!(await deborde()), `${W} connexion : rien ne dépasse`);

    // 2. Accueil vide : les deux choix au même niveau ; nom "Gestion locative"
    await p.evaluate(() => { MODE = 'partage'; MCP = null; S = blank(); S.biens = []; S.baux = []; S.sci.forme = ''; S.sci.nom = ''; save(); location.hash = 'locataires'; render(); }); await att(500);
    const fc = await p.evaluate(() => [...document.querySelectorAll('.forme-choix button')].map(x => x.className.trim()));
    t(fc.length === 2 && fc[0] === fc[1] && !/primary/.test(fc[0]), `${W} accueil vide : "Avec une SCI" et "En mon nom" au même niveau (${JSON.stringify(fc)})`);
    t(await p.evaluate(() => document.getElementById('brandName').textContent === 'Gestion locative' && /(^| · )Gestion locative$/.test(document.title)), `${W} sans nom d'espace : "Gestion locative" en haut et dans l'onglet (après le nom de la page)`);
    t(!(await p.evaluate(() => !!document.querySelector('.banner.install'))), `${W} pas de bandeau d'installation avant un premier succès`);

    // 3. Mode "en mon nom"
    await p.click('.forme-choix button:has-text("En mon nom")'); await att(300);
    await p.evaluate(() => { S.sci.nom = 'Mes appartements du centre-ville'; S.sci.gerant = 'Martine Durand'; S.sci.siege = '3 rue des Lilas, 69003 Lyon'; save(); render(); }); await att(300);
    t(await p.evaluate(() => { const n = document.getElementById('brandName'), r = n.getBoundingClientRect(); return n.classList.contains('long') && r.right <= innerWidth && n.scrollHeight <= n.clientHeight + 2; }), `${W} nom long en haut : plus petit, sur 2 lignes max, rien ne dépasse`);
    await p.evaluate(() => { location.hash = 'reglages'; render(); }); await att(300);
    await p.evaluate(() => { const d = document.getElementById('rgl-sci'); d.open = true; }); await att(200);
    const rg = await p.evaluate(() => { const f = document.getElementById('fSci'); const vis = n => { const el = f.querySelector('[name=' + n + ']'); return !!(el && el.offsetParent); };
      return { siren: vis('siren'), regime: vis('regime'), fam: vis('familiale'), assoc: vis('associes'), nom: vis('nom'), txt: f.innerText, titre: document.querySelector('#rgl-sci summary').innerText }; });
    t(!rg.siren && !rg.regime && !rg.fam && !rg.assoc && rg.nom, `${W} Tes infos : SIREN, régime, SCI familiale, associés cachés`);
    t(/Ton nom/.test(rg.txt) && /Ton adresse/.test(rg.txt) && /Ton e-mail/.test(rg.txt) && !/SCI|associé|Gérant|siège/i.test(rg.txt.replace('Avec une SCI', '')), `${W} Tes infos : "Ton nom", "Ton adresse", "Ton e-mail", aucun mot SCI / associé / gérant`);
    t(/Tes infos/.test(rg.titre) && !/associés/.test(rg.titre), `${W} Réglages : la rubrique s'appelle "Tes infos" ("${rg.titre.replace(/\n/g, ' ')}")`);
    // les valeurs cachées sont gardées à l'enregistrement
    await p.evaluate(() => { S.sci.siren = '123'; S.sci.associes = [{ nom: 'X', parts: 1 }]; render(); document.getElementById('rgl-sci').open = true; }); await att(200);
    await p.evaluate(() => document.querySelector('#fSci button.primary').click()); await att(300);
    t(await p.evaluate(() => S.sci.siren === '123' && S.sci.associes.length === 1 && S.sci.forme === 'perso'), `${W} enregistrer en mode perso ne perd rien`);
    // repasser en SCI dans le formulaire : les champs réapparaissent
    await p.evaluate(() => { document.getElementById('rgl-sci').open = true; const s = document.querySelector('#fSci [name=forme]'); s.value = 'sci'; s.dispatchEvent(new Event('change')); }); await att(150);
    t(await p.evaluate(() => !!document.querySelector('#fSci [name=siren]').offsetParent && /Nom de la SCI/.test(document.getElementById('fSci').innerText)), `${W} choisir "Avec une SCI" montre SIREN et "Nom de la SCI"`);
    await p.evaluate(() => { S.sci.forme = 'perso'; S.sci.associes = []; save(); });
    // Compta et À faire sans "SCI" ni "associé"
    await p.evaluate(() => { S.biens = [{ id: 'b1', nom: 'Appart Lyon', adresse: '3 rue des Lilas', cp: '69003', ville: 'Lyon' }]; S.baux = [{ id: 'l1', bienId: 'b1', nom: 'Steve Martin', loyerHC: 650, charges: 50, dateEntree: '2025-01-01', jourPaiement: 5 }]; save(); view.comptaOnglet = 'resume'; location.hash = 'compta'; render(); }); await att(400);
    const cpt = await texte();
    t(!/associé|Renseignez/i.test(cpt) && !/\bSCI\b/.test(cpt), `${W} Compta en mon nom : ni "SCI" ni "associé"${/\bSCI\b|associé/.test(cpt) ? ' → ' + (cpt.match(/.{0,40}(SCI|associé).{0,40}/) || [''])[0] : ''}`);
    await p.evaluate(() => { location.hash = 'afaire'; render(); }); await att(300);
    const af = await p.evaluate(() => document.querySelector('.head').innerText);
    t(!/SCI/.test(af) && /pour toi/.test(af), `${W} À faire : "pour les locataires et pour toi"`);
    t(!(await deborde()), `${W} Compta / À faire : rien ne dépasse`);

    // 4. Un seul guide : #demarrage = les étapes de l'accueil, faites à la main comptées
    await p.evaluate(() => { location.hash = 'locataires'; render(); }); await att(300);
    const gc = await p.evaluate(() => { const g = document.querySelector('.guide-c'); return g && { n: g.querySelector('.count').innerText, lien: g.querySelector('a[href="#demarrage"]') ? 1 : 0 }; });
    t(gc && gc.lien, `${W} accueil : "Voir toutes les étapes" mène à #demarrage (${gc && gc.n})`);
    await p.evaluate(() => { location.hash = 'demarrage'; render(); }); await att(300);
    const dm = await p.evaluate(() => ({ h: document.querySelector('.head h1').innerText, p: document.querySelector('.head p').innerText, n: document.querySelectorAll('.dem-e').length, N: etapesGuide().length, f: etapesGuide().filter(e => e.ok).length,
      ok: [...document.querySelectorAll('.dem-e.ok b')].map(x => x.innerText), cur: (document.querySelector('.dem-e.cur b') || {}).innerText || '', drive1: /Branche ton Google Drive/.test(document.body.innerText) }));
    t(/Bien démarrer/.test(dm.h) && dm.n === dm.N && new RegExp('^' + dm.f + '/' + dm.N).test(dm.p), `${W} #demarrage : "${dm.h}" ${dm.p} (mêmes étapes que l'accueil)`);
    t(dm.ok.some(x => /Tes logements/.test(x)) && dm.ok.some(x => /Tes locataires/.test(x)) && !dm.drive1, `${W} logement et locataire faits à la main : cochés, Drive pas imposé en étape 1`);
    t(gc && gc.n === dm.f + '/' + dm.N, `${W} le compteur de l'accueil (${gc && gc.n}) = celui du guide (${dm.f}/${dm.N})`);
    // passer une étape : la suivante devient la courante, sans ordre imposé
    const cur1 = dm.cur; await p.click('.dem-e.cur button:has-text("Plus tard")'); await att(250);
    const cur2 = await p.evaluate(() => (document.querySelector('.dem-e.cur b') || {}).innerText || '');
    t(cur1 && cur2 && cur1 !== cur2 && await p.evaluate(() => !!document.querySelector('.dem-e.passee button')), `${W} "Plus tard" : "${cur1.trim()}" passée (↪ Reprendre), suite : "${cur2.trim()}"`);
    t(!(await deborde()), `${W} #demarrage : rien ne dépasse`);
    // Aide : un lien vers le guide (pas une 2e liste) + le lexique en haut
    await p.evaluate(() => { location.hash = 'aide'; render(); }); await att(300);
    const ai = await p.evaluate(() => ({ liste: !!document.querySelector('#app .guide .etapes'), lien: !!document.querySelector('#app a.aide-lien[href="#demarrage"]'), lex: [...document.querySelectorAll('#app .aide-lien')].findIndex(a => /mots compliqués/.test(a.innerText)) }));
    t(!ai.liste && ai.lien, `${W} Aide : un lien "Bien démarrer" vers le même guide, pas une 2e liste`);
    t(ai.lex >= 0 && ai.lex <= 2, `${W} Aide : "Les mots compliqués, expliqués" en haut`);
    await p.click('#app .aide-lien:has-text("mots compliqués")'); await att(500);
    t(await p.evaluate(() => document.getElementById('lexiqueAide').open), `${W} toucher le lien ouvre le lexique`);

    // 5. Drive : une méthode, "Copier l'adresse"
    await p.evaluate(() => { PARTAGE = { etat: 'pret', adresse: 'lecture@exemple.iam.gserviceaccount.com', racines: [] }; ajouterDossierPartage(); }); await att(300);
    const dv = await p.evaluate(() => { const m = document.querySelector('.modal'); return { t: m.innerText, copier: [...m.querySelectorAll('button')].some(x => /Copier l'adresse/.test(x.innerText) && x.getBoundingClientRect().height >= 44), etapes: m.querySelectorAll('ol.etapes-courtes li').length, plus: !!m.querySelector('details summary') }; });
    t(dv.copier && dv.etapes <= 4 && /Mes locations/.test(dv.t) && !/GTP/.test(dv.t), `${W} partage Drive : gros "Copier l'adresse", ${dv.etapes} étapes, exemple "Mes locations"`);
    await p.click('.modal button:has-text("Copier l\'adresse")'); await att(200);
    t(!(await deborde()), `${W} partage Drive : rien ne dépasse`);
    await p.evaluate(() => closeOverlay()); await att(200);
    const dr = await p.evaluate(() => { const d = document.createElement('div'); DRIVEG = { etat: 'non' }; d.innerHTML = sectionDriveReglages(); const vis = [...d.querySelectorAll('button')].filter(b => !b.closest('details')).map(b => b.innerText); return { vis, cache: [...d.querySelectorAll('details button')].map(b => b.innerText) }; });
    t(dr.vis.length === 1 && /Partager mon dossier/.test(dr.vis[0]) && dr.cache.some(x => /un par un/.test(x)), `${W} Réglages › Drive : une seule méthode visible (${dr.vis.join(', ')}), le fichier par fichier sous "Plus"`);

    // 6. Gmail refusé par Google : pas d'impasse
    await p.evaluate(() => { S.paiements = [{ id: 'p1', bailId: 'l1', mois: CUR, montant: 700, date: iso(TODAY) }]; gmailPasOuvert(); }); await att(300);
    const gm = await p.evaluate(() => document.querySelector('.modal').innerText);
    t(/pas encore ouvert à tous/.test(gm) && /WhatsApp/.test(gm) && /Envoyer la dernière quittance/.test(gm), `${W} Gmail bloqué : message clair + "Envoyer la dernière quittance"`);
    await p.click('.modal button:has-text("Envoyer la dernière quittance")'); await att(500);
    t(await p.evaluate(() => !!document.querySelector('.docwrap') || /Quittance/i.test(document.getElementById('overlay').innerText)), `${W} … qui ouvre la quittance à partager`);
    await p.evaluate(() => { typeof fermerDoc === 'function' && document.querySelector('.docwrap') ? fermerDoc() : closeOverlay(); }); await att(200);
    t(await p.evaluate(() => { const d = document.createElement('div'); GMAIL = null; d.innerHTML = sectionGmail(); return /Google bloque/.test(d.innerText); }), `${W} Réglages › Gmail : "Google bloque ?" à côté du bouton`);

    // 7. Installation proposée après le premier succès (une quittance ouverte), avec ce qu'on y gagne
    await p.evaluate(() => { SB = null; location.hash = 'locataires'; render(); }); await att(200);
    // (le bandeau a besoin d'une connexion : on simule)
    const bi = await p.evaluate(() => { const s0 = SB; SB = {}; const h = bandeauInstall(); SB = s0; return h; });
    t(/être prévenu quand un loyer arrive/.test(bi), `${W} après la première quittance : "Installe l'appli pour être prévenu quand un loyer arrive"`);
    await p.evaluate(() => masquerInstall()); await att(150);
    t(await p.evaluate(() => { const s0 = SB; SB = {}; const h = bandeauInstall(); SB = s0; return h === ''; }), `${W} "Plus tard" : plus proposé`);

    // 8. Petits défauts
    t(await p.evaluate(() => !/compatibles MCP/.test(document.documentElement.innerHTML)), `${W} plus de "compatibles MCP"`);
    await ctx.close();
  }
  t(!errs.length, 'aucune erreur JS' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
