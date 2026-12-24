// PV d'assemblée signé au doigt (mode local, horloge fixée) : sur place pour le gérant et les associés présents, à distance
// (lien privé) pour l'associé qui vote par écrit, procuration, PDF rangé avec son empreinte SHA-256 et vérifiable depuis le registre.
// Le serveur est simulé (SB factice) : la fonction "locataire" (voir_sig / signer_sig) n'est pas testée ici.
// Chiffres refaits à la main : parts 40 + 30 + 20 + 10 = 100 ; SCI à l'IR, bénéfice 10 000 € → 4 000 / 3 000 / 2 000 / 1 000.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
let KO = 0; const ok = (n, v) => { console.log((v ? '  ✓ ' : '  ✗ ') + n); if (!v) KO++; };
const dessiner = async (p) => { const bx = await p.locator('#sigZone').boundingBox(); await p.mouse.move(bx.x + 30, bx.y + 60); await p.mouse.down(); for (let i = 1; i < 12; i++) await p.mouse.move(bx.x + 30 + i * 18, bx.y + 60 + (i % 2 ? -25 : 25)); await p.mouse.up(); };
const txt = p => p.evaluate(() => document.getElementById('overlay').textContent.replace(/[\u00a0\u202f]/g, ' '));
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } } : {}), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message));
  await p.route('**/jspdf.umd.min.js', r => r.fulfill({ path: __dirname + '/vendor/jspdfpkg/package/dist/jspdf.umd.min.js', contentType: 'application/javascript' }));
  await p.clock.install({ time: new Date(2026, 4, 20, 10) }); // 20 mai 2026 : AG des comptes 2025
  await p.addInitScript(FAKE); await p.goto('file://' + path.join(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => { S = demo(); S.sci.forme = 'sci'; S.sci.regime = 'IR'; S.sci.nom = 'SCI Les Tests'; S.sci.gerant = 'Camille Test'; S.sci.siege = '1 rue du Test, 75001 Paris'; S.sci.ville = 'Paris';
    S.sci.associes = [{ nom: 'Camille Test', parts: 40 }, { nom: 'Dominique Test', parts: 30 }, { nom: 'Eva Test', parts: 20, email: 'eva@exemple.fr' }, { nom: 'Félix Test', parts: 10 }]; save(); render(); });
  // non-régression : bail (2 cases) et rapport du gérant (1 case, plus de "Le locataire" fantôme)
  const nonReg = await p.evaluate(() => { showDoc('<p>Bail</p><div class="sign"><div><b>Le bailleur</b><br><span class="small">Signature</span></div><div><b>Le locataire</b><br><span class="small">Signature précédée de « lu et approuvé »</span></div></div>', { titre: 'Bail', bailId: S.baux[0].id });
    const a = signataires().map(x => x.i + ':' + x.role + ':' + (x.lu ? 'lu' : '')); closeOverlay(); docRapportGestion(2025); const r = signataires().map(x => x.role); closeOverlay(); return { a, r }; });
  ok('bail : toujours 2 signataires (bailleur, locataire "lu et approuvé")', JSON.stringify(nonReg.a) === JSON.stringify(['0:Le bailleur:', '1:Le locataire:lu']));
  ok('rapport du gérant : 1 seul signataire, le gérant (avant : un "Le locataire" en trop)', JSON.stringify(nonReg.r) === JSON.stringify(['Le gérant']));
  // procuration à quelqu'un d'absent : refusée
  await p.evaluate(() => pvAG(2025)); await p.waitForTimeout(250);
  await p.locator('#mform [name=p1]').uncheck(); await p.locator('#mform [name=p3]').uncheck(); await p.selectOption('#mform [name=m3]', 'pr:Dominique Test');
  ok('le choix "Absent / vote par écrit / procuration" n\'apparaît que pour un associé pas coché', await p.isVisible('#mform [name=m3]') && !(await p.isVisible('#mform [name=m0]')));
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(300);
  ok('procuration à un associé absent : refusée', await p.isVisible('#mform') && /qui n'est pas présent/.test(await p.locator('.toast, #toast').last().innerText().catch(() => '')));
  // le vrai PV : Dominique présent, Eva vote par écrit (signe à distance), Félix donne procuration à Dominique
  await p.locator('#mform [name=p1]').check(); await p.locator('#mform [name=p2]').uncheck(); await p.selectOption('#mform [name=m2]', 'distance');
  await p.fill('#mform [name=resultat]', '10000');
  await p.evaluate(() => document.getElementById('mform').requestSubmit()); await p.waitForTimeout(600);
  let doc = await txt(p);
  ok('PV : 100 parts sur 100 (40 + 30 présents, 20 par écrit, 10 représentées) : unanimité', /100 sur 100/.test(doc) && /unanimité/.test(doc));
  ok('PV : "Félix Test, représenté par Dominique Test" + pouvoir annexé ; "Eva Test, vote par écrit"', /Félix Test, représenté par Dominique Test/.test(doc) && /pouvoir annexé/.test(doc) && /Eva Test, vote par écrit/.test(doc) && /vote en faveur des résolutions ci-dessous est exprimé par sa signature/.test(doc));
  ok('PV à l\'IR : 10 000 € répartis 4 000 / 3 000 / 2 000 / 1 000', /Camille Test \(40 parts, 40 %\)\s*4 000,00/.test(doc) && /Dominique Test \(30 parts, 30 %\)\s*3 000,00/.test(doc) && /Eva Test \(20 parts, 20 %\)\s*2 000,00/.test(doc) && /Félix Test \(10 parts, 10 %\)\s*1 000,00/.test(doc));
  const sg = await p.evaluate(() => signataires().map(x => `${x.i}|${x.nom}|${x.associe ? 'a' : ''}${x.distance ? 'd' : ''}`));
  ok('signataires : le gérant (président), Dominique (présent), Eva (à distance) ; pas Félix (représenté) ' + JSON.stringify(sg), JSON.stringify(sg) === JSON.stringify(['0|Camille Test|', '1|Dominique Test|a', '2|Eva Test|ad']));
  ok('choix gardés pour rouvrir le PV', await p.evaluate(() => JSON.stringify(S.sci.ag[2025].pv.modes) === JSON.stringify({ 'Camille Test': 'present', 'Dominique Test': 'present', 'Eva Test': 'distance', 'Félix Test': 'pr:Dominique Test' })));
  // signature sur place
  await p.click('#dsigner'); await p.waitForTimeout(200);
  ok('panneau : 3 lignes ; pas de bouton "À distance" en mode local (rien sans serveur)', await p.locator('.sig-liste li').count() === 3 && !(await p.locator('.sig-liste button:has-text("À distance")').count()));
  for (const i of [0, 1]) { await p.evaluate(i => dessinerSignature(i), i); await p.waitForTimeout(200); await dessiner(p); await p.click('#sigOk'); await p.waitForTimeout(300); }
  ok('2 signatures sur 3, bouton "📚 Ranger dans le registre"', /2 signatures sur 3/.test(await p.locator('#sigpad').innerText()) && await p.isVisible('#sigRanger'));
  await p.waitForTimeout(200);
  ok('signatures sur place gardées dans la SCI (pas perdues en fermant)', await p.evaluate(() => { const v = S.sci.ag[2025].pvSur; return v && v.emp.length === 64 && Object.keys(v.sigs).join() === '0,1'; }));
  await p.evaluate(() => { fermerSigPad(); CURDOC.avertiFermer = true; fermerDoc(); }); await p.waitForTimeout(100);
  await p.evaluate(() => ouvrirPv(2025)); await p.waitForTimeout(400);
  ok('PV rouvert : les 2 signatures reviennent, avec "Signé sur écran par … le 20/05/2026"', await p.evaluate(() => Object.keys(CURDOC.sigs).length === 2) && /Signé sur écran par Camille Test le 20\/05\/2026/.test(await txt(p)));
  // serveur simulé : signature à distance d'Eva
  await p.evaluate(() => { window.__rows = []; window.__up = {}; window.__upd = [];
    const chain = () => { const st = { f: {}, op: 'select' }; const api = {
      select() { return api; }, eq(k, v) { st.f[k] = v; return api; }, in(k, v) { st.in = [k, v]; return api; }, order() { return api; }, limit() { return api; }, single() { st.single = true; return api; },
      insert(o) { st.op = 'insert'; st.o = o; return api; }, update(o) { st.op = 'update'; st.o = o; return api; },
      then(res, rej) { const garde = r => Object.entries(st.f).every(([k, v]) => r[k] === v) && (!st.in || st.in[1].includes(r[st.in[0]])); let out;
        if (st.op === 'insert') { const r = Object.assign({ id: 'id' + (__rows.length + 1) + '-0000-0000-0000-000000000000'.slice(0, 33), statut: 'attente', cree_le: new Date().toISOString(), signature: null }, st.o); __rows.push(r); out = { data: st.single ? { id: r.id } : [r], error: null }; }
        else if (st.op === 'update') { __upd.push({ o: st.o, in: st.in, f: st.f }); __rows.filter(garde).forEach(r => Object.assign(r, st.o)); out = { data: null, error: null }; }
        else { const L = __rows.filter(garde).map(r => Object.assign({}, r)); out = { data: st.single ? L[0] : L, error: null }; }
        return Promise.resolve(out).then(res, rej); } }; return api; };
    SB = { from: chain, storage: { from: () => ({ upload: async (ch, blob) => { __up[ch] = blob; return { error: null }; }, download: async ch => ({ data: window.__altere ? new Blob(['autre chose']) : __up[ch], error: null }) }) } };
    ESPACE = 'esp-test'; panneauSignature(); });
  await p.waitForTimeout(200);
  ok('connecté : bouton "📲 À distance" pour Eva (vote par écrit), mis en avant', await p.locator('.sig-liste li').nth(2).locator('button.primary:has-text("À distance")').count() === 1);
  await p.locator('.sig-liste li').nth(2).locator('button:has-text("À distance")').click(); await p.waitForTimeout(500);
  const env = await p.evaluate(async () => { const r = __rows[0], m = document.getElementById('pvMsg').value, j = (m.match(/#signer=([A-Za-z0-9_-]+)/) || [])[1];
    return { r: { bail: r.bail_id, idx: r.index_locataire, nom: r.nom_locataire, sigs: Object.keys(r.sigs).join(), hash: r.jeton_hash, empOk: r.empreinte === await sha256hex(r.base_html), jetonDansRow: JSON.stringify(r).includes(j) }, j, hashOk: j && (await sha256hex(j)) === r.jeton_hash, mails: window.__mails.length, m }; });
  ok('ligne envoyée : PV des comptes 2025 (ag-2025), case 2, Eva, avec les 2 signatures déjà faites et l\'empreinte du texte', env.r.bail === 'ag-2025' && env.r.idx === 2 && env.r.nom === 'Eva Test' && env.r.sigs === '0,1' && env.r.empOk);
  ok('lien privé : le serveur ne garde que l\'empreinte du jeton (jamais le jeton)', env.hashOk && env.r.hash.length === 64 && !env.r.jetonDansRow);
  ok('aperçu du message modifiable, rien n\'est envoyé tout seul', /Lis-le et signe avec le doigt/.test(env.m) && env.mails === 0 && await p.isVisible('#pvEnvoyer'));
  await p.evaluate(() => panneauSignature()); await p.waitForTimeout(100);
  ok('panneau : Eva "⏳ lien envoyé" + "Renvoyer le lien"', /lien envoyé, pas encore signé/.test(await p.locator('#sigpad').innerText()) && await p.locator('button:has-text("Renvoyer le lien")').count() === 1);
  ok('À faire : "⏳ Le PV de l\'assemblée attend la signature de Eva Test"', await p.evaluate(() => taches().some(t => /attend la signature de Eva Test/.test(t.t) && t.acts.some(a => /rappelPvDistance/.test(a[1])))));
  // Eva signe (ce que fait la fonction serveur "signer_sig")
  const img = await p.evaluate(() => CURDOC.sigs[1].img);
  await p.evaluate(img => { Object.assign(__rows[0], { statut: 'signe', signe_le: new Date().toISOString(), signature: { img, w: 300, h: 100, nom: 'Eva Test', lu: true, quand: new Date().toISOString(), distance: true, lien: true } }); fermerSigPad(); CURDOC.avertiFermer = true; fermerDoc(); return chargerSignaturesDistance(); }, img);
  await p.waitForTimeout(200);
  ok('À faire : "✍️ Eva Test a signé le PV de l\'assemblée (comptes 2025)" → Voir et ranger', await p.evaluate(() => taches().some(t => /Eva Test a signé le PV de l'assemblée \(comptes 2025\)/.test(t.t) && t.acts[0][1] === 'ouvrirPvSigne(2025)')));
  ok('carte AG : gros bouton "✍️ Ranger le PV signé"', await p.evaluate(() => /Ranger le PV signé<\/button>/.test(carteAG(2025)) && /ouvrirPvSigne\(2025\)/.test(carteAG(2025))));
  await p.evaluate(() => ouvrirPvSigne(2025)); await p.waitForTimeout(500);
  doc = await txt(p);
  ok('PV avec les 3 signatures : "Signé à distance (lien privé) par Eva Test"', await p.evaluate(() => Object.keys(CURDOC.sigs).length === 3) && /Signé à distance \(lien privé\) par Eva Test/.test(doc) && /Tout le monde a signé/.test(await p.locator('#sigpad').innerText()));
  await p.click('#sigRanger'); await p.waitForTimeout(2000);
  const rg = await p.evaluate(async () => { const g = S.sci.ag[2025], v = g.pvSigne, f = S.fichiers.find(x => x.id === v.fichierId), bl = __up[f.chemin];
    return { emp: v.empreinte, calc: await empreinteOctets(bl), texte: v.empreinteTexte === await sha256hex(CURDOC.baseBrut || CURDOC.base), noms: v.signataires.map(x => x.nom + (x.distance ? '*' : '')).join(), manque: v.manque.length, f: { cat: f.cat, bien: f.bienId, nom: f.nom, emp: f.empreinte, chemin: f.chemin }, pvId: g.pvId === f.id, upd: JSON.stringify(__upd), statut: __rows[0].statut, pdf: await bl.text() }; });
  ok('PDF rangé dans les documents de la SCI (compta/) : "PV de l\'assemblée générale 2026 (comptes 2025), signé le 20/05/2026"', rg.f.cat === 'Autre' && rg.f.bien === '' && /^esp-test\/compta\//.test(rg.f.chemin) && rg.f.nom === "PV de l'assemblée générale 2026 (comptes 2025), signé le 20/05/2026" && rg.pvId);
  ok('empreinte SHA-256 du PDF notée = celle du fichier envoyé (recalculée)', rg.emp.length === 64 && rg.emp === rg.calc && rg.f.emp === rg.emp);
  ok('registre : signé par Camille, Dominique, Eva (à distance), rien ne manque ; empreinte du texte gardée', rg.noms === 'Camille Test,Dominique Test,Eva Test*' && rg.manque === 0 && rg.texte);
  ok('le PDF porte la mention "Empreinte SHA-256 du texte signé" et l\'heure', /Empreinte SHA-256 du texte sign/.test(rg.pdf) && /10:00/.test(rg.pdf));
  ok('la signature à distance passe "rangée" sur le serveur', rg.statut === 'range');
  // indépendance des empreintes : calcul Node du hash du même PDF
  const pdfB64 = await p.evaluate(async () => { const v = S.sci.ag[2025].pvSigne, f = S.fichiers.find(x => x.id === v.fichierId); const u = new Uint8Array(await __up[f.chemin].arrayBuffer()); let s = ''; u.forEach(c => s += String.fromCharCode(c)); return btoa(s); });
  ok('empreinte vérifiée hors de l\'appli (Node crypto)', crypto.createHash('sha256').update(Buffer.from(pdfB64, 'base64')).digest('hex') === rg.emp);
  // registre et vérification
  await p.evaluate(() => { fermerSigPad(); closeOverlay(); registreDecisions(); }); await p.waitForTimeout(200);
  const reg = await txt(p);
  ok('registre : "✍️ Signé le 20/05/2026 à 10:00 par Camille Test, Dominique Test, Eva Test (à distance)" + "🔍 Vérifier"', /Signé le 20\/05\/2026 à 10:00 par Camille Test, Dominique Test, Eva Test \(à distance\)/.test(reg) && /Vérifier/.test(reg) && /Empreinte [0-9a-f]{16}…/.test(reg));
  ok('registre, Pourquoi : signature simple, registre papier coté et paraphé toujours nécessaire', /signature électronique simple/.test(reg) && /registre papier/.test(reg));
  await p.evaluate(() => verifierPv(2025)); await p.waitForTimeout(400);
  ok('Vérifier : "✅ Le PDF n\'a pas changé depuis le 20/05/2026"', /Le PDF n'a pas changé depuis le 20\/05\/2026/.test(await p.evaluate(() => document.body.innerText)));
  await p.evaluate(() => { window.__altere = true; return verifierPv(2025); }); await p.waitForTimeout(400);
  ok('PDF modifié : "⚠️ Ce PDF n\'est plus celui qui a été signé"', /n'est plus celui qui a été signé/.test(await p.evaluate(() => document.body.innerText)));
  ok('carte AG : "✅ PV rangé : c\'est fini pour 2025."', await p.evaluate(() => /PV rangé : c'est fini pour 2025/.test(carteAG(2025))));
  // document modifié après l'envoi : refusé
  await p.evaluate(() => { closeOverlay(); __rows.push(Object.assign({}, __rows[0], { id: 'x2', statut: 'signe', cree_le: new Date(Date.now() + 1000).toISOString(), base_html: __rows[0].base_html.replace('Première résolution', 'Première résolution modifiée') })); return ouvrirPvSigne(2025); }); await p.waitForTimeout(300);
  ok('PV modifié depuis l\'envoi : signature refusée', /modifié depuis l'envoi/.test(await p.evaluate(() => document.body.innerText)));
  // page publique de l'associé (lien privé) : lire et signer
  await p.evaluate(img => { closeOverlay(); __rows.length = 0; MODE = 'signataire'; SIGN = { etat: 'ok', doc: { titre: "Procès-verbal de l'assemblée générale (comptes 2025)", base_html: htmlPvAG(2025, optionsPv(2025)), sigs: { 0: { img, nom: 'Camille Test' } }, nom_locataire: 'Eva Test', statut: 'attente' } };
    window.__appel = []; appelSignataire = async c => { __appel.push(c); return { ok: true }; }; render(); }, img);
  await p.waitForTimeout(200);
  const pub = await p.locator('#app').innerText();
  ok('page de l\'associé : le PV avec "Signé par Camille Test" et "✍️ J\'ai lu, je signe"', /J'ai lu, je signe/.test(pub) && /Signé par Camille Test/.test(pub) && /Première résolution/i.test(pub));
  await p.locator('button:has-text("J\'ai lu, je signe")').first().click(); await p.waitForTimeout(300);
  ok('nom pré-rempli : Eva Test', await p.inputValue('#sigNom') === 'Eva Test');
  await p.click('#sigOk'); await p.waitForTimeout(200); ok('sans dessin ni case cochée : rien ne part', await p.evaluate(() => !__appel.length));
  await dessiner(p); await p.check('#sigAccord'); await p.click('#sigOk'); await p.waitForTimeout(400);
  const ap = await p.evaluate(() => __appel[0] || {});
  ok('envoi "signer_sig" avec nom, dessin PNG, accord ; page "✅ Signé, merci !"', ap.action === 'signer_sig' && ap.nom === 'Eva Test' && /^data:image\/png;base64,/.test(ap.img) && ap.accord === true && /Signé, merci/.test(await p.locator('#app').innerText()));
  // mode local sans serveur : le PDF signé est téléchargé et noté dans le registre
  await p.evaluate(() => { MODE = 'local'; SB = null; ESPACE = null; S.sci.ag[2024] = { pv: { date: '2025-06-10', heure: '18:00', lieu: 'au siège social', resultat: 500, affectation: '', modes: { 'Camille Test': 'present', 'Dominique Test': 'absent', 'Eva Test': 'absent', 'Félix Test': 'absent' } } }; save(); render(); return ouvrirPv(2024); });
  await p.waitForTimeout(400);
  doc = await txt(p);
  ok('PV avec 3 absents : "représentant 40 parts sur 100", "Sont absents : Dominique Test (30 parts), Eva Test (20 parts), Félix Test (10 parts)", 1 seul signataire (le gérant, aussi associé)', /représentant 40 parts sur 100/.test(doc) && /Sont absents : Dominique Test \(30 parts\), Eva Test \(20 parts\), Félix Test \(10 parts\)/.test(doc) && await p.evaluate(() => signataires().length === 1));
  await p.click('#dsigner'); await p.waitForTimeout(150); ok('sans signature du gérant : pas de bouton Ranger', !(await p.isVisible('#sigRanger')));
  await p.evaluate(() => dessinerSignature(0)); await p.waitForTimeout(200); await dessiner(p); await p.click('#sigOk'); await p.waitForTimeout(300);
  await p.click('#sigRanger'); await p.waitForTimeout(1500);
  const loc = await p.evaluate(() => ({ dl: window.__dl, v: S.sci.ag[2024].pvSigne, carte: carteAG(2024) }));
  ok('local : PDF signé téléchargé, noté dans le registre (sans fichier rangé), carte "✅ PV signé le 20/05/2026"', /PV-AG-SCI-Les-Tests-2024-signe\.pdf/.test(loc.dl || '') && loc.v && loc.v.empreinte.length === 64 && !loc.v.fichierId && /PV signé le 20\/05\/2026 par 1 personne/.test(loc.carte));
  ok('aucune erreur de page', !errs.length); if (errs.length) console.log(errs);
  await b.close(); console.log(KO ? `\n${KO} échec(s)` : '\nTout est bon'); process.exit(KO ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
