# Reprendre le travail sur l'appli « Gestion locative »

> **Avant toute chose : lire aussi `JOURNAL.md`** (ce qui a été fait par les autres sessions et ce qui reste à faire), et le mettre à jour en fin de session.

Ce fichier sert à une nouvelle session Claude Code (ou à un humain) pour comprendre l'appli en 5 minutes et continuer à la faire évoluer.

## En bref

- Appli en ligne : https://gestion-locative-sci.pages.dev (hébergée sur Cloudflare Pages)
- L'ancienne adresse https://gestion-locative-sci.netlify.app redirige vers la nouvelle.
- Tout le code de l'appli est dans **`index.html`** (HTML + CSS + JavaScript, sans framework).
- **`build.py`** fabrique la version installable dans `dist/` (icônes, manifeste, service worker, configuration Supabase). Il **compacte** aussi le code et le style de `dist/index.html` avec esbuild (`npx esbuild`, environ 20 % de moins ; `index.html` reste lisible ; sans esbuild la page part non compactée, avec un avertissement). Pour chercher dans le code, lire `index.html`, pas `dist/`.
- **Vitesse d'ouverture** (`node tests/vitesse.js`, après `python3 build.py`) : téléphone 390 px, 4G lente, processeur ralenti x4. Ce qui la garde rapide : la bibliothèque PDF (jsPDF) n'est plus chargée en tête de page mais en arrière-plan une fois l'appli affichée (`libJsPdf`, attendue au besoin par `pdfDe()` ; `fairePdf()` reste synchrone pour les tests) ; à l'ouverture, la copie de la dernière visite s'affiche **avant** de demander quoi que ce soit au serveur, même si la connexion doit être renouvelée (plus d'une heure) ou sans réseau (`bootSupabase`) ; le service worker garde les bibliothèques de cdnjs sur le téléphone (cache `libs-1`, chargées avec `crossOrigin`), donc PDF possibles hors ligne.
- **`deploy.sh`** = `build.py` + publication sur Cloudflare Pages.

## Les briques

| Brique | Rôle | Où |
|---|---|---|
| Supabase (projet `bcfcrqmpeyaoovluvhhn`) | Comptes (connexion par code e-mail), données, photos, documents, fonctions serveur | `supabase/*.sql`, `supabase/functions/` |
| Brevo | Codes de connexion de secours + alertes au membre lui-même sans Gmail (point du mois le 5, problème signalé…), depuis l'adresse de l'appli (notifier, `envoyerParAppli`). Jamais vers un locataire. | clé dans le coffre (vault) Supabase |
| Gmail (connexion Google, droit « envoyer » seulement) | Envoi depuis l'adresse de chaque utilisateur | fonction `supabase/functions/envoyer-gmail` |
| Pennylane | Lecture du compte bancaire de l'espace GTP INVEST, toutes les heures | `supabase/banque.sql` (tâche planifiée `banque-synchro`) |
| Cloudflare Pages | Hébergement | `deploy.sh` |

### Données

Une table générique `docs` (espace_id, coll, doc_id, data jsonb), protégée par RLS : chaque **espace** ne voit que ses données.
Collections : `biens`, `baux`, `paiements`, `depenses`, `relances`, `rappels`, `taxes`, `edl`, `fichiers`, `meta`.
Autres tables : `espaces`, `membres`, `invitations`, `banque`, `banque_comptes`, `banque_liens`, `gmail_comptes`, `signalements`, `envois`.
Stockage : buckets privés `photos` (états des lieux) et `documents` (fichiers des biens), rangés par `<espace_id>/…`.

L'espace réel de la SCI : **GTP INVEST**, id `1be09613-be2e-49f7-85ca-583ebecc723c`.

### Règles importantes (voulues par le propriétaire)

- **Nouveau locataire, mois en cours** : suivi par défaut (`suiviInitial`). Si sa date de paiement est déjà passée à la création, il n'est pas compté en retard d'office : `b.moisAConfirmer` + question "Déjà payé ?" (fenêtre après l'enregistrement, carte de l'accueil, tête de la fiche, tâche `conf-`) ; "Oui" = payé, "Pas encore" = compté. `echeance()` n'est pas touchée. Fiche : le mois à venir est sous "Prochain loyer", avec "Payé d'avance" et "Autre montant…" (jamais de bouton vert). "Oui, il a payé" sur un mois devenu clôturé : paiement daté du 1er jour ouvert. Détail : `docs/loyers.md`.
- **Charges au forfait** : `chargesForfait(b)` = forfait choisi ou bail mobilité (jamais de régularisation, art. 25-18). **Ordures ménagères** : "jamais" sur un bail qui les paie chaque mois → message + avenant "Les retirer de ses charges" (`teomMensuel.fin`) ; une part n'est jamais reliée à un virement de la CAF ; virement d'un colocataire reconnu, sinon "Choisir le virement" (`lierPartMain`). Connecteur : `pourquoi` des tâches (calcul et date limite de la révision IRL). Détail : `docs/loyers.md`.
- **Équipements lus dans les papiers** (`detecterEquipements`, après la lecture du Drive, 1 fois par 24 h au plus) : VMC, cheminée / poêle et chauffage du logement lus dans le texte du DPE, de l'audit, de la synthèse, de l'état des lieux ou du bail (pdf.js, jamais l'IA), 8 papiers au plus par passage, jamais relus (`bi.equipLus`), seulement les champs jamais réglés à la main (`bi.equipMain`), trace `bi.equipAuto`, via `saveAuto()`. Détail : `docs/loyers.md`.

- **Débutant (audit "propriétaire novice", 18/12)** : un seul guide de démarrage = `etapesGuide()` (chaque étape a une clé `k`). La carte de l'accueil (`guideCompact`), la page `#demarrage` (`pageDemarrage`) et le lien de l'Aide montrent les mêmes étapes et le même compteur ; une étape faite à la main compte, "Plus tard" la passe (`S.faits["dem-"+k]`), aucun ordre imposé. Google Drive est une carte facultative en haut de `#demarrage` (`carteDriveDemarrage` : bilan IA → locataires depuis leurs baux → fiches), plus une étape. Connexion sur téléphone : le formulaire d'abord, l'installation est une ligne repliée en dessous ; le bandeau d'installation n'apparaît qu'après un premier succès (premier "A payé" ou première quittance, `premierSucces()`), une seule fois. Mode "en mon nom" (`estPerso()`) : Réglages › Tes infos cache SIREN, régime, SCI familiale et associés (classes `sci-seul`, `pour-sci` / `pour-perso` : les valeurs restent dans le formulaire). Drive : une seule méthode visible (partage du dossier, gros "📋 Copier l'adresse"), le fichier par fichier sous "Plus". Gmail refusé par Google (`access_denied`, ou fenêtre fermée → "Google a bloqué ?") : `gmailPasOuvert()` propose d'envoyer la dernière quittance par partage. Nom par défaut : "Gestion locative" (le manifeste garde `short_name` "Gestion SCI" pour ne pas changer l'icône déjà installée).
- **Audit téléphone n° 2 (24/12, `tests/test151.js`)** : fiche du locataire : `tachesFiche(T)` = `corpsTaches(T, true)` (même regroupement que la page À faire dès 3 tâches du même genre, sans le bouton "Envoyer les N quittances" de tous les locataires), 3 visibles, le reste sous "Voir les N autres choses à faire". Fiche du logement : `carteACompleter` après les chiffres (occupant, loyer). Compta › Résumé d'une SCI à l'IS avec bilan de départ : la 4e case s'appelle "Entrées − sorties" (argent) et renvoie à Comptable ("Résultat des comptes", `compteResultat(y).avantIS`). Carte Comptes : quand "Déclarer en ligne" est là, Compte de résultat et Bilan passent dans "Plus" ; contribution sur les loyers à 0 = une ligne `.crl-rien` ; `carteAG` juste sous la carte Comptes. Vente pas encore enregistrée : "Enregistrer la vente" en bouton simple + "Fermer" (c'est d'abord une simulation). Espace locataire : 6 mois de quittances, le reste replié (les demandes restent tout en haut). Tous les replis (`details.pq`, `.pli`, `.pli-mini`, `.surv`) font 44 px de haut. `.pose-q` sur `var(--surface)` (était blanc en mode sombre).
- **Espace locataire v2 (24/12, `tests/test155.js`)** : `donneesPortail(b)` publie `v: 2` : `impayes` (mois en retard / étalés), `plan`, `prochain.ref` / `refRetard` (`refVirement` : "LOYER MM-AAAA NOM", 35 caractères), `paiements` (36 derniers, depuis `suiviDepuis`, moyen de paiement), quittances sur 36 mois, `revision` (`revisionPortail` : date anniversaire, art. 17-1), `fin` (`finBailPortail` : départ, fin mobilité/étudiant ou renouvellement), `moi` (son e-mail et téléphone), `coordAttente`. IBAN publié comme avant, sauf si `S.sci.ibanMasque` (case "Masquer mon IBAN dans l'espace locataire" dans Réglages › La SCI et dans la fenêtre "Espace locataire"). Page : situation d'abord (`#loc_situ` : "Vous êtes à jour ✓" ou "Reste à payer" mois par mois, "Pour payer"), logement + bail, quittances avec "⬇️ Télécharger mes N quittances" (`toutesQuittancesLocataire` : .zip JSZip), "Mes paiements", "Mes coordonnées" (`coordLocataire` → fonction `locataire` action **`coordonnees`**, à déployer avec `notifier`). Côté propriétaire : `rangerDepot` → `b.coordProposees` (rien n'est remplacé), tâche `coord-<bail>-<dépôt>` "📇 X a changé son e-mail" : "✓ Mettre à jour sa fiche" / "Refuser" (`validerCoord`).
- **Rendez-vous du mois (24/12, `tests/test156.js`)** : sans banque branchée, à partir du 3 et tant que `fait("rel-"+CUR)` n'est pas posé, la tâche `rel-` "📄 Donne ton relevé de <mois> (1 min)" est la 1re ligne de l'accueil (`aFaireCourt` : `rdv`, ajoutée aux 3 lignes, ne cache rien). Après `revueReleve` : `apresReleve` → "📄 Envoyer les N quittances" = `envoyerToutesQuittances(seules)` limitée aux loyers du relevé (liste à vérifier, "Voir" chacune, rien ne part sans "Oui"). Relevé déjà entièrement connu : le rendez-vous est quand même fait.

- **Déclarer sans comptable (SCI)** : `declarerEnLigne(y)` = écran pas à pas de la saisie en ligne gratuite (EFI) sur impots.gouv, cases lues dans la liasse de l'appli (`casesLiasse`, une seule source : `liasseIS`), cochées et gardées dans `S.sci.efi[y]` ; `comparerComptable(y)` compare case par case avec le PDF du comptable (Drive ou choisi) ; `preparerAG(y)` = convocation + rapport du gérant + résolutions (`S.sci.ag[y]`, délai `S.sci.delaiConvoc`), `registreDecisions()`, carte `carteAG(y)`. Détail et sources : `docs/compta.md`.
- **Lecture IA d'un bilan scanné (23/12, fonction `ia` action "bilan" PAS déployée)** : `iaLitBilan()` (serveur qui répond `lit_bilan`, propriétaire, crédits) puis `lireBilanIA(blob, type, nom, codes)` (envoie le PDF lui-même, rend `{ cases, an, rem, ia }`). Sert au bilan de départ (`lireBilanComptable(1)` choisi à la main, `lireBilanComptable(2)` = le bilan du Drive, au geste) et à `comparerComptable` (codes = cases de la liasse de l'appli, réponse dans `autres`). Tant que la fonction n'est pas déployée : rien ne change (recopie à la main).
- **Vente d'un bien (22/12)** : fiche du logement ou de l'immeuble › Plus › "🏷️ Vendre : combien je toucherais ?" (`vendreBien`) : simulation en direct, rien n'est enregistré avant "Enregistrer la vente" (date passée seulement). Enregistrée : `bi.vente`, prêts cochés soldés à la date (`p.rembourseLe`, `coupePret` coupe le tableau). SCI à l'IS : le bien sort des comptes (`sortiesImmo`, 290/300, liasse, FEC) ; IR / nom propre / LMNP : calcul de la plus-value des particuliers (le notaire déclare). Report en arrière des déficits, exercice de plus ou moins de 12 mois, 2033-E, case 195, relevés 2571/2572 : voir docs/compta.md.
- **PV d'AG signé au doigt (24/12, test152 ; fonctions `locataire` et `notifier` + `supabase/signature_associe.sql` PAS déployés)** : `pvAG(y)` garde les choix dans `S.sci.ag[y].pv` (date, heure, lieu, résultat, affectation, `modes` par associé : present / absent / distance / "pr:Nom" = procuration) ; `ouvrirPv(y)` rouvre le PV (`htmlPvAG`) avec les signatures sur place gardées (`pvSur`, empreinte du texte). Cases de signature : blocs `.sign.sign-pv` (gérant = président de séance, puis associés présents sauf le gérant, puis associés qui votent par écrit) lus par `casesSig` (bail, EDL, avenant : 1er bloc `.sign`, inchangé ; une colonne vide n'est plus un signataire). À distance : `envoyerPvDistance(i)` = ligne `signatures_distance` (bail_id `ag-AAAA`, `jeton_hash`), lien `#signer=JETON` (jeton gardé dans `S.sci.ag[y].pvLiens`), message montré et modifiable avant `partagerTexte` ; page publique `pageSignataire` (MODE "signataire") ; `ouvrirPvSigne(y)` fusionne les signatures (refus si le texte a changé) ; `rangerPvSigne` : PDF dans les documents de la SCI (`ESPACE/compta/`), empreinte SHA-256 du PDF dans `S.sci.ag[y].pvSigne` et sur la fiche du document, `verifierPv(y)` depuis le registre. Mode local : PDF téléchargé + noté. Le rapport du gérant se signe et se range aussi (documents de la SCI, `o.sciDoc`).
- **Aucun e-mail ne part sans validation** : aperçu, destinataire modifiable, puis bandeau « Oui, envoyer ».
- **L'appli n'envoie jamais d'e-mail par un serveur commun** : seulement depuis le Gmail branché de chacun (droit « envoyer » seulement).
- **Drive** : droit `drive.file` uniquement (sélecteur Google), jamais la lecture de tout le Drive.
- Les dépenses lues dans la banque sont **proposées**, jamais enregistrées sans validation.
- **Périodes clôturées (mois, exercice IS)** : le serveur ignore sans erreur une écriture dedans (`a_docs_cloture` en ligne ; `a_docs_exercice_fige` prêt dans `supabase/exercices_figes.sql`, pas appliqué). `ecrireSupabase` le voit (la ligne ne revient pas dans la réponse de l'`upsert` / du `delete`, demandées avec `.select("coll, doc_id")`) et appelle `refusServeur` : pas de renvoi (la file est vidée), l'écran reprend ce que le serveur a, la saisie est gardée sur le téléphone (`gestion-sci-refus-<espace>`), message "🔒 … pas enregistré" + "Voir" (`voirRefus`, "Refaire au 1er jour ouvert" pour un ajout : `refaireRefus`). Rien n'est dit pour l'appli toute seule (`saveAuto`).
- Textes en français simple, tutoiement, guillemets droits.
- Mobile d'abord : tester en 390 × 844.

## Les clés (fichier `.env`, jamais dans Git)

Le fichier `.env` n'est **pas** dans le dépôt. L'appli en ligne n'en a pas besoin pour fonctionner : les clés utilisées par le serveur (Brevo, Pennylane, Gmail) sont dans le coffre (vault) de Supabase. Le `.env` ne sert qu'à **modifier et publier** l'appli. Le recréer à la racine du projet avec ces noms :

Où retrouver chaque clé :
- Supabase (URL, clés publishable et secret) : https://supabase.com/dashboard/project/bcfcrqmpeyaoovluvhhn/settings/api-keys
- Jeton d'administration Supabase (`SUPABASE_ACCESS_TOKEN`) : https://supabase.com/dashboard/account/tokens (en créer un nouveau)
- Cloudflare (`CLOUDFLARE_TOKEN`, droit « Cloudflare Pages : Edit ») : https://dash.cloudflare.com/profile/api-tokens — `CLOUDFLARE_ACCOUNT_ID` = `ad8f78937df88f2398700f8584351cfc`
- Brevo (`BREVO_API_KEY`) : https://app.brevo.com/settings/keys/api — `BREVO_SENDER` = l'adresse d'expéditeur validée
- Pennylane (`PENNYLANE_TOKEN`) : Pennylane › Paramètres › Connectivité › Développeurs

Le strict minimum pour modifier et publier : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `CLOUDFLARE_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

Liste complète :

```
SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, SUPABASE_JWKS_URL,
SUPABASE_DB_HOST, SUPABASE_DB_PORT, SUPABASE_DB_NAME, SUPABASE_DB_USER,
SUPABASE_ACCESS_TOKEN (jeton d'administration Supabase « sbp_… »),
BREVO_API_KEY, BREVO_SENDER,
CLOUDFLARE_TOKEN, CLOUDFLARE_ACCOUNT_ID,
PENNYLANE_TOKEN,
NETLIFY_TOKEN, NETLIFY_SITE_ID (ancienne adresse seulement), APP_URL
```

Dans une session Claude Code en ligne, l'environnement doit autoriser ces adresses :
`bcfcrqmpeyaoovluvhhn.supabase.co`, `api.supabase.com`, `api.brevo.com`, `api.cloudflare.com`, `gestion-locative-sci.pages.dev`, `app.pennylane.com` (et `api.netlify.com` pour l'ancienne adresse).

## Commandes utiles

```sh
python3 build.py                 # fabrique dist/
./deploy.sh                      # fabrique et publie sur Cloudflare
sh tests/prepare.sh              # une fois : bibliothèques et photos pour les tests
set -a; . ./.env; set +a         # charge les clés pour les tests serveur
python3 tests/sql.py "select 1"  # requête SQL sur Supabase (via le jeton d'administration)
```

Appliquer un fichier SQL : `python3 tests/sql.py supabase/banque.sql`.

Importer ses données (Biens › 📊 Depuis un tableur en mode local ; partout : bouton + › "Mes données (Excel, Rentila…)", Réglages › Sauvegarde et import ; `importTableur`) : sans IA, rien n'est envoyé. `preparerImport` lit toutes les feuilles (xlsx/ods/csv ; CSV `;` `,` ou tabulation, UTF-8 ou vieux Windows), trouve la ligne des titres et reconnaît les colonnes par leur nom (`champImport`, `IMP_REGLES` : français, anglais, variantes), les montants "1 234,56 €" (`montantImp`), les dates JJ/MM/AAAA, ISO, Excel, "1er sept. 2025" (`dateImp`) et les mois (`moisImp`). Sorte de feuille devinée : logements, locataires (baux), contacts, mouvements (paiements et dépenses, triés par la catégorie, le signe, crédit/débit ou le nom de la feuille). Export Rentila reconnu (feuilles Biens, Locataires, Locations, Finances ; mode "📦 Je viens de Rentila" avec les 3 gestes dans Rentila). `planImport` : doublons avec l'existant (même nom de logement, même adresse si pas de nom à part ; même locataire, noms dans le désordre et civilités ignorés) → choix "Fusionner (compléter)" = seules les cases vides sont remplies, ou "Ignorer" ; jamais écrasé. Rien n'est ajouté dans un mois clôturé ni un exercice figé ; paiements et dépenses déjà là ou en double dans le fichier écartés ; ancien locataire sans date de départ écarté, avec date de départ gardé pour son historique. Aperçu en 4 étapes (logements, locataires, paiements, dépenses, chacune décochable), puis `appliquerImport` dans cet ordre, un seul `save()`. Baux en cours : suivis à partir de ce mois, `suiviInitial` après les paiements (décembre dans le fichier = pas de question, sinon "Déjà payé ?"), l'historique ne crée aucune dette. Rapport (`rapportImport`) : ce qui est importé, "Pourquoi N lignes ignorées ?" (raison et ligne), boutons Voir / "Déjà payé ?" / "↩️ Annuler l'import" (`annulerImport` : retire exactement ce qui a été ajouté et remet les cases complétées, gardé 30 jours dans le téléphone). Fichier pas reconnu : modèle Excel, autre fichier ou (propriétaire en ligne) lecture par l'IA (`lireTableurIA`, inchangée, toujours derrière Biens › 📊 Depuis un tableur avec un compte).

Rouvrir une sauvegarde (Réglages › Sauvegarde et import, `restaurerSauvegarde`) : remplace tout (avec compte : tout l'espace en ligne, c'est dit dans la confirmation), bouton Annuler juste après. Ce qui est clôturé ne bouge pas, comme sur le serveur (`supabase/exercices_figes.sql`) : exercices figés et bilan de départ, paiements et dépenses de ces années, amortissements jusqu'à la dernière, FEC et archive, mois clôturés (`garderClotures`) ; le serveur vérifie encore derrière (`refusServeur`, qui relit aussi les réglages pour réapprendre l'exercice figé). Les liens privés (connecteur Claude, agenda) restent ceux d'aujourd'hui. La copie du lundi (fonction `sauvegarde`, en .json.txt) a le même contenu et se rouvre pareil.
Publier une fonction serveur : `sh tests/deploy_fn.sh envoyer-gmail` (ou `drive`, `notifier`, `sauvegarde`).

## Les tests (Playwright, déjà installé dans les sessions Claude Code en ligne)

| Test | Vérifie |
|---|---|
| `tests/test2.js` | Mode local (faux stockage) : quittances (aucun e-mail tout seul après un encaissement ; envoi groupé : fenêtre de vérification, fermée sans valider = rien envoyé et la promesse se termine, "Oui, envoyer les N" = N e-mails avec PDF, pas de double envoi), révision, bail, relance, PDF, mobile |
| `tests/test150.js` | Sauvegarde et restauration : A (mode local) télécharger → tout vider → rouvrir = mêmes données (champs récents compris), Annuler, copie du lundi en .json.txt, vieille sauvegarde face à un exercice figé et des mois clôturés (gardés, message 🔒) ; B (vraie base, après `python3 build.py`) verrou serveur des exercices figés (refus affiché, rien perdu), aperçu de la copie du lundi sans envoi. `node tests/test150.js local` = partie A seule |
| `tests/test5.js` | Toutes les pages, téléphone clair/sombre et ordinateur, sans débordement ni erreur (mode local) |
| `tests/test9.js` | Vraie base : isolement entre espaces, invitations, temps réel entre associés |
| `tests/test15.js`, `tests/test25.js` | Versements partiels, plan de rattrapage, message au locataire |
| `tests/test17.js`, `tests/test23.js` | Copie de l'espace GTP : rapprochement bancaire, compta automatique |
| `tests/test20.js` | États des lieux avec photos, droits d'accès aux photos |
| `tests/test22.js` | Aucun envoi sans validation |
| `tests/test26.js` | Parcours d'un nouvel utilisateur (guide) |
| `tests/test28.js` | Bouton « ? » de signalement avec capture d'écran |
| `tests/test29.js` | Paiement partiel étalé, ordures ménagères (tous les choix), avenant au bail |
| `tests/test31.js` | Vraie base : lecture seule (voir sans modifier ni envoyer), changement de rôle, préférences de notification |
| `tests/test32.js` | Vraie base : ouverture instantanée depuis la copie de l'appareil, mise à jour en arrière-plan, hors connexion, file des modifs en attente (rien perdu ni écrasé), copie effacée à la déconnexion |
| `tests/perf.js` | Temps d'affichage de chaque page (démo, puis `K=6 AN=2016` = 28 locataires sur 10 ans) ; `node tests/perf.js profil` liste les fonctions lentes |
| `tests/test33.js` | Vraie base + Google simulé : connexion Drive expliquée, sélecteur Google, rangement, droits d'un associé |
| `tests/test34.js` | Mise à jour de l'appli : version, chercher, bandeau "Nouvelle version prête", rechargement (service worker) |
| `tests/test35.js` | Vraie base : assistant Pennylane (2 chemins), faux jetons, banque réservée au propriétaire |
| `tests/test37.js` | Services publics (vrais appels, adresse neutre) : adresse qui se complète, DPE ADEME, Géorisques |
| `tests/test38.js` | Quittances du mois en un geste (adresses modifiables, Pas besoin, sans e-mail = PDF) |
| `tests/test39.js` | Vraie base : copie de sauvegarde du lundi par e-mail (aperçu seulement, aucun envoi) |
| `tests/test40.js` | DPE électrique : tâche de mise à jour gratuite, révision proposée quand F/G passe à E |
| `tests/test41.js` | Déclaration d'occupation (GMBI), dates simulées |
| `tests/test42.js` | Prêts, ventilation des échéances, intérêts compta/2072, rentabilité nette, avances des associés |
| `tests/test43.js` | Vraie base + sélecteur Google simulé : « Ajouter un document », « Choisir mes documents », droit drive.file |
| `tests/test44.js` | Vraie base + Google simulé : Gmail « envoi seulement », ancien mot de passe signalé, page confidentialité |
| `tests/test94.js` | Rangement automatique d'après le nom et le dossier : 59 noms réalistes (`tests/corpus-rangement.json`), aucun papier rangé seul au mauvais endroit |
| `tests/test95.js` | Vraie base : PDF au nom muet ("Scan0001.pdf") lus sans IA et rangés d'après leur contenu, adresse de la SCI ignorée, Annuler |
| `tests/test96.js` | Vraie base : parcours d'un débutant (accueil vide, Démarrage, locataire pas "impayé" à tort, catégorie devinée, papiers reçus rangés seuls) |
| `tests/test97.js` | Vraie base : bouton retour (fil de navigation, onglet allumé), infos manquantes sur la page documents d'un logement, "Pas besoin" / Annuler / Redemander |
| `tests/test98.js` | Mode local : bail commercial / professionnel (proposition en un geste, révision ILC, 9 ans, assurance du local, pas de bail type ni de lettre de congé) |
| `tests/test99.js` | Vraie base + VRAIE IA (1 question, ~0,03 $) : assistant "Pose ta question" (réponse juste, boutons valides, quota à part). Ne pas relancer sans raison |
| `tests/test100.js` | Mode local : clavier ouvert (Android et iPhone simulés) : fenêtres au-dessus du clavier, bouton visible ; fenêtre "Pose ta question" (IA simulée) |
| `tests/test101.js` | Vraie base : banque en direct pas ouverte pour un compte sans banque qui marche (serveur "dispo" et refus, relevé à la place partout) |
| `tests/test102.js` | Mode local : relevé de banque en PDF (sans IA), en photo (IA simulée), reçu dans la boîte |
| `tests/test103.js` | Mode local, 360 px : corrections de l'audit débutant (pastille Biens, "d'octobre", noms entiers, dépôt, déclaration d'occupation) |
| `tests/test104.js` | Vraie base : documents de bout en bout (ajout multiple, Annuler, ouvrir, modifier/déplacer, supprimer + Annuler, stockage nettoyé, retour) |
| `tests/test105.js` | Mode local : guide du relevé (le bon document montré, messages RIB/facture) et rangement en un toucher (papiers reçus, Drive, "Ranger les proposés") |
| `tests/test106.js` | Mode local : déclaration en nom propre (2044 réel / micro-foncier, déficits 4BC/4BB, meublé 5ND), écran et rappel de mai |
| `tests/test107.js` | Mode local : zone tendue et loyer du marché par commune (Rennes, Agon, Lyon 3e), préavis au départ, loyer encadré à la relocation |
| `tests/test108.js` | Vraie base : Dropbox simulé (bouton seulement avec la clé, copie dans l'appli, catégories, boîte, lien expiré) |
| `tests/test109.js` | Vraie base + vrai Qonto (clé fausse) : bouton, étapes, refus clair, clé illisible depuis l'appli, affichage une fois branché |
| `tests/test110.js` | Mode local : corrections de la relecture du code (année du relevé, commune, Pas besoin, Annuler bail pro, lien retour) |
| `tests/test111.js` | Mode local : corrections du 2e audit (régularisation, bilan, 2044/2072, DPE G, relouer, associés) |
| `tests/test112.js` | Vraie base : plusieurs espaces et Drive partagé (un dossier = un espace, sous-dossier ailleurs, "pour quel espace ?", autre compte Google, papier d'immeuble) |
| `tests/test113.js` | Mode local : contrôle visuel de toutes les pages (iPhone, Android, 320 px, clair et sombre) : débordements, textes coupés, boutons trop petits, erreurs |
| `tests/test114.js` | Mode local : meublé au réel (LMNP) : amortissements, plafond et reports, duel micro/réel, réglages, dossier comptable |
| `tests/test115.js` | Compte de test réel, banque simulée : factures (assistant une par une, photo jointe et stockée, "Pas de facture", "Comment l'obtenir ?", message tout prêt, commentaires, facture lue reliée au paiement sans doublon, boîte à documents, À faire, pack comptable .zip) |
| `tests/test116.js` | Procès-verbal d'assemblée générale (mode local : IR, IS perte, dividendes, tâche de mai) + erreurs notées sur le serveur (compte de test réel, sans e-mail, pas les coupures réseau) + "?" retiré du texte pour Claude |
| `tests/test117.js` | Amortissements d'une SCI à l'IS (prix d'achat, reprise du comptable, travaux, résultat, FEC) + prêt et amortissement enregistrés en ligne (compte de test réel) |
| `tests/test118.js` | Aide CAF versée au bailleur + tutelle (cas Margottet – Fravelle) : deux parts, attente CAF jusqu'au 10, retard CAF, mois versé à la tutelle, montant à confirmer puis connu, nouveau montant, signalement, quittance, banque, trésorerie, connecteur |
| `tests/test119.js` | Comptes annuels SCI à l'IS (une année refaite à la main) : reprise du bilan du comptable, compte de résultat, impôt (déficit, 15 %), acomptes, bilan équilibré, liasse 2065 + 2033 case par case, tâches, PV d'AG |
| `tests/test30.js` | Accueil, Annuler, lexique, tons des relances, 12 mois, régularisation, FEC, départ et retenues, annonce, candidats, travaux, lecture d'un bail, photo de facture (internet), import Excel, agenda, mentions légales, lecture seule |
| `tests/test120.js` | Dépenses en double banque branchée / Pennylane : pas de doublon créé, fusion, Annuler ; carte qui nomme les vraies sources, ligne d'amortissement reportée, mois clôturé jamais fusionné (message sans "✓") |
| `tests/test121.js` | Ordures ménagères : "jamais à ce locataire", bail mobilité |
| `tests/test122.js` | Factures reliées toutes seules (dossier à trier), factures annuelles qui couvrent plusieurs prélèvements ; texte des factures "rien trouvé" retiré après 75 jours |
| `tests/test123.js` | FEC conforme (18 zones, nom, numéros continus, à-nouveaux, équilibre, résultat = liasse), clôture définitive d'un exercice IS (figé, empreinte, pas de réouverture), acomptes d'IS |
| `tests/test124.js` | Prêts trouvés dans la banque (vrais libellés GTP) : un seul champ, assurance comprise proposée, échéances ventilées seules + Annuler, intérêts seuls (différé), années pas calculées laissées, PDF lus (pdf.js simulé), apports et virements entre comptes ; taux tapé seul → assurance comprise proposée si la durée ne tombe pas rond, lots "🤖" gardés 13 mois, échéance en double banque/Pennylane couverte par le tableau, trésorerie sans échéance recomptée ni prêt pas saisi oublié |
| `tests/test125.js` | Clôture sans comptable (SCI à l'IS) : bilan de départ lu dans le PDF du comptable, charges payées d'avance / à payer, archive annuelle, rappels (AG, CFE, registre, bénéficiaires effectifs) |
| `tests/test126.js` | Virement relié à une part d'ordures ménagères (cas GTP 598 € = loyer 500 € + part) : liaison à "payée", virement pas reproposé, paiement de 500 € supprimé → 500 € de loyer seulement, compta sans double comptage, "Écart de X € sur le virement", avance déjà créée proposée (jamais retirée seule), 390 px |
| `tests/test127.js` | Papiers pris tout seuls dans ce que l'appli voit (documents rangés + Drive lu, faux Drive, pdf.js simulé) : bilan 2025 trouvé et lu sans choisir de fichier (liasse 2033-A, dettes du millésime 2026), tâche "Bilan trouvé", repli "Choisir le PDF" ; "Créer les prêts" lit les papiers à l'ouverture (tableau Crédit Mutuel "Capital dû avant", tableau actualisé, "CMII-….pdf" au nom muet), champs remplis, un papier lu une fois, rien créé sans "Créer", 390 px |
| `tests/test128.js` | Mode local, 390 px : papiers attendus du locataire (attestation d'assurance, entretien du chauffage) en haut de son espace avec "📷 Envoyer mon attestation", rangés sur le bon bail, tâche "reçue, à vérifier", autre locataire inchangé, ancienne photo de l'espace comprise |
| `tests/test129.js` | Mode local, 390 px : cases "Cheminée ou poêle" et "VMC" du logement ; certificat de ramonage demandé en haut de l'espace (regroupé avec la chaudière, pas de doublon bois), rangé sur le bon bail ; VMC "👍 C'est fait" noté côté propriétaire (action serveur `fait`, simulée) ; info propriétaire après 30 jours seulement ; bail mobilité pas exclu |
| `tests/test130.js` | Mode local, 390 px, pdf.js simulé : VMC, cheminée / poêle et chauffage trouvés tout seuls dans les papiers rangés (`detecterEquipements`, `equipDepuisTexte`) ; recommandations, ventilation naturelle, cheminée condamnée, ligne modèle d'état des lieux et annonce d'agence ignorées ; case réglée à la main jamais écrasée ; un message Voir / Annuler ; rien relu au 2e passage ; nouveau document lu ; "(trouvé dans : …)" |
| `tests/test131.js` | Navigation, 390 px : retour / avant = même page, même hauteur, même onglet de la compta ; changer d'onglet = une étape d'historique ; fenêtre fermée à la croix sans "retour" mort ; lien "← Page d'avant" = vrai retour ; bouton qui change d'onglet et de page d'un coup ; rechargement = même hauteur. Code : `NAV`, `navApresRender`, `navRemettre` (index.html). |
| `tests/test132.js` | Repasse interface (audit 18/12), 390 px : relance (À, tons, Envoyer/Copier/SMS en haut, lettre repliée "Voir la lettre", titre entier, croix ≥ 40), quittance (actions en haut, focus sur la croix), recherche "Rien trouvé" (Ajouter un locataire / Chercher dans les documents / Effacer), accueil (bouton principal d'abord, secondaire avec bordure), petits boutons ≥ 44 px, fiche locataire ("Loyers mois par mois" sous Loyer/Doit, "Annuler le paiement", "Avis de loyer"), À faire (un seul "Envoyer les quittances", dans la carte), retour / "Tout voir" ≥ 40 px, rien ne dépasse à 390 et 360. Code : `showDoc` (option `haut`, `replie`), `srDocs`, `srEffacer`, `corpsTaches`. |
| `tests/test133.js` | Assistant "là où ça fait sens", 390 et 360 px, fnIA simulée : entrée "💬 Une question sur … ?" + 2 questions toutes prêtes en bas de la fiche locataire, de la fiche logement, de Compta (résumé) et d'À faire, seulement si `peutQuestion()` ; le contexte envoyé commence par `question_posee_depuis` (page + id, compta IS : résultat, impôt, déficits, amortissements), sans IBAN, < 60 000 caractères ; recherche qui ressemble à une question → "Demander à l'assistant" en tête (Entrée l'envoie), "Rien trouvé" → bouton assistant ; questions épuisées → message + boutons pour la suite. Code : `questionIci`, `contextePage`, `contexteQuestion(ctx)`, `poserQuestion(q, ctx)`, `blocageQ`, `resembleQuestion`, `srAssistant` (index.html). |
| `tests/test135.js` | Audit "propriétaire novice", 390 et 360 px, mode local : connexion iPhone sans blocage (installation repliée), mode "en mon nom" sans SCI / associé (Réglages, Compta, À faire), un seul guide (#demarrage = accueil, étapes à la main comptées, Drive facultatif), Drive une méthode + "Copier l'adresse", Gmail bloqué → WhatsApp, lexique depuis l'Aide, installation après un premier succès |
| `tests/test134.js` | Parcours novice (audit 18/12), mode local, 390 px, date fixée au 18/12/2026 : À faire vide ("+ Ajouter mon premier logement"), "Logement ajouté" ("Mettre le locataire" vert, "Plus tard" discret), formulaire locataire court (9 cases, le reste dans "Plus d'infos", aucun champ perdu, durée mobilité seulement en mobilité), "Déjà payé ?" (pas de retard avant la réponse ; Oui / Pas encore), fiche (1er bouton vert jamais un mois à venir, "Payé d'avance"), déclaration d'occupation "À vérifier" si saisie récente (vieux bail : inchangé), révision IRL en une phrase (indice dans le "Pourquoi ?"). |
| `tests/test146.js` | Loyers (23/12), 390 px : "jamais" sur un bail qui paie la taxe chaque mois (avertissement, avenant qui la retire), bail mobilité jamais régularisé ("Forfait de charges"), part payée par un colocataire (reliée), jamais par la CAF, lien à la main ("Choisir le virement"), "Autre montant…" sur le mois à venir, date clôturée refusée, "Oui, il a payé" sur un mois clôturé (1er jour ouvert), `pourquoi` de la révision IRL pour le connecteur, "Envoyer" après un échec |
| `tests/test139.js` | Mode local, serveur simulé qui refuse les écritures d'un exercice clôturé : message "pas enregistré" + Voir, écran remis comme sur le serveur, saisie gardée, pas de renvoi en boucle, Refaire au 01/01, écriture auto sans message, réseau coupé = toujours en attente |
| `tests/test138.js` | Mode local, 390 px, date fixée au 20/04/2027 (SCI à l'IS de test119) : « 🖥️ Déclarer en ligne, pas à pas » (cases de la liasse dans l'ordre du site, arrondis, 📋 Copier qui coche, cases gardées, « C'est déposé »), « 🔎 Comparer avec le comptable » (PDF simulé : vert < 10 €, rouge avec cause et geste, autre exercice), convocation des associés (délai 15 jours ou statuts), rapport du gérant (chiffres refaits à la main), registre, 2072 et 2044 |
| `tests/test136.js` | CRL (contribution sur les revenus locatifs), 2065 page 1, annexes 2033-D à G, frais d'achat en charges (SCI à l'IS, mode local) |
| `tests/test140.js` | Mode local, chiffres refaits à la main (SCI de test119) : lecture IA d'un bilan / d'une liasse scannés (fnIA simulée : PDF envoyé, cases filtrées, remarque échappée ; bilan de départ depuis le Drive "🤖 Le faire lire par l'IA" ; comparaison avec le comptable), dépôts de garantie rangés en 156 par le comptable (vert, expliqué), "C'est le PV de l'AG ?", délai du report en arrière (31/05), rien n'écrit dans un exercice clôturé (banque, dividendes, fin d'année, créance, ventilation des prêts) |
| `tests/vitesse.js` | Mesure (pas un test) : temps jusqu'au premier affichage utile et "interactif", 4G lente + processeur x4 : fichier local (exemple), dist/ 1re visite, compte de test connecté (ouverture suivante, connexion à renouveler, hors ligne). `RACINE=dossier` pour mesurer une autre version |
| `tests/test152.js` | Mode local, horloge fixée, serveur simulé : PV d'AG signé au doigt (gérant + associé présent), vote par écrit signé à distance (lien privé, seule l'empreinte du jeton côté serveur, aperçu du message), procuration (refusée à un absent), 100 parts sur 100 et IR 4 000 / 3 000 / 2 000 / 1 000, PDF rangé avec empreinte SHA-256 vérifiée (aussi par Node), registre et "Vérifier" (PDF modifié détecté), texte modifié après l'envoi refusé, page publique de l'associé, mode local (téléchargé), non-régression bail / rapport du gérant |
| `tests/test160.js` | Lexique débutant (mode local, 390 px) : "?" sur PNO (fiche logement), dépôt de garantie, charges (provision) et trimestre de l'indice (formulaire du bail), déclaration d'occupation (À faire) ; révisions et avenants repliés dans la fiche du locataire |
| `tests/test161.js` | Version fabriquée (après `python3 build.py`) : page compactée, affichée sans attendre la bibliothèque PDF, PDF demandé tôt = attendu, service worker qui garde la bibliothèque (PDF sans réseau) |
| `tests/test137.js` | Mode local, chiffres refaits à la main : vente d'un bien (IS : sortie de l'actif, 290/300, 2033-C, cadre III, FEC, prêt soldé ; lot d'immeuble ; IR / nom propre / LMNP : plus-value des particuliers, abattements, taxe > 50 000 €), report en arrière des déficits (créance, 356, 2039-SD/2573-SD), premier exercice de 10 mois (plafond 15 %, seuil CRL, acomptes), 2033-E valeur ajoutée, case 195, relevés 2571/2572 séparés en 444/447. Code : `vendreBien`, `calculVente`, `pvParticuliers`, `carryBackCalcul`, `exoBornes`, `valeurAjoutee`, `dettesPlusUnAn`, `paiementsImpot` (index.html), règles dans docs/compta.md. |
| `tests/test151.js` | Audit téléphone débutant n° 2 (24/12), mode local, 390 et 360 px, sombre, date fixée au 20/04/2027 (SCI à l'IS de test138) : fiche du locataire courte (tâches regroupées, 3 visibles, le reste replié), fiche du logement (occupant et loyer avant "Fiche remplie"), Résumé IS ("Entrées − sorties" qui mène au résultat des comptes), carte Comptes (Compte de résultat et Bilan sous "Plus", contribution à 0 en une ligne, AG juste dessous), consigne de "Déclarer" courte, boutons "Préparer la convocation" / "Voir le rapport", vente sans gros bouton vert, espace locataire (6 mois de quittances puis replié), replis ≥ 44 px, boîte de question sombre |
| `tests/test155.js` | Mode local, serveur simulé : espace locataire v2 (ce qu'il doit, pour payer, référence, IBAN seulement si coché, paiements, .zip des quittances, révision, fin du bail, nouvelles coordonnées validées ou refusées par le propriétaire, rien d'un autre locataire) |
| `tests/test156.js` | Mode local : rendez-vous du mois (relevé le 3, en haut de l'accueil, pas avec la banque branchée ni relevé déjà donné ; après l'import, "Envoyer les N quittances" limité aux loyers trouvés, rien envoyé sans confirmation) |
| `tests/test158.js` | Mode local, 390 px : import guidé sans IA, 3 fichiers (tableur maison avec titre, total, ancien locataire, onglets paiements et dépenses ; export type Rentila 4 feuilles ; CSV avec erreurs) : colonnes FR/EN, montants et dates, aperçu en 4 étapes, doublons fusionner / ignorer (rien d'écrasé), mois clôturés respectés, "Déjà payé ?" sans fausse dette, rapport et "Pourquoi ?", "Annuler l'import", fichier pas reconnu sans impasse |

Les tests « vraie base » utilisent deux comptes de test (`test-a@gestion-test.fr`, `test-b@gestion-test.fr`) et suppriment leurs espaces à la fin. Ils créent toujours **leur propre espace** (le compte peut en garder d'autres, laissés par un test interrompu) et leurs dates suivent la date du jour (`CUR`, `addM`), jamais une date fixe (test32 et test71 cassaient en décembre à cause de dates figées en novembre).
Ménage des comptes de test : `node tests/nettoyer_test.js` liste les espaces laissés par des tests interrompus (propriétaire et tous les membres en @gestion-test.fr, nom de test, créés il y a plus d'une heure) ; `--supprimer` les supprime. Un test qui crée un espace l'inscrit avec `menage(id)` (`tests/menage.js`) : il est supprimé à la sortie même si le test plante (déjà dans test17, 32, 49, 56, 71, 77, 115, 150). Deux tests lancés en même temps sur `test-a` (autre session) peuvent se gêner (ex. test32 qui rouvre un autre espace) : relancer seul.
Après chaque changement : `node tests/test5.js` au minimum, puis `./deploy.sh`.

## Travailler depuis un autre compte Claude sans connecteur GitHub

Le propriétaire crée un jeton GitHub limité à ce dépôt (https://github.com/settings/personal-access-tokens/new : « Only select repositories » › `crbntheo-png/Logements-`, permission **Contents : Read and write**), puis la session fait :

```sh
git clone https://x-access-token:<JETON>@github.com/crbntheo-png/Logements-.git GestionSCI
cd GestionSCI && git checkout ccr-6df8be48-11wmro
# … travail …
git push origin ccr-6df8be48-11wmro
```

Le jeton va aussi dans `.env` (`GITHUB_TOKEN=`), jamais dans un fichier suivi par Git. Si le réseau bloque `github.com`, l'autoriser dans l'environnement.
