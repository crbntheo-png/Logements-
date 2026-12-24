"""Construit la version installable de l'appli (dossier dist/) à partir de index.html.

Usage : python3 build.py
Lit SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY dans .env (la clé publishable peut être publique).
"""
import datetime, hashlib, json, os, re, shutil
from PIL import Image, ImageDraw

ICI = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ICI, "dist")


def lire_env():
    env = {}
    if os.path.exists(os.path.join(ICI, ".env")):
        with open(os.path.join(ICI, ".env")) as f:
            for ligne in f:
                if "=" in ligne and not ligne.startswith("#"):
                    k, v = ligne.strip().split("=", 1)
                    env[k] = v
    if not env.get("SUPABASE_URL"):
        # Sans .env (nouveau canal) : on reprend la configuration PUBLIQUE de l'appli en ligne (adresse, clé publishable, clés publiques)
        import urllib.request
        page = urllib.request.urlopen(urllib.request.Request("https://sci-gestion-locative.com/", headers={"User-Agent": "Mozilla/5.0 build"}), timeout=30).read().decode("utf-8")
        c = json.loads(re.search(r"window\.APP_SUPABASE = (\{.*?\});", page).group(1))
        env.update({"SUPABASE_URL": c["url"], "SUPABASE_PUBLISHABLE_KEY": c["cle"], "VAPID_PUBLIC": c.get("vapid", ""), "DROPBOX_APP_KEY": c.get("dropbox", "")})
        print("Pas de .env : configuration publique reprise de l'appli en ligne")
    return env


def icone(taille, marge=0.0, fond_plein=False):
    """Maison blanche sur dégradé vert -> bleu nuit (mêmes couleurs que l'appli)."""
    t = taille * 4
    img = Image.new("RGBA", (t, t), (0, 0, 0, 0))
    haut, bas = (11, 122, 100), (15, 27, 45)
    deg = Image.new("RGBA", (t, t))
    px = deg.load()
    for y in range(t):
        for x in range(t):
            k = (x + y) / (2 * t)
            px[x, y] = tuple(int(haut[i] + (bas[i] - haut[i]) * k) for i in range(3)) + (255,)
    masque = Image.new("L", (t, t), 0)
    ImageDraw.Draw(masque).rounded_rectangle([0, 0, t - 1, t - 1], radius=0 if fond_plein else int(t * 0.22), fill=255)
    img.paste(deg, (0, 0), masque)
    d = ImageDraw.Draw(img)
    m = t * (0.26 + marge)
    w = t - 2 * m
    trait = int(t * 0.055)
    toit = [(m, m + w * 0.46), (t / 2, m + w * 0.06), (t - m, m + w * 0.46)]
    d.line(toit, fill="white", width=trait, joint="curve")
    corps = [m + w * 0.14, m + w * 0.40, t - m - w * 0.14, t - m]
    d.line([(corps[0], corps[1]), (corps[0], corps[3]), (corps[2], corps[3]), (corps[2], corps[1])], fill="white", width=trait, joint="curve")
    porte = [t / 2 - w * 0.11, t - m - w * 0.30, t / 2 + w * 0.11, t - m]
    d.line([(porte[0], porte[3]), (porte[0], porte[1]), (porte[2], porte[1]), (porte[2], porte[3])], fill="white", width=trait, joint="curve")
    for (x, y) in toit[::2] + [(corps[0], corps[3]), (corps[2], corps[3])]:
        r = trait / 2
        d.ellipse([x - r, y - r, x + r, y + r], fill="white")
    return img.resize((taille, taille), Image.LANCZOS)


def main():
    env = lire_env()
    ancienne = {}  # date de la version déjà fabriquée, gardée si rien n'a changé
    try: ancienne = json.load(open(os.path.join(DIST, "version.json"), encoding="utf-8"))
    except Exception: pass
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)
    html = open(os.path.join(ICI, "index.html"), encoding="utf-8").read()
    # Numéro de version stable : il ne change que si l'appli (index.html) ou sa fabrication (build.py) change
    source_build = open(os.path.abspath(__file__), encoding="utf-8").read()
    vid = hashlib.sha256((html + source_build).encode("utf-8")).hexdigest()[:7]
    vdate = ancienne.get("date") if ancienne.get("id") == vid else datetime.datetime.now().strftime("%Y-%m-%dT%H:%M")
    VERSION = {"id": vid, "date": vdate}
    config = {"url": env["SUPABASE_URL"], "cle": env["SUPABASE_PUBLISHABLE_KEY"], "vapid": env.get("VAPID_PUBLIC", ""), "dropbox": env.get("DROPBOX_APP_KEY", "")}  # clé d'appli Dropbox : publique (comme l'identifiant Google), vide = bouton caché
    tete = f"""<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0f1b2d">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Gestion SCI">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<script src="supabase.js"></script>
<script>window.APP_SUPABASE = {json.dumps(config)}; window.APP_VERSION = {json.dumps(VERSION)};</script>
"""
    html = html.replace('<meta name="claude:viewport-fit-sides" content="cover">', '<meta name="claude:viewport-fit-sides" content="cover">\n' + tete, 1)
    # la VRAIE fin de page (la dernière) : le code de l'appli peut contenir "</body>" dans un texte (ex. pages d'archive)
    html = """<script>if ("serviceWorker" in navigator) {
  const avait = !!navigator.serviceWorker.controller; let maj = false;
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(r => { setInterval(() => r.update().catch(() => {}), 3600000); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") r.update().catch(() => {}); }); }).catch(() => {}));
  // Nouvelle version installée : on recharge quand l'appli passe en arrière-plan (jamais pendant que tu tapes)
  // et on prévient l'appli tout de suite (bandeau "Nouvelle version prête")
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!avait || maj) return; maj = true; window.MAJ_PRETE = true; dispatchEvent(new Event("maj-prete")); const libre = () => { const o = document.getElementById("overlay"), f = document.getElementById("focus"); return (!o || o.hidden) && (!f || f.hidden); }; const go = () => { if (document.visibilityState === "hidden" && libre()) location.reload(); }; go(); document.addEventListener("visibilitychange", go); });
}</script>
</body>""".join(html.rsplit("</body>", 1))
    open(os.path.join(DIST, "index.html"), "w", encoding="utf-8").write(html)
    shutil.copy(os.path.join(ICI, "vendor", "supabase.js"), os.path.join(DIST, "supabase.js"))
    shutil.copy(os.path.join(ICI, "presentation.html"), os.path.join(DIST, "presentation.html"))
    shutil.copy(os.path.join(ICI, "robots.txt"), os.path.join(DIST, "robots.txt"))
    shutil.copytree(os.path.join(ICI, "donnees"), os.path.join(DIST, "donnees"))  # données publiques (loyers par commune, zones tendues), chargées à la demande  # page d'accueil publique (exigée par Google)
    for f in os.listdir(ICI):  # fichiers de vérification Google Search Console (googleXXXX.html)
        if re.match(r"^google[0-9a-f]+\.html$", f):
            # Cloudflare Pages redirige "x.html" vers "x" (308), ce que Google refuse : on sert le contenu tel quel par une réécriture
            shutil.copy(os.path.join(ICI, f), os.path.join(DIST, "verif-" + f[:-5] + ".txt"))
            open(os.path.join(DIST, "_redirects"), "a").write(f"/{f} /verif-{f[:-5]}.txt 200\n")
    icone(192).save(os.path.join(DIST, "icon-192.png"))
    icone(512).save(os.path.join(DIST, "icon-512.png"))
    icone(512, marge=0.08, fond_plein=True).save(os.path.join(DIST, "icon-maskable-512.png"))
    icone(180, fond_plein=True).convert("RGB").save(os.path.join(DIST, "apple-touch-icon.png"))
    # Écran de démarrage sur iPhone et iPad (sinon écran blanc à l'ouverture)
    ECRANS = [(1290, 2796, 3), (1179, 2556, 3), (1284, 2778, 3), (1170, 2532, 3), (1125, 2436, 3), (1242, 2688, 3), (828, 1792, 2), (1242, 2208, 3), (750, 1334, 2), (640, 1136, 2), (1640, 2360, 2), (1668, 2388, 2), (2048, 2732, 2), (1620, 2160, 2)]
    liens_demarrage = []
    for (w, h, r) in ECRANS:
        im = Image.new("RGB", (w, h), (244, 245, 247)); ic = icone(int(min(w, h) * 0.28), fond_plein=True).convert("RGBA")
        im.paste(ic, ((w - ic.width) // 2, (h - ic.height) // 2 - h // 14), ic)
        nom = f"demarrage-{w}x{h}.png"; im.save(os.path.join(DIST, nom), optimize=True)
        liens_demarrage.append(f'<link rel="apple-touch-startup-image" media="(device-width: {w // r}px) and (device-height: {h // r}px) and (-webkit-device-pixel-ratio: {r}) and (orientation: portrait)" href="{nom}">')
    html = html.replace('<link rel="apple-touch-icon" href="apple-touch-icon.png">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n' + "\n".join(liens_demarrage), 1)
    html = compacter(html)
    open(os.path.join(DIST, "index.html"), "w", encoding="utf-8").write(html)
    manifeste = {
        "name": "Gestion locative",
        "short_name": "Gestion SCI",
        "description": "Loyers, quittances, relances, baux et compta de tes biens.",
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "background_color": "#f4f5f7",
        "theme_color": "#0f1b2d",
        "lang": "fr",
        "id": "./",
        "dir": "ltr",
        "orientation": "any",
        "categories": ["finance", "productivity", "business"],
        "shortcuts": [
            {"name": "Photo d'une facture ou d'un document", "short_name": "Facture / document", "url": "./#ajouter-doc", "icons": [{"src": "icon-192.png", "sizes": "192x192"}]},
            {"name": "Loyers du mois", "short_name": "Loyers", "url": "./#loyers", "icons": [{"src": "icon-192.png", "sizes": "192x192"}]},
            {"name": "À faire", "short_name": "À faire", "url": "./#afaire", "icons": [{"src": "icon-192.png", "sizes": "192x192"}]}
        ],
        # "Partager › Gestion locative" depuis Gmail, WhatsApp, les photos… : reçu par sw.js, déposé dans la boîte à documents
        "share_target": {"action": "./partage-recu", "method": "POST", "enctype": "multipart/form-data",
            "params": {"title": "title", "text": "text", "url": "url", "files": [{"name": "fichiers", "accept": ["application/pdf", "image/*", ".pdf", ".jpg", ".jpeg", ".png", ".heic"]}]}},
        "icons": [
            {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    json.dump(manifeste, open(os.path.join(DIST, "manifest.webmanifest"), "w"), ensure_ascii=False, indent=1)
    version = vid
    json.dump(VERSION, open(os.path.join(DIST, "version.json"), "w", encoding="utf-8"))
    open(os.path.join(DIST, "sw.js"), "w").write(f"""// Garde l'appli disponible même avec une connexion faible. Version {version}
const V = "gestion-{version}";
const FICHIERS = ["./", "./index.html", "./supabase.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(FICHIERS.map(f => new Request(f, {{ cache: "reload" }}))))); self.skipWaiting(); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== "partages" && k !== LIBS).map(k => caches.delete(k))))); self.clients.claim(); }});
// Bibliothèques (PDF, Excel, zip…) : leur adresse contient leur version, elles ne changent jamais. Gardées sur le téléphone
// au premier usage : ouverture plus rapide ensuite, et les PDF se font même sans réseau
const LIBS = "libs-1";
self.addEventListener("fetch", e => {{
  const u = new URL(e.request.url);
  if (e.request.method === "GET" && u.hostname === "cdnjs.cloudflare.com" && e.request.mode === "cors") {{
    e.respondWith(caches.open(LIBS).then(c => c.match(e.request).then(r => r || fetch(e.request).then(r2 => {{ if (r2.ok) c.put(e.request, r2.clone()).catch(() => {{}}); return r2; }}))).catch(() => fetch(e.request)));
    return;
  }}
  // Partager › Gestion locative : les fichiers sont gardés sur le téléphone, l'appli les dépose ensuite dans la boîte à documents
  if (e.request.method === "POST" && u.origin === location.origin && u.pathname.endsWith("/partage-recu")) {{
    e.respondWith((async () => {{
      try {{ const fd = await e.request.formData(), c = await caches.open("partages"); let i = 0;
        for (const f of fd.getAll("fichiers")) {{ if (!f || !f.size) continue;
          await c.put(new Request("./partage/" + Date.now() + "-" + (i++)), new Response(f, {{ headers: {{ "Content-Type": f.type || "application/octet-stream", "X-Nom": encodeURIComponent(f.name || "document") }} }})); }}
      }} catch (x) {{}}
      return Response.redirect("./#partage", 303);
    }})());
    return;
  }}
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("/version.json")) return; // version.json : toujours en ligne
  // Ouverture instantanée : la copie gardée sur l'appareil d'abord, la version en ligne est rangée pour la prochaine fois
  const net = fetch(e.request).then(r => {{ if (r.ok) {{ const c = r.clone(); caches.open(V).then(ca => ca.put(e.request, c)); }} return r; }});
  e.respondWith(caches.match(e.request, {{ ignoreSearch: true }}).then(r => r || net.catch(() => caches.match("./index.html"))));
  e.waitUntil(net.then(() => {{}}, () => {{}}));
}});
// Notifications : loyer reçu, retard, résumé du mois
self.addEventListener("push", e => {{
  let d = {{}}; try {{ d = e.data ? e.data.json() : {{}}; }} catch (x) {{ d = {{ titre: "Gestion locative", texte: e.data ? e.data.text() : "" }}; }}
  e.waitUntil(self.registration.showNotification(d.titre || "Gestion locative", {{ body: d.texte || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || undefined, data: {{ url: d.url || "./" }} }}));
}});
self.addEventListener("notificationclick", e => {{
  e.notification.close(); const url = new URL((e.notification.data || {{}}).url || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({{ type: "window", includeUncontrolled: true }}).then(l => {{ const c = l.find(x => x.url.startsWith(self.registration.scope)); if (c) {{ c.navigate(url).catch(() => {{}}); return c.focus(); }} return clients.openWindow(url); }}));
}});
""")
    open(os.path.join(DIST, "_headers"), "w").write("/manifest.webmanifest\n  Content-Type: application/manifest+json\n/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/version.json\n  Cache-Control: no-store\n/\n  Cache-Control: no-cache\n/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n")
    page_confidentialite(open(os.path.join(ICI, "index.html"), encoding="utf-8").read())
    print("dist/ prêt :", sorted(os.listdir(DIST)))


ESBUILD = ["npx", "--yes", "esbuild@0.24.2"]


def compacter(html):
    """Version en ligne plus légère (environ 15 % de moins à télécharger et à lire par le téléphone) : le code et le style
    sont compactés par esbuild (mêmes noms de fonctions globales, même comportement). index.html, lui, reste lisible.
    Si esbuild n'est pas disponible, la page part telle quelle (rien ne casse, elle est juste un peu plus lourde)."""
    import subprocess
    def esb(code, loader):
        r = subprocess.run(ESBUILD + ["--minify", "--charset=utf8", "--loader=" + loader, "--log-level=error"], input=code, capture_output=True, text=True, encoding="utf-8", timeout=120, check=True)
        return r.stdout.strip()
    try:
        avant = len(html.encode("utf-8"))
        def js(m):
            code = m.group(1)
            if len(code) < 20000: return m.group(0)  # petits scripts (configuration, service worker) : laissés tels quels
            return "<script>" + re.sub(r"</(script)", r"<\\/\1", esb(code, "js"), flags=re.I) + "</script>"
        html = re.sub(r"<script>([\s\S]*?)</script>", js, html)
        html = re.sub(r"<style>([\s\S]*?)</style>", lambda m: "<style>" + esb(m.group(1), "css") + "</style>", html)
        print(f"Page compactée : {avant // 1024} Ko -> {len(html.encode('utf-8')) // 1024} Ko")
    except Exception as e:
        print("⚠️ page non compactée (esbuild indisponible ?) :", str(e)[:200])
    return html


def page_confidentialite(src):
    """Page publique /confidentialite (exigée par Google) : même texte que la page de l'appli (pageLegal)."""
    import re, subprocess
    try:
        a = src.index("const EDITEUR"); b = src.index("function supprimerCompte")
        js = 'const esc = s => String(s ?? "").replace(/[&<>"\']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", \'"\': "&quot;", "\'": "&#39;" }[c]));\n' + src[a:b] + "\nprocess.stdout.write(pageLegal());"
        corps = subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True, timeout=30).stdout
    except Exception as e:
        print("⚠️ page confidentialite non générée :", e); return
    corps = re.sub(r'<a class="back"[^>]*>.*?</a>', "", corps, count=1)
    page = f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Confidentialité · Gestion locative</title><meta name="description" content="Règles de confidentialité et mentions légales de l'appli Gestion locative.">
<style>:root{{--bg:#f4f5f7;--card:#fff;--tx:#14181f;--mu:#5b6472;--ac:#0f6b4f}}@media (prefers-color-scheme:dark){{:root{{--bg:#0f1216;--card:#191d23;--tx:#e9edf2;--mu:#9aa4b2;--ac:#4cc79a}}}}
body{{margin:0;background:var(--bg);color:var(--tx);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}}main{{max-width:760px;margin:0 auto;padding:24px 16px 48px}}
h1{{font-size:28px;margin:0 0 4px}}.head p{{color:var(--mu);margin:0 0 20px}}.card{{background:var(--card);border-radius:16px;padding:18px 20px;margin:0 0 14px;box-shadow:0 1px 3px rgba(0,0,0,.06)}}
h2{{font-size:18px;margin:0 0 8px}}a{{color:var(--ac)}}.note{{color:var(--tx)}}.haut{{margin:0 0 18px}}</style></head>
<body><main><p class="haut"><a href="/">← Ouvrir l'appli</a></p>{corps}</main></body></html>"""
    open(os.path.join(DIST, "confidentialite.html"), "w", encoding="utf-8").write(page)


if __name__ == "__main__":
    main()
