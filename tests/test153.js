// Accessibilité mesurée (WCAG 2.1 AA) sur téléphone 390 px, thème clair et sombre, mode local (FAKE de test2) :
// axe-core (tests/vendor/axe, rempli par sh tests/prepare.sh) + mesures maison : contraste réel (dégradés compris),
// zoom 200 % (écran de 195 px) sans débordement, fenêtres (focus dedans, Tab qui tourne, Échap, retour du focus),
// messages annoncés (zone "status"), titre de l'onglet, lien "Aller au contenu", langue, code de connexion expiré.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let FAKE = fs.readFileSync(__dirname + '/test2.js', 'utf8').split('const FAKE = `')[1].split('`;')[0];
const AXE_F = __dirname + '/vendor/axe/package/axe.min.js', AXE = fs.existsSync(AXE_F) ? fs.readFileSync(AXE_F, 'utf8') : null;
let ok = 0, ko = 0; const t = (c, m) => { c ? ok++ : ko++; console.log((c ? 'OK ' : 'KO ') + m); };
const URL = 'file://' + path.join(__dirname, '..', 'index.html');

// Mesures maison, exécutées dans la page
const MAISON = () => {
  const parse = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; };
  const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (h, b) => { const a = h[3]; return [h[0] * a + b[0] * (1 - a), h[1] * a + b[1] * (1 - a), h[2] * a + b[2] * (1 - a), 1]; };
  const fonds = el => { const couches = [];
    for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e), bi = cs.backgroundImage;
      if (bi && bi !== 'none' && /gradient/.test(bi)) { const cols = (bi.match(/rgba?\([^)]+\)/g) || []).map(parse); couches.push({ grad: cols, bg: parse(cs.backgroundColor) }); if (cols.every(c => c[3] >= .95)) break; }
      const bg = parse(cs.backgroundColor); if (bg && bg[3] > 0) { couches.push({ col: bg }); if (bg[3] >= .99) break; } }
    let res = [parse(getComputedStyle(document.documentElement).backgroundColor) || [255, 255, 255, 1]]; if (res[0][3] === 0) res = [[255, 255, 255, 1]];
    for (let i = couches.length - 1; i >= 0; i--) { const c = couches[i]; res = c.col ? res.map(r => mix(c.col, r)) : res.flatMap(r => c.grad.map(g => mix(g, c.bg && c.bg[3] ? mix(c.bg, r) : r))); }
    return res; };
  const vis = e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && !e.closest('[hidden],[aria-hidden=true],.sr-only'); };
  const out = { contraste: [], deborde: [] }, vus = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim().length > 1 ? 1 : 2 }); let n;
  while ((n = w.nextNode())) { const el = n.parentElement; if (!el || vus.has(el) || !vis(el) || /^(SCRIPT|STYLE|OPTION)$/.test(el.tagName) || el.closest('#pdfstage,svg,button:disabled,[disabled],[aria-disabled=true],.paper')) continue; vus.add(el);
    const cs = getComputedStyle(el), fg = parse(cs.color); if (!fg) continue; let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; if (op < .2) continue;
    const bgs = fonds(el), r = Math.min(...bgs.map(b => ratio(mix([fg[0], fg[1], fg[2], fg[3] * op], b), b)));
    const px = parseFloat(cs.fontSize), grand = px >= 24 || (+cs.fontWeight >= 700 && px >= 18.66), seuil = grand ? 3 : 4.5;
    if (r < seuil - 0.01) out.contraste.push(`${r.toFixed(2)}<${seuil} "${n.nodeValue.trim().slice(0, 30)}" (${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]})`); }
  const W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) out.deborde.push('page ' + document.documentElement.scrollWidth + ' px > ' + W);
  return out; };

(async () => {
  const b = await chromium.launch(); const errs = [];
  if (!AXE) console.log('ℹ️ axe-core absent (sh tests/prepare.sh) : seulement les mesures maison');
  const ouvrir = async (vp, theme) => { const p = await b.newPage({ viewport: vp, colorScheme: theme });
    p.on('pageerror', e => errs.push(e.message));
    await p.route(/accounts\.google\.com\/gsi|unpkg|jsdelivr|cdnjs|geopf|fonts\.g|insee/, r => r.abort());
    await p.addInitScript(FAKE); await p.goto(URL); await p.waitForTimeout(600); await p.evaluate(() => { S = demo(); save(); }); return p; };
  const ECRANS = [['accueil', '#locataires'], ['à faire', '#afaire'], ['biens', '#biens'], ['docs', '#docs'], ['compta', '#compta'], ['réglages (tout ouvert)', '#reglages'], ['fiche locataire', 'bail'], ['fiche logement', 'bien'], ['aide', '#aide'], ['mentions légales', '#legal'],
    ['fenêtre logement', 'modalbien'], ['fenêtre +', 'ajout'], ['fenêtre dépense', 'depense'], ['recherche', 'recherche'], ['point du mois', 'point'], ['connexion', 'connexion'], ['code expiré', 'expire'], ['nouvel espace', 'espace']];
  const aller = (p, e) => p.evaluate(async e => {
    const att = ms => new Promise(r => setTimeout(r, ms));
    if (!document.getElementById('overlay').hidden) closeOverlay(); if (!document.getElementById('focus').hidden) { if (POINT) fermerPoint(); else fermerRecherche(); }
    if (MODE !== 'local' && MODE !== 'partage') { MODE = window.__mode0; render(); }
    window.__mode0 = window.__mode0 || MODE;
    if (e === 'bail') location.hash = '#bail-' + S.baux[0].id; else if (e === 'bien') location.hash = '#bien-' + S.biens[0].id;
    else if (e === 'modalbien') editBien(S.biens[0].id); else if (e === 'ajout') ajoutRapide(); else if (e === 'depense') editDepense(); else if (e === 'recherche') ouvrirRecherche();
    else if (e === 'point') { location.hash = '#locataires'; await att(300); lancerPoint(); }
    else if (e === 'connexion' || e === 'expire') { MODE = 'connexion'; CONNEXION = e === 'expire' ? { etape: 'code', email: 'moi@exemple.fr', parCode: true, erreur: 'expire' } : { etape: 'email', email: '', parCode: true }; render(); }
    else if (e === 'espace') { MODE = 'nouvel-espace'; render(); }
    else location.hash = e;
    await att(700);
    if (e === '#reglages') { document.querySelectorAll('#app details').forEach(d => d.open = true); await att(300); }
  }, e);

  for (const theme of ['light', 'dark']) {
    const p = await ouvrir({ width: 390, height: 844 }, theme);
    t(await p.evaluate(() => document.documentElement.lang) === 'fr', `${theme} : langue de la page = fr`);
    const axeV = {}, contr = {};
    for (const [nom, e] of ECRANS) {
      await aller(p, e);
      if (AXE) { if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ content: AXE });
        const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'], resultTypes: ['violations'] })).violations.map(v => v.id + ' ×' + v.nodes.length + ' (' + v.nodes[0].target.join(' ') + ')'));
        v.forEach(x => { (axeV[x.split(' ')[0]] = axeV[x.split(' ')[0]] || []).push(nom + ' : ' + x); }); }
      const m = await p.evaluate(MAISON); m.contraste.forEach(x => { contr[x] = contr[x] || nom; });
    }
    if (AXE) t(!Object.keys(axeV).length, `${theme} : axe-core, aucune violation WCAG 2.1 A/AA sur ${ECRANS.length} écrans${Object.keys(axeV).length ? ' → ' + Object.values(axeV).map(L => L.slice(0, 2).join(' | ')).join(' || ') : ''}`);
    t(!Object.keys(contr).length, `${theme} : contraste des textes ≥ 4,5 (3 pour les grands), dégradés compris${Object.keys(contr).length ? ' → ' + Object.entries(contr).slice(0, 6).map(([k, v]) => v + ' ' + k).join(' ; ') : ''}`);
    // Toast : texte et bouton "Annuler" lisibles
    await aller(p, '#locataires');
    const toastC = await p.evaluate(MAISON => { toast('Loyer noté'); return new Function('return (' + MAISON + ')()')().contraste.filter(x => /Loyer noté/.test(x)); }, MAISON.toString());
    t(!toastC.length, `${theme} : message en bas d'écran lisible ${toastC.join(' ')}`);
    await p.close();
  }

  // Zoom 200 % : un téléphone de 390 px zoomé à 200 % = 195 px de large. Rien ne doit dépasser à droite.
  { const p = await ouvrir({ width: 195, height: 422 }, 'light'); const dep = [];
    for (const [nom, e] of ECRANS) { await aller(p, e); const m = await p.evaluate(MAISON); if (m.deborde.length) dep.push(nom + ' (' + m.deborde[0] + ')'); }
    t(!dep.length, `zoom 200 % (195 px) : rien ne dépasse à droite ${dep.join(', ')}`); await p.close(); }

  // Clavier, fenêtres, annonces
  { const p = await ouvrir({ width: 390, height: 844 }, 'light');
    await aller(p, '#biens');
    // lien "Aller au contenu" : 1er arrêt du clavier, visible quand il a le focus
    await p.keyboard.press('Tab');
    const saut = await p.evaluate(() => { const a = document.activeElement; return { txt: a.textContent, vis: a.getBoundingClientRect().top >= 0 }; });
    t(saut.txt === 'Aller au contenu' && saut.vis, `1er Tab : "Aller au contenu", visible (${saut.txt})`);
    await p.keyboard.press('Enter'); t(await p.evaluate(() => document.activeElement.id) === 'app', 'Entrée sur "Aller au contenu" : le focus va au contenu');
    // titre de l'onglet = page en cours
    t(/^Biens · /.test(await p.title()), `titre de l'onglet : "${await p.title()}"`);
    // contour de focus visible sur un bouton atteint au clavier
    const contour = await p.evaluate(() => { const x = document.querySelector('#app button:not([disabled])'); x.focus(); return getComputedStyle(x).outlineStyle + ' ' + getComputedStyle(x).outlineWidth; });
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab');
    const contour2 = await p.evaluate(() => { const x = document.activeElement, cs = getComputedStyle(x); return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 || /0px 0px 0px [3-9]px/.test(cs.boxShadow); });
    t(contour2, `focus visible au clavier (${contour})`);
    // fenêtre ouverte depuis un bouton : focus dedans, Tab tourne dedans, Échap ferme, focus rendu au bouton
    const opener = await p.evaluate(() => { const x = [...document.querySelectorAll('#app button')].find(b => /editBien\(/.test(b.getAttribute('onclick') || '')) || [...document.querySelectorAll('#app [onclick*="editBien"]')][0]; x.setAttribute('data-test', 'ouvreur'); x.focus(); return x.textContent.trim().slice(0, 30); });
    await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    const dedans = await p.evaluate(() => document.getElementById('overlay').contains(document.activeElement));
    t(dedans, `fenêtre ouverte (depuis "${opener}") : le focus est dedans`);
    let sorti = false; for (let i = 0; i < 60; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => document.getElementById('overlay').contains(document.activeElement)))) { sorti = true; break; } }
    t(!sorti, 'Tab ×60 : le focus ne sort jamais de la fenêtre');
    await p.keyboard.press('Shift+Tab'); t(await p.evaluate(() => document.getElementById('overlay').contains(document.activeElement)), 'Maj+Tab : reste dans la fenêtre');
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    const apres = await p.evaluate(() => ({ ferme: document.getElementById('overlay').hidden, retour: document.activeElement && (document.activeElement.getAttribute('onclick') || '').includes('editBien') }));
    t(apres.ferme && apres.retour, `Échap ferme la fenêtre et le focus revient sur le bouton d'origine (${JSON.stringify(apres)})`);
    // rôle dialog + nom sur toutes les fenêtres essayées
    const roles = []; for (const e of ['modalbien', 'ajout', 'depense', 'recherche', 'point']) { await aller(p, e); roles.push(await p.evaluate(() => { const d = document.querySelector('#overlay:not([hidden]) [role=dialog], #focus:not([hidden]) [role=dialog]'); return d && d.getAttribute('aria-modal') === 'true' && !!(d.getAttribute('aria-label') || d.getAttribute('aria-labelledby')); })); }
    t(roles.every(Boolean), `fenêtres : role="dialog", aria-modal et un nom (${roles})`);
    // Échap ferme aussi la recherche et le point du mois
    await aller(p, 'recherche'); await p.keyboard.press('Escape'); t(await p.evaluate(() => document.getElementById('focus').hidden), 'Échap ferme la recherche');
    // la recherche est une liste à flèches lue par les lecteurs d'écran
    await aller(p, 'recherche'); await p.keyboard.press('ArrowDown');
    const cb = await p.evaluate(() => { const i = document.getElementById('srq'); return { role: i.getAttribute('role'), nom: i.getAttribute('aria-label'), act: i.getAttribute('aria-activedescendant'), sel: (document.querySelector('#srres [aria-selected=true]') || {}).id }; });
    t(cb.role === 'combobox' && cb.nom && cb.act === 'sr-1' && cb.sel === 'sr-1', `recherche : combobox nommé, flèche ↓ annoncée (${JSON.stringify(cb)})`);
    await p.keyboard.press('Escape');
    // toasts annoncés
    const ann = await p.evaluate(async () => { toast('Paiement enregistré'); await new Promise(r => setTimeout(r, 200)); const a = document.getElementById('annonce'); return { role: a.getAttribute('role'), live: a.getAttribute('aria-live'), txt: a.textContent }; });
    t(ann.role === 'status' && ann.live === 'polite' && ann.txt === 'Paiement enregistré', `message annoncé aux lecteurs d'écran (${JSON.stringify(ann)})`);
    // bulle "C'est quoi ?" : Échap la ferme sans fermer la fenêtre dessous
    await aller(p, 'modalbien');
    const bulle = await p.evaluate(async () => { cestQuoi('pno'); await new Promise(r => setTimeout(r, 120)); const dans = document.getElementById('bulle').contains(document.activeElement); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 120)); return { dans, bulle: document.getElementById('bulle').hidden, fenetre: !document.getElementById('overlay').hidden, retour: document.getElementById('overlay').contains(document.activeElement) }; });
    t(bulle.dans && bulle.bulle && bulle.fenetre && bulle.retour, `bulle "C'est quoi ?" : focus dedans, Échap la ferme seule, focus rendu à la fenêtre (${JSON.stringify(bulle)})`);
    // code de connexion expiré : message clair et bouton pour en recevoir un nouveau (pas d'impasse)
    await aller(p, 'expire');
    const ex = await p.evaluate(() => ({ msg: (document.querySelector('.auth-err[role=alert]') || {}).innerText || '', btn: !!document.getElementById('auth_renvoi'), duree: /valable 10 minutes/.test(document.querySelector('.auth-card').innerText) }));
    t(/expiré/.test(ex.msg) && /Recevoir un nouveau code/.test(ex.msg) && ex.btn && ex.duree, `code expiré : "${ex.msg.replace(/\n/g, ' / ')}", durée 10 min annoncée`);
    await p.close(); }

  const graves = errs.filter(m => !/Failed to load|net::|is not defined: google|gis is not defined/.test(m));
  t(!graves.length, 'aucune erreur JavaScript ' + graves.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
