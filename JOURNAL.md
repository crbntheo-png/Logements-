# Journal de bord — appli « Gestion locative »

Plusieurs sessions Claude (comptes différents) travaillent sur ce projet, **une à la fois**.
Règle pour chaque session :

1. **Au début** : `git pull origin ccr-6df8be48-11wmro`, lire `REPRISE.md` puis ce journal (surtout « À faire »).
2. **À la fin** : ajouter une entrée en haut de « Historique » (date, ce qui a été fait, ce qui reste, ce qui n'est pas vérifié), mettre à jour « À faire », puis `git add -A && git commit && git push origin ccr-6df8be48-11wmro`.
3. Toujours travailler sur la branche **`ccr-6df8be48-11wmro`** (c'est la branche de l'appli en ligne).
4. Si l'appli a été modifiée : `node tests/test5.js` (au minimum) puis `./deploy.sh`, et noter dans l'entrée si c'est en ligne.
5. Ne jamais mettre de clé dans Git : elles vont dans `.env` (ignoré par Git).

## À faire (priorités)
- [x] **Relancer `node tests/test99.js` le 25/12** (fait : tout bon) (vraie IA, ~0,03 $) : les fonctions `locataire` v11, `notifier` v30 et `ia` v19 sont déployées le 24/12 soir, mais le compte test avait épuisé ses 5 questions du jour ; la 1re réponse (ancienne page) était juste (Paul 650 €). Vérifier les boutons d'action sous la réponse.
- [ ] Import : vérifier avec un vrai export Rentila ; tableaux "en largeur" non lus (IA proposée). (saveAuto du relevé : fait 24/12 ; la relecture de refusServeur ne touche plus que paiements/dépenses clôturés, voulu.)
- [ ] `supabase/sync_20261224.sql` (écriture conditionnelle côté serveur) : préparé, PAS appliqué, décision à prendre.
- [ ] Surveiller `erreurs` jusqu'au 26/12 (verrouillage des exercices, ouverture plus rapide).

- [ ] **CRL (Claude, avant mai 2027)** : contribution sur les revenus locatifs (CGI 234 nonies) due par les SCI à l'IS pour les locaux de plus de 15 ans (loyer > 1 830 €/an) : Agon et Beauchamps sans doute concernés ; taux et formulaire à vérifier, puis à coder.

- [ ] **GTP (Théo)** : fusionner les 35 doublons (Compta › Dépenses) ; saisir les 2 prêts (bouton "+ Prêt") et le bilan 2025 du comptable ; ventiler les échéances (les 12 326 € d'intérêts 2026 sont bien 100 % intérêts : prêt 01 en différé, intérêts seuls, vérifié par l'expert banque le 14/12) ; classer les entrées de 13 500 € et 6 000 € d'octobre ; créer et partager le dossier Drive "Factures à trier".
- [ ] **Compta, suites (Claude)** : appliquer `supabase/exercices_figes.sql` (prêt, relu ?) ; déployer la lecture IA d'un bilan (`supabase/functions/ia`, action "bilan", prête) ; CRL (contribution sur les revenus locatifs, IS, locaux de plus de 15 ans) ; option frais d'achat en charges ; annexes 2033-D à G et cases 2065 p.1 ; effacer le texte des factures "rien" après 75 jours. Voir le VERDICT en tête de docs/compta.md.

- [ ] **Ordures ménagères, suites (Claude)** : 1) prévenir quand on coche "jamais" sur un bail qui paie déjà la taxe chaque mois (sinon la régularisation la rend) ; 2) `regulTous` propose encore de régulariser un bail mobilité en "provision" (interdit, art. 25-18) ; 3) fiscal (expert compta-fiscal) : la 2044 et la 2072 retirent toute la TEOM de la taxe foncière, même la part jamais demandée → déduction peut-être perdue (SCI à l'IR, nom propre). Et les 3 petits défauts de la fusion des dépenses (voir Historique du 11/12).


La gestion de GTP INVEST (données, papiers, comptable) est suivie dans `docs/gtp.md` (canal SCI · GTP Invest). Ici : l'appli.

- [ ] **Compta SCI à l'IS (améliorations)** : charges à payer et payées d'avance (aujourd'hui comptées à la date de paiement), rapport de gestion pour l'AG, numéros de cases de la 2065 page 1 (montants donnés en clair). Écrire le montant d'un paiement "venant de la CAF" depuis le connecteur Claude.

- [ ] **Max (SCI NIMAR)** : dans À faire, toucher "Oui, bail commercial" pour l'EURL Velours & Végétal ; fiche "Immeuble / parties communes" › Transformer ; "Compléter avec mes papiers" sur chaque logement.
- [ ] **Budget IA (Théo)** : 3 $ par mois pour les vrais utilisateurs + 2 $ max pour les comptes de test (depuis le 30/11, `supabase/ia_budget_tests.sql`) (réglage IA_BUDGET_MOIS absent) ; à monter si l'assistant et les lectures servent à d'autres utilisateurs.
- [ ] **Dropbox (Théo, 1 min)** : clé posée et en ligne. Reste : vérifier que les domaines sci-gestion-locative.com et gestion-locative-sci.pages.dev sont dans "Chooser / Saver / Embedder domains", puis essayer Docs › + Ajouter un document › 📦 Depuis Dropbox.
- [ ] **Banque pour tous (Théo)** : envoyer les demandes de devis Enable Banking (formulaire "Get a quote") et Bridge ; avec un contrat Enable Banking, il suffit de poser le secret BANQUE_OUVERTE=1 (fonction banque-directe). En attendant, les autres utilisateurs reçoivent 0 compte.
- [ ] **Banque en direct (Théo)** : application créée le 18/11. Reste : Réglages › Banque › Relier ma banque (connexion sur le site de la banque). Ancienne note : : Enable Banking, mode "restricted production". 1) https://enablebanking.com/sign-in/ (e-mail, lien reçu) ; 2) https://enablebanking.com/cp/applications › "Add a new application" : environnement Production, clé privée générée par défaut, nom "Gestion locative", URL de retour https://sci-gestion-locative.com/ › Register (un fichier .pem se télécharge, son nom = l'identifiant de l'application) ; 3) sur la page de l'application : "Link accounts" et relier le compte de la SCI ; 4) envoyer à Claude le contenu du .pem et l'identifiant. Ensuite (Claude, 1 session) : fonction serveur, choix de la banque dans l'appli, relevés lus dans les mêmes tables que Pennylane (le rapprochement des loyers marche tel quel). Limite : gratuit seulement pour les comptes que Théo relie lui-même ; pour les autres utilisateurs, contrat payant Enable Banking.

- [ ] **Boîte à documents (Théo, 2 min)** : activer Email Routing sur sci-gestion-locative.com et envoyer l'adresse catch-all au Worker "boite-documents" (étapes dans l'Historique du 18/11, "boîte à documents").

- [ ] **Plusieurs espaces (Théo, 1 min par espace)** : ouvrir Documents dans chaque espace ; si la carte "pour quel espace ?" apparaît, toucher le bon espace pour chaque dossier. Dossier sur un autre compte Google : "+ Un autre compte Google" (à essayer en vrai).
- [ ] **Domaine sci-gestion-locative.com (Théo, ce soir)** : 1) Search Console › propriété "Domaine" `sci-gestion-locative.com` ; 2) client OAuth : ajouter les origines https://sci-gestion-locative.com et https://www.sci-gestion-locative.com ; 3) tester la connexion Google sur https://sci-gestion-locative.com ; 4) Branding : page d'accueil https://sci-gestion-locative.com/presentation, confidentialité https://sci-gestion-locative.com/confidentialite, domaine autorisé `sci-gestion-locative.com`, puis "J'ai corrigé les problèmes". Ensuite (Claude) : renvoyer automatiquement pages.dev vers le nouveau domaine, puis retirer pages.dev chez Google.
- [ ] **Google (Théo), dans cet ordre** : 1) https://console.cloud.google.com/auth/branding (nom, e-mail, page d'accueil, https://gestion-locative-sci.pages.dev/confidentialite, domaine autorisé `gestion-locative-sci.pages.dev`) ; 2) https://console.cloud.google.com/auth/audience › Publier ; 3) activer https://console.cloud.google.com/apis/library/gmail.googleapis.com et https://console.cloud.google.com/apis/library/picker.googleapis.com ; 4) dans l'appli : se connecter avec Google, brancher Gmail, Débrancher puis Connecter le Drive, "Choisir mes documents". Ensuite : retirer le code de connexion par e-mail (dernier envoi Brevo) et le crochet `envoyer_code_auth`.
- [ ] **Gmail (Théo)** : 1) activer l'API Gmail dans le projet Google Cloud (https://console.cloud.google.com/apis/library/gmail.googleapis.com) ; 2) Réglages › Envoi des e-mails › Continuer avec Google ; 3) supprimer l'ancien mot de passe d'application "Gestion SCI" (https://myaccount.google.com/apppasswords). Pour ouvrir l'appli aux inconnus : publier l'appli Google (https://console.cloud.google.com/auth/audience › Publier), sinon seuls les "utilisateurs test" peuvent brancher Gmail ou Drive.
- [ ] **Copie de sauvegarde** : Réglages › Sauvegarde et import › "M'envoyer une copie chaque semaine" (case "maintenant" cochée pour vérifier la réception et rouvrir le .txt).
- [ ] **Espace locataire** (fait le 18/11) : essayer avec un vrai locataire (fiche › Plus › Son espace locataire).
- [ ] **Drive** : sur ton téléphone, choisir tes dossiers (plusieurs possibles), relier chaque dossier de logement (Docs › Dossiers et logements), vérifier le 1er rangement automatique (Annuler si besoin).
- [ ] **DPE et risques** : sur chaque logement, "Retrouver le DPE" puis "État des risques" ; faire l'ERP officiel sur errial.georisques.gouv.fr avant le prochain bail. Si une info ne sert pas : "Pas besoin" à côté (se remet par Plus › Redemander les infos mises de côté).
- [ ] **Services payants** (Youtrust, GoCardless, Bridge/Powens, Stripe) : fiches dans l'Historique du 14/11 ; rien codé tant que Théo n'a pas ouvert de compte.
- [ ] **Notifications** : activer les alertes sur ton téléphone (Réglages › Notifications, appli installée) et faire l'essai.
- [ ] **Connexion Google Drive** : codée, en ligne, clés Google posées le 13/11. Reste l'essai réel avec le compte Google de Théo, et vérifier si l'appli Google est publiée (sinon reconnexion tous les 7 jours). Ancienne note : le « cerveau » `analyserDrive()` (index.html) range les fichiers et propose ce qu'il faut compléter ; il marche déjà quand la liste du Drive est connue (`DOCS.fichiers`, version Claude). Reste à brancher la connexion Google (OAuth, lecture du Drive) dans la version installée : attend 3 infos du propriétaire (ID client OAuth, clé API, numéro du projet Google Cloud).
- [ ] **E-mail de Sofiane Hesry** : introuvable (ni Gmail, ni bail lisible). Sera gardé automatiquement à la 1re saisie dans un envoi.
- [ ] **Rangement par le contenu (Théo, 2 min)** : ouvrir Documents sur ton téléphone et regarder "Derniers rangements automatiques" : les PDF au nom muet ("Scan…") de tes dossiers partagés doivent être rangés ou proposés. "Annuler" si un rangement est faux, et dis-le à Claude (avec le nom du fichier).
- [ ] **Débutant (Claude, petit)** : "?" de lexique pour Provision, PNO, Déclaration d'occupation ; liste IRL repliée dans la fiche du locataire.

## Feuille de route du 17/11 (comparaison Qalimo, Rentila, ImmobilierLoyer)

Page visuelle : https://claude.ai/artifact/VDxQf3ztq7bFiADKC77K6o. Devant les autres : SCI (associés, AG, 2072), IA (Drive, baux), DPE/risques. Manques : banque toutes banques, signature, espace locataire, quittance automatique, trésorerie.

Gratuit, dans l'ordre (une étape par session, tester puis mettre en ligne) :
1. ✅ (18/11) **Signature au doigt** (EDL, bail, avenant) : zone de signature sur l'écran pour bailleur et locataire, ajoutée au PDF (jsPDF addImage) avec date, heure, nom ; PDF signé rangé dans le logement.
2. ✅ (18/11) **Quittance automatique à réception du loyer** (Pennylane) : envoi seul ou après accord (choix dans Réglages).
3. ✅ (18/11) **Espace locataire simple** : lien privé par locataire (sans compte) : quittances, bail, ce qu'il doit, signaler un problème avec photo. 2 sessions.
4. ✅ (18/11) **IA lit tous les papiers** (taxe foncière, assurance, DPE, factures) : remplit montant, échéance, logement. Crédits "lectures de documents".
5. ✅ (18/11) **Trésorerie 12 mois** + alerte de seuil.
6. ✅ (18/11) **Activité entre associés** ("X a marqué le loyer payé").
7. ✅ (18/11) **Surveillance quotidienne** (GitHub Action) : alerte e-mail + évite la pause de la base gratuite.

Vague 2 (branchements et accès, 18/11) : ✅ relances automatiques J+3/J+8, ✅ agenda abonné, ✅ boîte à documents par e-mail (reste l'activation Cloudflare par Théo), ✅ import depuis un tableur. À faire ensuite, dans l'ordre :
8. ✅ (20/11) **Assistant IA "Pose ta question"** (comme Rentila) : question libre, réponse avec les données de l'espace (dettes, échéances, baux) et les règles de la loi de 1989 ; quota à part (nouvelle colonne dans `ia_usage`).
9. ✅ (18/11) **Brancher l'appli sur Claude / ChatGPT (MCP)** (comme Rentila) : serveur MCP en fonction Supabase, lecture seule d'abord (loyers, retards, locataires, documents), lien secret par espace.
10. ✅ (18/11) **Tous mes espaces sur un écran** (SCI + nom propre).

Vague 4 — PRIORITÉ depuis le 18/11 (Théo : "une interface fluide, intuitive, qui sert vraiment à la gestion locative, pas à remplacer le comptable pour le moment") :
18. ✅ (18/11) Compta en 4 onglets (Résumé, Banque, Dépenses, Comptable), écrans plus propres (bouton "?" en haut, Réglages en 4 groupes, plus de clignotement, menu Plus, banque par pages).
19. ✅ (18/11) **Congé donné par le bailleur** (vente, reprise, motif sérieux) : lettre + date limite + offre de vente (Rentila : 30 courriers types).
20. ✅ (18/11) **Suivi des interventions** : demande du locataire → artisan prévenu, date, réglé, facture ; dans À faire jusqu'à la fin.
21. ✅ (18/11) **Candidatures en ligne** : lien pour déposer le dossier, pièces vérifiées, loyer < 1/3 des revenus (Rentila, Qalimo). Les candidats existent déjà par logement : à ouvrir aux candidats eux-mêmes.
22. ✅ (19/11) **Tableau de bord par logement** : carte "AAAA en un coup d'œil" sur la fiche (loyers reçus / attendus de l'année, % occupé sur 12 mois, retard) + 3 prochaines dates (révision, assurance, congé, PNO, DPE). Rentabilité déjà dans les chiffres du haut.

Vague 3 — EN PAUSE (plus de comptable, tout depuis la banque ; GTP est une SCI à l'IS) — dans l'ordre :
11. ✅ (18/11) **Chaque opération de banque classée** (entrées comprises : loyers, dépôts, apports d'associés), compteur "il reste N opérations à classer".
12. **Une facture pour chaque dépense** (boîte à documents + IA relient facture et paiement ; liste "pièces manquantes").
13. **Amortissements** par composants (terrain non amorti, gros œuvre, toiture, installations, agencements, frais d'achat, travaux d'amélioration) : dotations annuelles automatiques.
14. **Clôture** : ✅ (18/11) mois clôturés verrouillés. Reste : bilan, compte de résultat, IS (15 % / 25 %) et acomptes.
15. **Liasse 2065 + 2033 préremplies** (case par case) ; télétransmission via un partenaire agréé EDI à étudier (payant).
16. **AG d'approbation** : rapport de gestion + PV, signés au doigt.
17. **2026 en parallèle du comptable** pour comparer ; arrêt du comptable en 2027 si identique.
Repères : Indy SCI IS 24 à 32 € HT/mois, SCI AI 229 €/an (349 € avec validation par un expert-comptable).

Payant, seulement si les demandes d'intégration le justifient : Bridge/Powens (devis), Youtrust (104 €/mois), GoCardless (~2 €/loyer), Stripe (vente de l'appli). Fiches détaillées : Historique du 14/11, Partie 2 B.

## Historique

### 31/12 : rappel de bienvenue vérifié
- Parti le 31/12 à 7 h 05 UTC vers l'inscrit du 01/12 (clé bienv-7853f092, accepté par le service d'envoi ; lecture ou arrivée en boîte non vérifiable ici). Table erreurs vide. Espace "Test onboarding" supprimé. À regarder dans quelques jours : cet espace a-t-il un logement ?

### 30/12 (3) : premier accueil d'un nouvel inscrit (en ligne)
- Parcours refait sur test-b ("Test onboarding") : logement → locataire → accueil. Corrigé : "déjà payé ?" (clé conf-mois) est la chose du jour, une question à la fois ; carte des loyers "530 € à confirmer" au lieu de "0,00 € / 0,00 €" ; haut de page "Enregistrement…" (gris, < 4 s), orange si ça traîne, sans réseau ou dès qu'un envoi échoue (ENVOI_KO). test166 (8).
- Tests verts : 5, 32 (20), 55, 88, 96, 102, 118, 126, 134, 139, 154 (27), 156, 158, 164, 166 ; avant_apres (avant commit) : aucune différence. Relecteur : feu vert ; test154 a eu 1 KO passager sur 3 passages ("deux onglets"), à surveiller.
- Outils : les tests qui lisent dist/ exigent `python3 build.py` avant (le dist/ du dépôt date du 18/12). test32 dure plus d'une minute.

### 30/12 (2) : rappel unique aux inscrits sans logement (en ligne)
- Accord de Théo ("Oui ajoute le rappel"). notifier v31, étape 7 : espace créé il y a 3 à 45 jours, 0 doc "biens", préférence mail "resume" active → un seul e-mail "Ton espace est prêt : ajoute ton premier logement" (Gmail du propriétaire sinon Brevo ; @gestion-test.fr ignorés ; clé bienv-<espace> dans notif_envoyes). Cron notifier : 7 h 05 UTC chaque jour. Concerné aujourd'hui : 1 espace (inscrit du 01/12). Relecteur : feu vert. Pas d'essai à blanc (clé CLE_CRON_NOTIFIER non disponible ici) : vérifier notif_envoyes "bienv-%" le 31/12.


### 30/12 : usage réel des espaces, bienvenue sans écran Google rouge (en ligne)
- Usage (comptes, sans données perso) : 2 vrais utilisateurs hors Théo ; l'un inactif depuis le 19/11 (5 logements), l'autre inscrit le 01/12 sans aucun logement, jamais revenu. Notifications OK (Point du mois 05/12 pour 6 espaces).
- Cause probable de l'abandon : le 1er choix recommandé "Depuis ton Google Drive" ouvre le Drive complet (projet non validé → écran rouge "non sécurisée"). Corrigé : "À partir de l'adresse" en premier (reco), Drive ensuite, "Depuis un tableur ou Rentila". test88 adapté (carte Drive visée par onclick). Relecteur : OK après correction de test88.
- 3 espaces de test supprimés (nettoyer_test.js). Reste : espace "Test onboarding" (test-b, créé le 30/12 par mon essai d'inscription) à supprimer avec nettoyer_test.js --supprimer après 1 h.
- Proposé à Théo, en attente : e-mail unique de rappel à un inscrit sans logement après 3 jours.

### 29/12 (4) : factures les plus grosses d'abord, CFE personnalisée (en ligne)
- Tâche factures (> 5) : "N factures à retrouver : commence par les 5 plus grosses (X €)" ; assistantFactures trié par montant décroissant. CFE : cfeRaison() cite les logements meublés de l'espace. avant_apres : seul le texte CFE change. Relecteur : feu vert.
- Mesures vitesse (vitesse.js) : réouverture 0,7 s ; 1re visite 3,3 s en 4G lente (457 Ko gzip) → découper l'appli = gros chantier, pas prioritaire.
- test115 : 1 KO ancien (toast "La facture de 120,00" pas vu à temps ; la facture est bien reconnue).

### 29/12 (3) : intérêts courus, mots fiscaux, déclaration d'occupation (en ligne)
- Compta IS (test165) : intérêts courus non échus au 31/12 proposés dans "Fin d'année" (6611/1648, case 294, bilan 156 "dont", FEC + extourne). Rien sans "C'est bon" ; GTP n'a encore aucun prêt saisi → rien ne change pour l'instant. Limites : jours réels (banque en 30/360 possible), intérêts courus du bilan de départ du comptable non repris.
- Titres fiscaux en mots simples (2065, 2072-S, CRL, acomptes, clôture, PV), clés inchangées.
- Déclaration d'occupation en retard → "urgent" ("pour éviter l'amende", 150 €/logement). "Plus tard" multi-appareils : abandonné (faible gain).
- Vidéo Google : faite par Théo ; brouillon de réponse créé dans Gmail (fil du 01/12), lien YouTube à coller par Théo, puis console.
- ATTENTION outil : tests/avant_apres.js compare HEAD au dossier de travail → le lancer AVANT de commiter (sinon il compare HEAD à lui-même). Le relecteur l'a relancé ici depuis une copie (f3661e2 → actuel) : aucune différence.

### 29/12 (2) : quittance depuis la fiche d'un logement (en ligne)
- Fiche logement : carte "Loyer de <mois>" de l'occupant (carteLocataire : A payé / Relancer, puis Envoyer ou Voir la quittance). Avant : impasse (Théo, appart Tesla). Import : "de ${fm(CUR)}" → deM (test103). Relecteur feu vert, avant_apres aucune différence. Pas de test qui lit la nouvelle carte ; vérifiée à la main sur l'exemple (390 px).

### 29/12 : vidéo Google, version officielle unique
- Page docs/video-google.html (aussi en page claude.ai : https://claude.ai/artifact/1EgoxCWU13gxvmtggFQVG6) : 3 vérifications (scopes du projet gestion-locative-514614 = openid, userinfo.email, userinfo.profile, drive.file, gmail.send ; pas drive.readonly, qui est sur le projet Drive ; statut En production ; compte de démo), 7 scènes, e-mail de réponse au mail Google du 01/12 ("ne démontre pas pourquoi gmail.send").
- Contradictions d'avant : 18/11 deux réponses différentes (avec/sans drive.file), 4 liens vidéo successifs, vidéo qui ne montrait pas l'usage réel (quittance avec PDF + relance + Messages envoyés).
- Reste (Théo) : filmer, mettre en "Non répertoriée", répondre au mail du 01/12 avec le lien.

### 25/12 (2) : audit "phobie administrative" (en ligne)
- Accueil "Une seule chose aujourd'hui" (durée estimée, Je l'ai déjà fait, Pas concerné, Plus tard ; "C'est tout pour aujourd'hui" ; choix par jour en localStorage, rien dans les données), "💶 À régler aussi" (toutes les urgences d'argent), repli "Quand tu as le temps". Démarches traduites dans le titre (CFE, déclaration d'occupation, bénéficiaires effectifs, amortissements, régularisation). Dates passées sans argent en jeu : "à faire dès que possible" (AG, GMBI : soon). Page À faire : "Par où commencer" + D'abord / Ensuite / Quand tu as le temps. test164 (23).
- test155 : enregistrer après rangerDepot (faux échec dû au rechargement au démarrage).
- Relecteur : feu vert ; corrigé ensuite : urgences au-delà de 3 cachées, "Encore une chose" qui ne faisait rien après tout passé, "ferme l'appli" au-dessus d'argent en jeu. avant_apres : aucune différence. Mis en ligne ; nouveauté "une-chose" sans --annoncer.
- Reste : "Plus tard" par appareil seulement ; traduire 2065 / 2072-S / CRL "date d'achat ?" ; texte pré-rempli déclaration d'occupation ; à trancher : GMBI dépassée = amende 150 €/logement (CGI 1770 terdecies), peut-être à remettre dans "argent en jeu".

### 25/12 : tâches regroupées, ordures ménagères, bail mobilité, charges à cheval (en ligne)
- À faire : PNO et détecteur de fumée regroupés en une tâche pour tous les logements (clé "a|b|c", marquerFait découpe). Relevé coché par l'appli en saveAuto. "?" de lexique (PNO, provision, déclaration d'occupation).
- Loyers (test162) : "jamais" sur un bail qui paie déjà la TEOM → 2 boutons ; bail mobilité en provision → tâche "Passer au forfait" (art. 25-18).
- Compta (test163) : périodes lues dans libellé + nom de facture pour charges constatées d'avance / à payer (proposées, rien sans "C'est bon") ; deux dates proches ne font pas une période. TEOM 2044/2072 : code déjà juste (BOFiP BOI-RFPI-BASE-20-50 § 100), test ajouté pour le protéger.
- test99 (vraie IA) : tout bon, boutons "Relancer Paul / Voir la fiche". Relecteur : feu vert ; avant_apres : aucune différence. Mis en ligne.
- Petits restes : PNO groupée "Indiquer" ouvre le 1er logement seulement ; test97 l.83 ne prouve plus rien si ≥ 2 logements sans PNO ; intérêts courus de prêt au 31/12 pas faits ; pas de champ "période" sur une dépense.

### 24/12 soir : connexion + accessibilité, espace locataire v2, synchro sans perte, assistant à boutons, import Rentila/tableur (en ligne)
- Lots fusionnés : connexion/a11y, espace locataire v2 + rendez-vous du relevé du mois (IBAN montré, case "Masquer"), synchro champ par champ (fusion3, conflits "Voir", test154), boutons d'action sous les réponses de l'assistant (test157), import guidé tableur / Rentila avec aperçu, doublons, annuler (test158).
- Défaut réel corrigé (expert synchro) : une réponse serveur sans la ligne écrite retirait un bien/bail de l'écran (puis du serveur au save suivant). Maintenant seules les collections REFUSABLES (paiements, dépenses…) peuvent être "refusées" ; le reste reste en file.
- Relecteur : bug du téléphone locataire (`telephone` au lieu de `tel`) corrigé partout ; titulaire de l'IBAN en nom propre ; annuler l'import garde les fiches où l'on a ajouté des choses. test155 : faux échec intermittent corrigé (case IBAN enregistrée).
- Tests : test5, 153, 154 (27), 155 (35), 156, 157 (35), 158 (36), test30 (5 échecs anciens) ; avant_apres "Aucune différence" à 4 dates. Mis en ligne (deploy.sh), table erreurs vide. Nouveauté "import-rentila" ajoutée sans --annoncer.
- Fonctions déployées ensuite avec l'accord de Théo : locataire v11 (répond bien à l'action coordonnees), notifier v30, ia v19. test99 à relancer le 25/12 (quota du compte test épuisé). Pas d'essai réel à deux appareils ni avec un vrai export Rentila.

### 24/12/2026 (suite) : réglages serveur appliqués (accord de Théo)
- supabase/signature_associe.sql appliqué (colonne jeton_hash) ; fonctions locataire (v10) et notifier (v29) déployées : signature du PV d'AG à distance active.
- supabase/securite_20261224.sql appliqué : espaces_renommer = éditeur seulement, colonne nom seulement ; invitations_annuler = éditeur ou invité ; sigd_modifier = statut range / annule seulement ; TRUNCATE et schéma net retirés à anon / authenticated (0 droit TRUNCATE restant vérifié).
- Code de connexion par e-mail : valable 10 min (mailer_otp_exp 3600 → 600), toujours 6 chiffres.
- test76 16 OK, test77 12 OK après application ; aucune erreur remontée.

### 24/12/2026 : fiabilité, audit téléphone n°2, PV signé au doigt, sécurité (en ligne le 24/12 après accord de Théo)
- Fiabilité (0291198) : envoi groupé des quittances qui ne finissait jamais si on fermait la fenêtre (Point du mois bloqué) ; restaurerSauvegarde garde les périodes clôturées ; 13 espaces de test supprimés (tests/nettoyer_test.js, tests/menage.js) ; test2 / test150.
- Audit téléphone n°2 (352d0d3) : 16 corrections (fiche locataire 7 047 → 3 254 px, mode sombre de l'assistant, Résumé IS "Entrées − sorties", Compta moins chargée, cibles 44 px…). test151.
- PV d'AG signé au doigt sur place et à distance (c0d782f), registre avec empreinte SHA-256 ; le registre papier coté-paraphé reste obligatoire (décret 78-704 art. 45). test152. À APPLIQUER avec l'accord de Théo : supabase/signature_associe.sql, puis fonctions locataire et notifier.
- Sécurité : audit (aucune faille grave pour un inconnu) ; XSS d'un associé par le document signé à distance corrigé (sansScript DOMParser répété jusqu'à stabilité, math retiré, imgSig) ; en-têtes nosniff / X-Frame-Options DENY / Referrer-Policy ; supabase/securite_20261224.sql préparé (4 règles resserrées, TRUNCATE / net retirés), PAS appliqué ; code de connexion à passer de 1 h à 10 min (accord de Théo demandé).
- Relecteur : 3 passages, OK sur 74dca01. Mis en ligne avec l’accord de Théo ; en-têtes vérifiés en ligne ; aucune erreur remontée.

### 23/12/2026 (suite) : optimisations, 4 lots (en ligne ; fonction ia v18)
- Vitesse (3a183fe) : jsPDF après l'affichage (`pdfDe`), copie affichée avant le serveur (aussi sans réseau, "📴 Pas de connexion"), build.py compacte avec `npx esbuild@0.24.2` (repli si absent : 1602 → 1271 Ko), cache `libs-1` des bibliothèques cdnjs dans le service worker. 4G lente + CPU x4 : ouverture 1,3 → 0,9 s ; connexion à renouveler 1,7 → 1,0 s ; sans réseau : bloqué → 1,0 s. tests/vitesse.js, test160 (lexique), test161. test32 / test71 sans date figée.
- Loyers (7911fab) : TEOM jamais + mensualisée, mobilité jamais régularisée ("Forfait de charges"), colocataire / jamais la CAF, lien à la main ; "Autre montant" sur le mois à venir ; mois clôturé ("Oui il a payé" au 1er jour ouvert) ; `pourquoi` des tâches au connecteur ; bouton "Envoyer" après échec. test146.
- Compta (e639f9c) : lecture IA d'un bilan / liasse scanné (`lireBilanIA`, fonction ia déployée v18) ; "C'est le PV de l'AG ?" ; date limite carry-back ; 4 écritures refusées sur exercice clôturé. test140.
- Banque (2ae0759, ceaf92f) : lots gardés 13 mois ; assurance proposée avec le taux ; intérêts pas comptés deux fois ; fausse alerte trésorerie (GTP : 639,56 € comptés deux fois en décembre) ; prêts non saisis gardés dans la trésorerie ; purge des factures "rien" ; fusion des doublons corrigée.
- Relecteur : 1 défaut corrigé (propositionsVentilation filtrait les mois clôturés aussi pour depensesCouvertes → échéance comptée en charge en plus des intérêts ; `propositionsVentilation(true)`). GTP : aucun calcul changé ; libellés voulus seulement. test32 / test71 parfois instables (compte test-a partagé, réseau).
- Restes : prêt 01 GTP à créer par son tableau PDF ("Lire mes papiers") ; différé en cours : prévision du capital peut-être trop tôt ; test2 bloqué sur envoyerToutesQuittances (déjà avant) ; compte test-a encombré d'espaces de test.

### 23/12/2026 : verrouillage des exercices clôturés appliqué (accord de Théo)
- `supabase/exercices_figes.sql` appliqué en production (une transaction) ; mcp déployé (v10). Avant : 0 espace avec exercice / mois clôturé ; 4 déclencheurs. Après : a_docs_cloture, a_docs_exercice_fige, a_espaces_cloture_garde, docs_auteur, docs_historiser, docs_suppression ; politique documents_supprimer avec chemin_fige. Retour arrière : `python3 tests/sql.py supabase/exercices_figes_retour.sql`.
- Tests vraie base : test77 12 OK, test139 OK. test32 (4 KO) et test71 (6 KO) : vérifié en retirant puis remettant le verrou : mêmes KO sans lui → tests vieillis (écrits en novembre, dates « octobre / novembre »), pas une régression. À remettre à jour.
- À surveiller 48 h : table erreurs.

### 22/12/2026 : tout ce qui manquait pour remplacer le comptable (en ligne)
- 3 experts compta en parallèle (copies de travail), fusionnés :
  - A : vente d'un bien ("🏷️ Vendre : combien je toucherais ?", IS : sortie d'actif 290/300, 2033-C, FEC, prêts soldés `rembourseLe` ; IR / nom propre / LMNP : plus-value des particuliers 150 VB) ; carry-back 220 quinquies ; exercice ≠ 12 mois (`dureeExercice`) ; 2033-E ; case 195 ; relevés 2571/2572 séparés 444/447. test137.
  - B : rapport du gérant + convocation + résolutions en un PDF (C. civ. 1856, décret 78-704 art. 40-45), registre des décisions ; "🖥️ Déclarer en ligne, pas à pas" (EFI, cases de la liasse, Copier, `S.sci.efi`) ; "🔎 Comparer avec le comptable" (PDF du comptable case par case). test138.
  - C : refus du serveur affiché (`refusServeur`, saisie gardée, Refaire au 1er jour ouvert) ; `supabase/exercices_figes.sql` relu / corrigé (+ trou : tout membre pouvait changer la date de clôture des mois) et `_retour.sql` : PAS appliqués (bloqué par la sécurité de l'outil, accord de Théo demandé) ; mcp préparé, pas déployé. test139.
- Relecteur : 2 passages ; corrigé : faux "PV rangé" (PV d'assainissement GTP), amortissement l'année de reprise du tableau du comptable (`fin < finA`). GTP : aucun calcul changé 2024-2027 (script cmp.js) ; seule différence : carte AG "Convoquer les associés".
- Restes : premier exercice > 12 mois pas regroupé ; exonération 15 000 € / seuils par époux ; amortissement "bailleur privé" ; écran EFI 2026 réel pas vu ; lecture d'un PDF scanné du comptable ; un fichier nommé seulement "PV" n'est plus reconnu comme PV d'AG.

### 18/12/2026 (suite) : CRL, annexes de la liasse, frais d'achat (en ligne)
- Expert compta : CRL (CGI 234 nonies et s., 2,5 % des loyers encaissés, IS, locaux de 15 ans et plus, exonération ≤ 1 830 € par local ; 2065 cadre E ; acompte 15/12 (2571), solde 15/05 (2572)) par logement, dans résultat (case 244, 63518 ; déductible : CGI 39-1-4°, à confirmer avec le comptable), IS, bilan (172), FEC, clôture, liasse, tâches. Année de construction : base DPE ADEME (avec repli), DPE lu, sinon tâche ; inconnue = comptée "à confirmer". Mois couverts par un bail mais pas dans l'appli = "année incomplète" ; mois sans bail = sans loyer + "+ Ancien locataire" ; tâche "date d'achat ?". 2065 p.1 / 2065 bis, 2033-D (déficits), 2033-E (seuil), 2033-F, 2033-G. Option frais d'achat en charges (`fraisAcqDepuis`), défaut dans le prix comme le comptable.
- GTP 2026 : 231 € (182 € une fois la date d'achat de Beauchamps notée), sous-estimé (anciens locataires d'Agon pas saisis). Comptable 2025 : aucune CRL dans son bilan → question posée à Théo.
- Relecteur : 3 passages, OK. test136 + test119/123/125 (bien de 2015), test117, test127, test111, test42, test29, test5, test134, test135 ; avant_apres : 4 tâches GTP en plus (Beauchamps : construit avant 2011 ?, date d'achat ?). plur ne double plus le s ("mois").
- Restes : paiement 2571/2572 en 444 (447 jamais soldé dans le FEC) ; 2033-E valeur ajoutée au-dessus du seuil ; case 195 ; autres exonérations CRL ; exercice de moins de 12 mois.

### 18/12/2026 (suite) : point du mois par e-mail sans Gmail (en ligne, notifier v28)
- Validé par Théo. notifier : `envoyerParAppli` (Brevo, BREVO_API_KEY / BREVO_SENDER) et `envoyerAuMembre` (Gmail de la personne, sinon adresse de l'appli ; plus par le Gmail du propriétaire), seulement vers les membres de l'espace, jamais vers un locataire (relances = Gmail du propriétaire seul). Point du mois : push le 1er et le 5, e-mail le 5, activé par défaut (types.resume.mail=false respecté ; ancien resume:false ignoré), rien si aucun loyer suivi, rien vers @gestion-test.fr. simulerRelances sans espace → 400.
- Relecteur : OK après corrections. test60 (11 OK, nouvelle version), test5, test135. Le 5 janvier : environ 5 e-mails (dont les 2 associés GTP sans Gmail, par l'adresse de l'appli ; Théo a coupé l'e-mail pour lui).
- Pas vérifié : un vrai envoi Brevo (premier envoi réel le 5/01/2027).

### 18/12/2026 (suite) : parcours d'un propriétaire novice (en ligne)
- Audit "novice" (55 ans, nom propre, iPhone) : comprend en gros, brancher les outils difficile (banque = relevé PDF, Drive 5 étapes, Gmail bloqué par Google), ne revient pas seul (aucun rappel sans appli installée ni Gmail). Bug trouvé : le 1er "A payé" vert de la fiche était le mois à venir.
- Expert loyers : mois à venir sous "Prochain loyer" avec "Payé d'avance" ; suivi dès le mois en cours + question "X a déjà payé ?" (`moisAConfirmer`, `creeLe` ; Oui = paiement daté à l'échéance ; pas de rouge ni de relance tant que pas répondu) ; formulaire locataire 9 cases + "Plus d'infos" ; "Mettre le locataire" en vert ; déclaration d'occupation douce (< 30 j) ; titre révision "Tu peux augmenter le loyer de X de N €/mois" ; À faire vide avec bouton. test134.
- Interface : connexion iPhone sans blocage (installation proposée après un 1er succès) ; mode "en mon nom" sans SIREN / régime / associés ("Ton prénom et nom (écrit sur les quittances)") ; un seul guide "Bien démarrer" ; Drive une méthode + "Copier l'adresse" ; Gmail access_denied → partage WhatsApp ; "MCP" → "connecteur" ; "Gestion locative" par défaut ; presentation.html tutoyée. test135. test88 / test96 / test98 / test47 / test112 adaptés.
- Relecteur OK (2 passages) ; GTP : échéances, dettes, quittances, trésorerie identiques ; seuls libellés (Prochain loyer, titre révision).
- Décisions demandées à Théo : e-mail "Point du mois" envoyé par l'appli sans Gmail ; prix / gratuit sur la présentation ; validation Google (vidéo). Restes : connecteur sans date limite de révision ; pas d'"Autre montant" sur le mois à venir ; "Oui" sur un mois déjà clôturé pas testé.

### 18/12/2026 (suite) : assistant IA aux bons endroits (en ligne)
- L'assistant "💬 Pose ta question" (accueil seulement, 1 question en novembre) est ajouté en bas de la fiche locataire, de la fiche logement, de Compta › Résumé et d'À faire (2 questions toutes prêtes) ; la recherche propose "💬 Demander à l'assistant" pour une question ; questions épuisées : boutons pour la suite. `poserQuestion(q, ctx)` / `contextePage(ctx)` envoient le contexte de la page (7 500 à 11 500 caractères). Ne part jamais : IBAN, numéros de compte / prêt, e-mail, téléphone, documents, code. Nouveau : noms et parts des associés (SCI à l'IR). Serveur inchangé (limites 5 / jour, 30 / mois).
- Relecteur OK ; test133 (54 OK), test132, test131, test100, test5, test29, test119, test72 ; avant_apres sans différence. Nouveauté listée sans --annoncer.
- Restes : bail sans date d'entrée → contexte réduit à {page} (pas de plantage) ; "Que doit déclarer chaque associé ?" n'envoie pas le résultat par associé. Pas testé avec la vraie IA.
- Attention : `supabase/functions/ia/index.ts` contient l'action "bilan" pas encore validée : tout `deploy_fn.sh ia` la mettrait en ligne.

### 18/12/2026 (suite) : repasse globale de l'interface (en ligne)
- Audit sur téléphone (390 / 360 px, sombre) : 0 erreur JS, 0 débordement, CLS 0, render 1-2 ms. 15 points corrigés : relance / quittance (actions en haut, lettre repliée, focus sur la croix), recherche "Rien trouvé" avec boutons, accueil (bouton principal d'abord, ghost bordé), boutons 44 px, "Pourquoi ?" 40 px, détails À faire dépliables, Compta › Banque sans mur de texte, fiche bail (loyers en haut, "↺ Annuler le paiement" / "↺ Annuler" si vieux, "Avis de loyer"), quittances sans doublon, rentabilité → prix d'achat, erreurs Drive / Gmail lisibles (détail via noterErreur, message français de l'appli gardé), tailles / contrastes, espace locataire ("📷 Ajouter une photo", "Envoyer au propriétaire"), "Supprimer" sorti de la barre collante de modal(), "Enregistrer le paiement".
- Relecteur OK (aucun calcul / donnée / envoi changé ; avant_apres : seulement des libellés sur les fiches bail). test132 (37 OK) + 20 tests existants ; test83 adapté (texte replié exprès).
- Restes : texte "Envoyer…" au lieu de "Envoyer" après un échec d'envoi (showDoc haut) ; pas vu sur un vrai téléphone ni à l'impression réelle.

### 18/12/2026 : navigation fluide, retour = là où on était (en ligne)
- Demande de Théo. Bloc `NAV` dans index.html (avant `render`) : scrollRestoration manuel ; chaque étape d'historique a `history.state.k` ; position + sous-vues (`VUE_NAV`) gardées par étape dans sessionStorage "nav-pos" ; retour / avant les remettent (`navRemettre`, 2 s max, le doigt l'emporte) ; changer d'onglet compta / dossier docs après un vrai geste ajoute une étape (`VUE_ETAPE`, pas mois / année / page banque) ; fenêtre fermée à la croix → son étape est retirée (`ignorePop`, `sautPop`) ; lien `a.back` = vrai retour si c'est la page d'avant ; position remise après rechargement. Chrome envoie popstate sans état pour un simple changement de # : ignoré.
- Relecteur : 1er passage refusé (boucle au retour quand l'affichage remet un dossier disparu à "") → corrigé (geste < 1,5 s, jamais pendant un retour). OK au 2e passage. test131 (16 OK), test90, test5, test128, test129, test122, test121, test77 ; avant_apres sans différence.
- Restes : fenêtre fermée puis changement de page dans la même seconde → un retour mort (déjà le cas avant) ; dossier disparu → un retour semble ne rien faire. Pas testé sur un vrai iPhone Safari.

### 17/12/2026 (suite) : détection automatique VMC / cheminée / chauffage (en ligne)
- Demande de Théo : ne plus cocher à la main. Expert loyers : `equipDepuisTexte` / `detecterEquipements` lisent le texte PDF (sans IA) des papiers rangés sur le logement (DPE / audit, synthèse, état des lieux, bail), 15 s après la lecture du Drive, 8 papiers max par passage, jamais relus ; `saveAuto()` ; seulement les champs jamais touchés à la main (`equipMain`) ; message "🔎 Trouvé dans …" avec Voir / Annuler. Partie travaux / recommandations ignorée (`sansTravaux`), ventilation naturelle, hors service / condamnée / non fonctionnel, chauffage collectif vs "(système individuel)".
- 3 passages de relecture (faux positifs, erreurs passagères notées "x", chaudière individuelle en immeuble) : OK. test130 (27 OK), test129, test128, test5 ; avant_apres sans différence (ne lit pas le Drive).
- GTP (vrais PDF, lecture seule) : Agon 3e VMC ; Agon RDC D/G rien (scans) ; Beauchamps 41 chauffage électrique, VMC "non fonctionnel" → pas cochée ; Beauchamps 43 VMC, poêle "hors service" → pas coché.
- Restes (relecteur, sans effet locataire) : `blobFichier` dit toujours "Document introuvable" (un papier rangé peut être noté "x" à tort) ; `fnPartage` : fichier effacé sans "(404)" réessayé chaque jour. Pas vérifié dans le vrai navigateur connecté au Drive.

### 17/12/2026 : ramonage (cheminée / poêle) et VMC (en ligne)
- Demande de Gaby relayée par Théo. Expert loyers : cases "Cheminée ou poêle" et "VMC" sur la fiche du logement ; certificat de ramonage demandé de septembre à décembre dans l'espace locataire (regroupé avec l'entretien chaudière) ; VMC : rappel à la date anniversaire du bail, "👍 C'est fait" sans document (nouvelle action serveur locataire `fait`, déployée v9), tâche info propriétaire après 30 jours. Sources : service-public F32437, CSP R1331-14 (décret 2023-641), décret 87-712. chargerDepots passe en saveAuto(). test129 (27 OK), test128, test77, test121, test5 OK ; avant_apres : aucune différence. Relecteur OK.
- Réponse à Gaby : le rappel annuel (révision IRL à la date anniversaire, attestation d'assurance redemandée 30 j avant la fin) existait déjà.
- Pas fait : cases à cocher sur les logements GTP (saisie de Théo / canal GTP). Pas vérifié sur un vrai téléphone ni avec un vrai locataire.

### 16/12/2026 : papiers pris dans le Drive, espace locataire, cases des dettes (en ligne)
- Expert banque : "Lire le bilan du comptable" et "Créer les prêts" prennent les papiers seuls dans les documents rangés + dossiers Drive lus (portée inchangée). Chez GTP : bilan 2025 ("Comptes annuels 2025_signed.pdf") trouvé et équilibré (250 413 €), prêt 01 rempli avec le courrier Crédit Mutuel du 19/05/2026. Prêts 03/04 : tableaux "CMII-….pdf" dans "00 - À trier" (pas partagé avec l'appli) → Théo doit les déplacer dans "02 - GTP Invest". Rien n'est enregistré sans Enregistrer / Créer. test127.
- Expert loyers : `papiersAttendus(b)` commun à À faire et à l'espace locataire ; cartes "📷 Envoyer mon attestation" en haut de l'espace locataire (assurance, entretien chauffage), tâche "reçue, à vérifier". Fonction notifier déployée (texte). test128, test77 adapté. Défaut connu : tant que le propriétaire n'a rien enregistré, l'espace pas republié montre la carte assurance à tout locataire sans date de fin (Emma, bail mobilité).
- Expert compta : la liasse 2033-A mettait 4 dettes dans les mauvaises cases (déjà en ligne avant). Corrigé selon le formulaire 2033-A-SD 2026 : 172 dettes fiscales, 173 comptes courants, 175 autres dettes, 174 produits constatés d'avance, 169 = "dont TVA". Bilans enregistrés non touchés (rangés par champ). test125, test119.
- Relecteur OK sur les deux lots ; avant_apres (contre la version en ligne) : aucune différence. Pas vérifié : le vrai PDF GTP lu par l'appli en ligne, un vrai envoi d'attestation par un locataire, la fonction ia (pas déployée).

### 15/12/2026 : factures scannées, 15 lectures automatiques par mois (en ligne)
- Lecture IA automatique des factures photo/scan : 5 → 15 par mois (`IA_AUTO_MOIS`), 5 toujours gardées pour l'utilisateur. Serveur : secret Supabase `IA_DOCS_MOIS=20` posé (fonction ia PAS redéployée : l'action "bilan" n'est pas validée). test122 adapté, test5 OK, avant_apres : aucune différence, relecteur OK. Version en ligne vérifiée, 0 erreur remontée.
- Coût réel mesuré : environ 0,03 $ par scan lu (pas 1 centime comme dit à Théo d'abord). Budget IA commun `IA_BUDGET_MOIS` = 3 $/mois : peut être atteint plus tôt (alors questions et analyses s'arrêtent aussi pour tous).
- Budget IA de toute l'appli monté à 10 $/mois (secret `IA_BUDGET_MOIS=10`, validé par Théo le 15/12).
- Pas vérifié : que la fonction ia en ligne renvoie bien `docs_par_mois` = 20 (à voir avec un compte de test).

### 14/12/2026 — Canal SCI · Appli : prêts automatiques + clôture autonome (en ligne c24a050) ; incident de mise en ligne
- Expert banque : "N prêts trouvés dans ta banque" (déblocages + séries d'échéances), "Créer les prêts" pré-rempli, un champ durée/taux, assurance comprise détectée ("Dont X € d'assurance ?"), lecture du tableau en PDF (lignesPdfTexte) ; ventilation automatique (saveAuto, "🤖", Annuler, jamais avant anDepartComptes ni sur exercice figé) ; "ECH PRET INT" = 100 % intérêts (différé). GTP : 3 prêts (01 intérêts seuls 1 540,81 €/mois ; 03 et 04 de 48 000 €). Les 12 326 € d'intérêts 2026 sont bien des intérêts (pas de capital) : déficit sous-estimé, pas gonflé.
- Expert compta : bilan de départ lu dans le PDF du comptable (texte ; IA "bilan" préparée dans supabase/functions/ia, NON déployée), charges payées d'avance / à payer (486/408) validées par "C'est bon", archive annuelle .zip, packComptable sur le FEC figé, rappels (AG, registre, bénéficiaires effectifs, CFE). Verdict en tête de docs/compta.md : pas encore pour 2026, probablement pour 2027 (bilan 2025 repris, liasse comparée en mai 2027, CRL à coder).
- Relecteur : 2 refus corrigés, puis OK. Tests 124, 125 (nouveaux), 123, 122, 120, 121, 119, 42, 29, 5.
- INCIDENT : la 1re mise en ligne (814510d) ne démarrait pas (~3 min) : build.py insérait le script du service worker au 1er "</body>", or le nouveau code contenait "</body>" dans un texte (pageArchive). Version précédente remise en ligne aussitôt, puis corrigé : build.py vise la dernière "</body>", le texte utilise "<\/body>", et deploy.sh lance tests/dist_ok.js (la version fabriquée doit démarrer) avant toute publication — vérifié qu'il aurait bloqué la version cassée. Aucune erreur remontée par les utilisateurs.
- PAS appliqué : supabase/exercices_figes.sql (blocage serveur des exercices clôturés, relu OK ; à appliquer dans une session dédiée avec essai sur compte de test). Fonction ia "bilan" pas déployée.

### 11/12/2026 — Canal SCI · Appli : factures automatiques + compta conforme (en ligne b988bd2)
- Expert banque : factures du dossier Drive "Factures à trier" (et boîte, photo, papiers rangés) lues (texte du PDF, IA seulement pour les scans : 2/passage, 5/mois en automatique, 5 laissées à l'utilisateur) et reliées seules quand c'est sûr (créancier écrit sur la facture, montant au centime, contrat identique) avec saveAuto ; sinon "à confirmer". Factures annuelles/échéanciers qui couvrent une série de prélèvements (SAUR, EDF, contrats d'assurance). Liste durable "🤖 Relié par l'appli" avec Annuler/Retirer ; facture refusée jamais re-reliée seule ; "Pas une dépense" respecté. Pennylane : impossible de savoir si une facture y est attachée sans autre appel (règle lecture seule) → rien codé.
- Expert compta-fiscal : FEC conforme (nom SIREN 9 chiffres, numérotation chronologique, à-nouveaux, écritures de fin d'année, 165, 455, déblocage de prêt reconnu 512/164 sans doubler le 213), clôture définitive de l'exercice (figée, empreinte, FEC rangé en document, année suivante sans impasse), seuil saisie en ligne 286 000 €, acomptes IS, AG de SCI (C. civ. 1856), cases 169/176/182, alertes "prêt pas saisi" et "banque négative". TEOM jamais demandée : non déductible (BOI-RFPI-BASE-20-50 §100), l'appli faisait juste. Check-list de conformité dans docs/compta.md. Liasse : saisie gratuite en ligne (espace pro) possible pour une SCI à l'IS au RSI.
- 3 relectures (2 refus corrigés). Tests : 122, 123 (nouveaux), 120, 121, 119, 42, 29, 5 ; avant_apres + comparaison compta GTP : résultat, IS, bilan identiques ; seul le FEC change.
- Quoi de neuf (sans --annoncer) : factures-auto, cloture-exercice.

### 11/12/2026 — Canal SCI · Appli : mise en ligne débloquée
- Théo a remplacé le secret réseau Cloudflare par la variable d'environnement `CLOUDFLARE_TOKEN` (nouveau jeton "Cloudflare Pages : Modifier", 1 an). `./deploy.sh` marche sans .env (build.py reprend la config publique en ligne).
- Publié : version 25a1eb0 (mail d'avenant ordures ménagères, dépenses en double, ordures ménagères "jamais"/bail mobilité). Avant : test5, 29, 120, 121 OK sur la version finale. Vérifié en ligne : page chargée sans erreur JS, les 3 nouveautés présentes.
- Quoi de neuf (sans --annoncer) : doublons-depenses, teom-jamais.

### 11/12/2026 — Canal SCI · Appli : ordures ménagères "jamais" et bail mobilité (demande GTP)
- Expert loyers : `teomJamais(b)` (bail mobilité ou case `b.sansTeom`) ; plus de tâche, demande, mensualisation, étape de départ ni ligne de régularisation pour ces baux ; choix "Je ne la demande jamais" dans "Que faire ?" ; case dans le formulaire du bail ; rappel + "Les lui demander à nouveau" sur la fiche ; parts barrées dans la saisie de la taxe. Corrigé aussi : "pas cette année" partait en régularisation et se perdait à la ressaisie.
- Tests : test121 (nouveau, 48 OK), test29, test5, test111, test93 OK ; test30 pas lancé (cdnjs bloqué ici). avant_apres sur GTP : la tâche d'Emma disparaît (départ 7 → 6 étapes). Relecteur : OK.
- PAS EN LIGNE : jeton Cloudflare.

### 11/12/2026 — Canal SCI · Appli : dépenses en double (banque branchée + Pennylane), demande GTP urgente
- Expert banque : une sortie déjà rangée depuis l'autre source n'est plus recréée (même montant, ±1 jour, libellé proche, sources différentes ; références voisines et prêts 03/04 distingués) ; l'autre numéro est gardé dans `txAutre` (saveAuto). Carte "⚠️ N dépenses comptées 2 fois" (Compta › Dépenses) + tâche urgente : "Tout fusionner", "Fusionner", "Pas un doublon", Annuler ; garde la dépense la plus complète (facture, ventilation de prêt…).
- GTP : 35 paires, 122 332,68 € (dont 113 314 € d'acquisition). Simulation après "Tout fusionner" : charges d'exploitation 10 527 → 6 638 €, déficit −16 626 → −12 737 €, IS 0 ; FEC intact. Rien n'est fusionné tant que Théo ne clique pas.
- Tests : test120 (nouveau, 28 vérifications), test5, 42, 72, 114, 118, 119 OK ; avant_apres (lit maintenant la table banque) : seule différence, la nouvelle tâche. Relecteur : OK.
- Petits défauts notés par le relecteur (non bloquants) : ligne d'amortissement de travaux liée à la dépense enlevée non reportée ; message "fusionné" affiché par-dessus le refus d'un mois clôturé ; texte de la carte qui cite Pennylane même sans Pennylane.
- PAS EN LIGNE : jeton Cloudflare toujours en secret réseau.

### 07/12/2026 — Canal SCI · Appli : mail d'avenant ordures ménagères (demande GTP) ; publication sans .env
- `docAvenantOpen` + nouvelle `mailAvenantTeom` : pour un avenant "teom", le mail explique la taxe de l'année (part du lot si immeuble), le calcul ÷ 12 (arrondi au centime signalé), le nouveau total, la régularisation annuelle (ou "forfait"). Salutation : prénoms de tous les colocataires ; "à vous deux" / "à tous" si un nom n'a pas de prénom ("Margottet – Fravelle"). Toujours au vouvoiement : l'appli n'a pas de réglage de ton.
- `teomChoix` : la mensualité proposée part de la part du lot (`teomLot`) et plus de la taxe de tout l'immeuble (remarque du relecteur).
- Vérifié sur une copie locale GTP : Steve 140 € ÷ 12 = 11,67 €, total 526,67 € ; Margottet 133 € ÷ 12 = 11,09 €, total 623,09 €. test29 32/32 (2 vérifications ajoutées), test5 sans erreur, avant_apres : aucune différence ; relecteur : OK.
- `build.py` : sans .env, reprend la configuration publique de l'appli en ligne ; `deploy.sh` : numéro de compte Cloudflare par défaut.
- PAS EN LIGNE : envoi des fichiers refusé par Cloudflare (voir À faire).

### 30/11/2026 — Canal SCI · Appli : budget IA des tests à part
- `supabase/ia_budget_tests.sql` appliqué en base (accord de Théo : "Oui go") : `ia_etat` compte séparément les comptes …@gestion-test.fr. Vrais utilisateurs : 3 $ par mois rien que pour eux ; tests : bloqués à 2/3 du budget (2 $). Au pire 5 $ par mois en tout.
- Vérifié en base : vrais utilisateurs à 0,92 $ sur 3 $ → l'IA est rouverte pour eux tout de suite ; compte de test à 2,29 $ (compté 3,43 $) → reste bloqué jusqu'au 1er décembre.
- Aucun changement de l'appli ni de la fonction serveur `ia` (elle lit déjà `global_cout`), donc pas de mise en ligne. Non vérifié : un vrai appel IA depuis l'appli.
- Jeton Cloudflare de l'environnement vérifié (actif) : `./deploy.sh` n'est plus bloqué.

### 30/11/2026 (4) — Organisation en canaux et experts
- Deux canaux : **SCI · Appli** (code et mise en ligne, seul à toucher au code) et **SCI · GTP Invest** (gestion de GTP : données, papiers, comptable). L'ancien canal "Appli gestion SCI" devient l'historique. Rôles et règles : `docs/equipe.md`.
- Experts du canal Appli : `.claude/agents/compta-fiscal.md`, `loyers.md`, `banque.md`, `relecteur.md` (avant chaque mise en ligne). Mémoire par domaine : `docs/compta.md`, `docs/loyers.md`, `docs/banque.md`, `docs/gtp.md` (sans données personnelles). Demandes GTP → Appli : `docs/demandes.md`.
- "À faire" de GTP déplacé de ce journal vers `docs/gtp.md`.
- `tests/avant_apres.js` : compare la version du dernier commit et la version modifiée sur une copie des vraies données GTP (4 dates : loyers, dettes, étalement, tâches, quittances, trésorerie, connecteur, pages). Rien n'est écrit, la copie est effacée. Lancé : aucune différence.
- Sans `.env` (nouveau canal) : `tests/sql.py` et `tests/deploy_fn.sh` passent par le jeton Supabase enregistré dans l'environnement cloud (vérifié) ; `deploy.sh` attend le jeton Cloudflare comme secret réseau de l'environnement. Refusé par la sécurité (normal) : copier toutes les clés dans la base, et écrire des données personnelles des locataires dans le dépôt.

### 30/11/2026 (3) — Comptes annuels d'une SCI à l'IS : compte de résultat, bilan, impôt, acomptes, liasse 2065 + 2033 (vague 3, briques 14 à 16)
- **Reprise** (`ouvertureComptes`, `S.sci.ouverture`) : le dernier bilan du comptable (cases 120, 126-132, 134, 136, 156, 172, 173, 072, 084, déficits 870, IS de l'année pour les acomptes). Les années suivantes s'enchaînent toutes seules.
- **Compte de résultat** (`compteResultat`) : produits = encaissé + loyers dus et pas payés au 31/12 − payés d'avance (et l'inverse au 1er janvier) ; charges par case 2033-B (242 charges externes, 244 impôts et taxes, 254 amortissements, 294 intérêts) via le compte de chaque catégorie ; IS, dividendes, remboursements de compte courant, capital d'emprunt, achat et travaux d'amélioration exclus.
- **Impôt** (`impotIS`) : déficits antérieurs imputés (plafond 1 M€ + 50 %), 15 % jusqu'à 42 500 € si conditions (réglage "Taux réduit"), 25 % au-delà ; acomptes (4 × 25 % de l'impôt de l'an dernier s'il dépasse 3 000 €), solde ou trop versé.
- **Bilan** (`bilanIS`) : immobilisations et amortissements, loyers dus, créance d'impôt, banque au 31/12 (lue dans la banque branchée ou saisie) ; capital, réserves, report à nouveau (+ résultat de l'an dernier − dividendes votés), résultat, emprunts (tableaux de prêt, sinon départ − capital remboursé), comptes courants (apports classés, avances), dépôts de garantie, loyers payés d'avance. **Contrôle** : s'il ne s'équilibre pas, l'écart est affiché avec les causes probables.
- **Liasse** (`liasseIS`) : 2033-A, 2033-B (résultat fiscal 312/352/360/370, déficits 982/983/860/870), 2033-C (immobilisations 420…496, amortissements 520…576), 2033-F (associés ≥ 10 %), 2065 (impôt, solde 2572, acomptes). Numéros de cases vérifiés sur le formulaire officiel 2033-SD millésime 2026 (impots.gouv). Dépôt : espace professionnel, saisie en ligne (EFI), possible si recettes ≤ 236 000 €.
- **Carte "🧾 Comptes"** dans Compta › Comptable (SCI à l'IS) : résultat avant impôt, impôt, "Bilan équilibré" ou écart, liste de ce qui manque avec un bouton chacun. **À faire** : acomptes (15/03, 15/06, 15/09, 15/12), solde avant le 15/05, "📄 Préparer la liasse" sur la tâche 2065. **PV d'AG** : résultat après impôt. **Connecteur** : `comptes_societe`. Nouvelles catégories : Impôt sur les sociétés, Dividendes versés, Remboursement à un associé (hors résultat), avec règles banque.
- Vérifié : nouveau `tests/test119.js` 21/21 (une année complète refaite à la main : 12 600 de loyers, impôt 653 après 2 000 de déficit, bilan équilibré à 100 747, chaque case de la liasse). test116, 117, 118, 42, 29, 53, 72, 111, 58, 38, 23, 15, 17, 22, 25, 55, 70, 71 OK. Comparaison avant/après sur les données GTP : identique hors Compta. En ligne.
- Pas vérifié : les chiffres réels de GTP (il faut le bilan 2025 de Jean-Christophe) ; factures fournisseurs non payées au 31/12 (charges à payer) et charges payées d'avance : pas gérées (comptées à la date de paiement) ; cases 2065 page 1 non numérotées (montants donnés en clair).

### 30/11/2026 (2) — Aide CAF versée au bailleur (tiers payant) et locataires sous tutelle
- **Fiche locataire** (Plus › "🏛 Aide CAF / tutelle", `editCAF`) : payeur (locataire ou tutelle : organisme, e-mail, interlocuteur), versement direct CAF (n° d'allocataire, mois de début, montant ; vide = à confirmer), n° de tiers CAF de la SCI (`S.sci.cafTiers`). Données : `b.payeur`, `b.caf = { direct, allocataire, debut, aides: [{depuis, montant|null}], auPayeur: [mois] }`.
- **Loyer coupé en deux** (dans `echeance`, seulement si `aideCAF(b, m)`) : part CAF = aide, part locataire = loyer + charges − aide, chacune son statut. `e.reste`/`e.statut` = part du locataire (donc dette, relances, impayés) ; `e.caf = { attendu, paye, reste, statut: attente|retard|avenir|paye, inconnu, limite }`. Paiement CAF = `mode: "caf"`. Ce que l'un paie en trop couvre l'autre.
- **Décalage** : la part CAF du mois M est "en attente CAF" (gris) jusqu'au 10 du mois M+1, puis "retard CAF" (orange) + tâche "CAF : aide de … pas reçue". Montant inconnu : ce que le locataire ne paie pas est attendu de la CAF ; au 1er versement, la fiche propose "Oui, X € par mois".
- **Mois de transition** ("Un mois versé à la tutelle") : pas de part CAF, tout est dû par le payeur. **Nouveau montant** à partir d'un mois (les mois passés ne bougent pas).
- **Signalement** : part du locataire impayée 2 mois → tâche urgente "Signaler l'impayé à la CAF" + courrier (allocataire, tiers, tableau) + lien caf.fr.
- **Quittance** seulement quand les deux parts sont payées (`solde(e)`), avec "dont aide au logement versée par la CAF" et "reste payé par le locataire". Avis : part à la charge du locataire. Relance : sa part. Courriers adressés à la tutelle (`emailDe`), en-tête "représenté(e) par …".
- **Banque** : virement CAF (libellé CAF/APL…, n° d'allocataire ou nom, ou seul locataire concerné) → part CAF des mois en attente ; virement de la tutelle (1er mot de l'organisme, ex. UDAF) → locataire. **Trésorerie** : part CAF comptée le mois suivant. **Accueil** : compteur "attente CAF". **Connecteur Claude** : `qui_doit` (locataire, tutelle, CAF), `attente_caf` et `retard_caf` dans resume_du_mois, `payeur` et `aide_caf_versee_au_bailleur` dans locataires ; description de l'outil impayes mise à jour (fonction mcp redéployée).
- **GTP INVEST paramétré** (SQL, historique gardé) : Margottet – Fravelle, tutelle UDAF de la Manche (comptatutelles@udaf50.asso.fr), allocataire 0560811, CAF directe dès le loyer de décembre 2026, montant à confirmer, novembre 2026 versé à la tutelle ; tiers SCI 501 155491 0001.
- Vérifié : nouvelle et ancienne version comparées sur une copie locale des données GTP à 4 dates (30/11, 05/12, 15/12, 12/01) : loyers, dettes, étalement Godefroy, tâches, quittances, pages Accueil / Loyers / fiches / À faire **identiques** pour les autres locataires (seul ajout : champ `caf: 0` dans la trésorerie, et champs ajoutés au connecteur). Nouveau `tests/test118.js` 24/24. test15, 17, 22, 23, 25, 29, 38, 42, 53, 55, 58, 70, 71, 72, 111, 116, 117 OK. En ligne.
- Pas vérifié : le libellé exact du virement de la CAF et de l'UDAF sur le relevé GTP (règle devinée : "CAF"/"APL" + n° d'allocataire ; "UDAF") ; l'envoi réel d'un e-mail à l'UDAF ; le connecteur publié (il se met à jour à la prochaine ouverture de l'appli par Théo).

### 30/11/2026 — Amortissements de la SCI à l'IS (vague 3, brique 13) ; prêts jamais enregistrés en ligne : réparé
- **Bug serveur réparé** : la liste des collections autorisées (`docs_coll_check`) oubliait `prets` depuis le 13/11. Chaque prêt était refusé, et tout le lot d'enregistrements du téléphone restait bloqué dans la file (message "Pas de connexion"). Ajout de `prets` et `immos` (supabase/prets_immos.sql, appliqué) ; historique des modifs aussi pour `immos`. 0 prêt en ligne au moment de la réparation : ceux saisis sur un téléphone partiront à sa prochaine ouverture (pas vérifiable d'ici).
- **Amortissements** (`immos()`, `cumulImmo`, `dotImmo`, `dotationsAnnee`, `sectionAmort`, `editImmo`, `repriseComptable`, `amortDepuisAchat`, `tableauAmort`), seulement pour une SCI à l'IS :
  - Compta › Comptable : carte "🧱 Amortissements" : "Repartir du tableau du comptable" (année du tableau, puis chaque ligne avec "déjà amorti au 31/12") ou "Calculer depuis le prix d'achat" (terrain 15 % jamais amorti ; bâti : gros œuvre 60 %/50 ans, toiture-façade 15 %/25 ans, installations 15 %/20 ans, agencements 10 %/10 ans).
  - Linéaire, prorata la 1re année sur 360 jours. Après la reprise, l'appli continue à partir du cumul du comptable.
  - Les dépenses "Travaux d'amélioration" faites après la reprise deviennent des lignes toutes seules (10 ans, modifiable).
  - Résultat de la SCI à l'IS (`resultatAnnee`, donc PV d'AG) : travaux d'amélioration retirés des charges, dotations déduites. FEC : dotations au 31/12 (6811 / 28131, 28135…). Tableau complet en PDF. Tâche "Amortissements de la SCI à mettre en place" (s'il n'y a aucune ligne).
  - Nouvelle collection `immos` (COLLS, blank, sauvegarde du lundi redéployée). Lexique "amortissement". Nouveauté listée (sans notification).
- Tests : nouveau `tests/test117.js` 22/22 (calculs refaits à la main, reprise, travaux, résultat, FEC, écrans, prêt + amortissement enregistrés en ligne avec le compte de test). test42 40/40, test116 13/13, test111 13/13, test72 14/14, test23 OK. test5 : 2 erreurs de chargement réseau (déjà là avant le changement, environnement). En ligne (3e7298a).
- Pas vérifié : les chiffres sur GTP (il faut le tableau des amortissements de Jean-Christophe) ; la durée exacte et la base (360 ou 365 jours) qu'il utilise.

### 24/11/2026 — suite complète des 98 tests, À faire épuré, budget IA épuisé par les tests

- **Suite complète** (98 tests, un par un) : 81 OK du premier coup. Relancés seuls : 4, 9, 64 OK ; 62 OK pour tout ce qui ne demande pas l'IA (pdf.js local ajouté). Pas des bugs de l'appli : 2 (vieux test, échouait déjà avant), 30 et 37 (internet bloqué ici), 50 (comptes jetables à créer à part : U_PROP, U_A1, U_A2, U_MDP), et les tests de vraie IA 48, 49, 52, 57, 62 (fin), 63, 85, 87, 99 : **IA en pause pour tout le monde** (voir À faire).
- Tests corrigés : 4 (chemin de jsPDF), 46 (JSZip dans tests/vendor/jszip/package/dist, non versionné), 62 (pdf.js local), 64 (4 prochaines sorties). Les tests qui plantent laissent des espaces sur les comptes de test et font échouer les suivants : vider avant chaque test (`delete from espaces … where email like '%@gestion-test.fr'`).
- À faire : plus de double bouton "C'est fait" (`actsTache`) ; détecteurs de fumée et assurance du propriétaire regroupés ("N obligations à vérifier", `LIB_TACHES.leg`).
- Boîte à documents : la reconnaissance des factures (mots entiers) ne peut plus bloquer le rangement automatique.
- En ligne (d0d3425). Aucune erreur remontée par de vrais utilisateurs pour l'instant.

### 23/11/2026 (soir) — erreurs qui remontent toutes seules, procès-verbal d'assemblée générale

- **Erreurs des utilisateurs** : `noterErreur` (événements "error" et "unhandledrejection") → fonction serveur `noter_erreur` → table `erreurs` (supabase/erreurs.sql : lisible seulement en SQL, 30 par personne et par heure). Message (e-mails et longs numéros effacés), page (sans ce qui suit "=" ou "?"), version, navigateur, espace. Pas les coupures de réseau ; 6 erreurs différentes au plus par ouverture. Ligne ajoutée dans la page confidentialité. À lire en début de session (règle ajoutée dans CLAUDE.md).
- **Assemblée générale** (`pvAG`, `docPvAG`, `resultatAnnee`) : procès-verbal d'AGO annuelle pré-rempli (SCI, capital, siège, SIREN, présents et parts, 4 résolutions : comptes, affectation, quitus, pouvoirs). IR : répartition du résultat par associé ; IS : report à nouveau, réserves ou dividendes ; perte au report à nouveau ; vote à l'unanimité ou "par X parts sur Y". Signature à l'écran (président + associés). Depuis la tâche "Assemblée générale" (mai-juillet), Compta › Comptable (années passées) et le menu Plus de Compta. Capital social gardé dans la fiche SCI.
- Connecteur Claude : le bouton d'aide "?" n'apparaît plus dans le texte des tâches ("? Obligatoire en copropriété…", vu dans les vraies données GTP).
- Test **116** (13/13). Tests 5, 115 OK. En ligne (913bedb), nouveauté ajoutée sans notification.
- **Pas vérifié** : le procès-verbal relu par un juriste (modèle standard d'AGO de SCI) ; la suite complète des tests tourne (résultat dans l'entrée suivante).

### 23/11/2026 — factures comme Pennylane : chaque paiement a sa facture, pack pour le comptable

- Demande de Théo : "le comptable me demande des factures" ; scanner, proposition de rangement, commentaires, l'appli demande la facture de chaque frais, et comment l'obtenir.
- Données : sur la dépense, `factureId` (→ S.fichiers), `sansFacture` (raison), `notes` [{ qui, le, txt }] ; sur le fichier, `depenseId`. Pas demandé pour les prêts ni les frais bancaires (`SANS_FACTURE_CAT`). Une taxe foncière dont l'avis est rangé dans le logement compte comme justifiée.
- `listeFactures(y)` : dépenses sans facture + sorties de la banque pas encore rangées (joindre la facture ou dire "pas de facture" les range, catégorie devinée par la banque ou le libellé). Compta › Dépenses et › Comptable : carte "N factures à retrouver" (%), "📎 Ajouter les factures" (`assistantFactures` : une question à la fois, 📸 photo, 📄 fichier, 📁 déjà dans l'appli, ❓ comment l'obtenir, 🚫 pas de facture, "Plus tard ›"). Badge "📎 facture" / "❓ facture" sur chaque dépense ; fiche dépense : facture (voir, détacher, ajouter) + 💬 commentaires.
- Rapprochement : une facture lue (photo de facture, lecture par l'IA, boîte à documents) avec le même montant qu'un paiement sans facture (à 75 jours) → "C'est la facture de ce paiement ?" et reliée au lieu de créer une 2e dépense (avant, une photo de facture d'un paiement déjà vu à la banque comptait la dépense deux fois). Le PDF joint est relu : montant différent → alerte.
- "Comment l'obtenir ?" (`GUIDES_FACT`) : Amazon, Leroy Merlin, Castorama, magasins de bricolage, EDF, Engie, TotalEnergies, eau, opérateurs, impots.gouv, syndic, assurances, sites d'annonces, abonnements en ligne, PayPal, notaire, diagnostiqueur ; sinon "✉️ Demander la facture" : message tout prêt (montant, date, au nom de la SCI et son adresse), ouvert dans la messagerie, rien ne part tout seul.
- Nouveau paiement vu à la banque : "🧾 47 € · Leroy Merlin : tu as la facture ?" (une fois, à l'ouverture ; la première fois on ne remonte pas l'historique). À faire : "📎 N factures à retrouver" (+ l'année d'avant jusqu'à fin mai).
- 📦 Pack pour le comptable (`packComptable`) : .zip avec le FEC, toutes les factures nommées "date libellé montant", la liste Excel (facture, MANQUANTE, raison, commentaires, paiements pas encore rangés) et un lisez-moi. "👤 Inviter mon comptable" ouvre Réglages › Membres (lecture seule : il voit la carte et télécharge le pack, mais ne peut pas commenter).
- Copie dans le Drive (dossier "Factures (Gestion locative)" › année) si le Drive est branché : bonus silencieux, désactivable sous "Pourquoi ?".
- Corrigé au passage : "FRAIS TENUE DE COMPTE", frais de carte, de virement ou de rejet, intérêts débiteurs reconnus comme frais bancaires.
- Test **115** (23/23, compte de test réel). Tests 5, 17, 23, 35, 42, 51, 55, 58, 66, 67, 69, 70, 71, 72, 83, 96, 102, 113 OK (test30 échouait déjà avant : il lit une image par internet, bloqué ici). En ligne (ca08790), nouveauté ajoutée sans notification.
- **Pas vérifié** : copie dans un vrai Google Drive (droit drive.file, testée nulle part) ; photo d'un vrai ticket (lecture d'image) ; le comptable en lecture seule ne peut pas écrire de commentaire.

### 21/11/2026 (nuit) — meublé au régime réel (LMNP) : micro ou réel, amortissements, dossier pour le comptable

- Choix d'après le comparatif (Rentila, Qalimo, BailFacile, Smovin) : le LMNP au réel était le gros manque gratuit (annoncé dans "Prochaines sorties", retiré de la liste).
- `amortLMNP`, `anneeLMNP`, `calculLMNP` : logement = prix frais compris × (1 − part du terrain, 15 % par défaut) ÷ 30 ans ; meubles ÷ 7 ans ; dépenses "Travaux d'amélioration" ÷ 10 ans (plus déduites d'un coup) ; années pleines depuis "loué meublé depuis" (1er bail meublé, ou réglage). Une seule activité pour tous les meublés. Rejoue les années (15 max) : l'amortissement ne crée jamais de perte, le surplus est reporté sans limite (39 C) ; perte venant des charges reportée 10 ans sur les bénéfices meublés. Comparaison avec le micro-BIC (50 %, plafond 77 700 €).
- Écran dans Compta › Comptable (nom propre), partie meublé : duel "Micro-BIC / Réel" (montants imposés), verdict + économie estimée (tranche 30 % + 17,2 %), "⚙️ Prix et meubles" (`reglerLMNP` : prix, terrain, meubles, année de début), "📄 Dossier pour le comptable" (`dossierLMNP` : par logement, charges par catégorie, résultat, reports), "Le calcul au réel" et "Pourquoi ?" repliés (réintégration des amortissements dans la plus-value depuis 2025, cases 5NA/5NY à confirmer).
- Test **114** (12/12, chiffres calculés à la main : 150 000 € à 15 % de terrain → 4 250 €/an ; 7 000 € de meubles → 1 000 €/an ; plafond ; perte reportée ; réglages ; dossier). Tests 5, 106, 113 OK. En ligne, nouveauté ajoutée sans notification (pas d'annonce avant le 26/11).
- **Pas vérifié** : relecture par un expert-comptable (durées par défaut, années pleines sans prorata, pas de décomposition par composants, cases 5NA/5NY).

### 21/11/2026 (soir) — contrôle visuel de toutes les pages (iPhone, Android, petit écran, clair et sombre)

- Nouveau `tests/test113.js` : ouvre 22 pages et les fenêtres principales sur iPhone 390, Android 412 et petit écran 320, clair et sombre ; repère page plus large que l'écran, élément qui dépasse, texte coupé, bouton trop petit pour le doigt, erreurs JS. Résultat final : tout est propre.
- Corrigé : page "Intégrations" qui plantait sans connexion (mode "sur cet appareil") ; liste des Biens sur petit écran (320 px) : la pastille "En retard · 16 j" écrasait le texte (58 px), elle passe sur deux lignes ; écran de chargement qui affichait "Synchronisé" en haut (maintenant "Chargement…", rien sur l'écran de connexion).
- Vérifié sans problème : aucun champ de saisie sous 16 px (pas de zoom automatique sur iPhone), encoche iPhone prise en compte, clavier Android (`interactive-widget`).
- Tests 5, 110, 111, 112, 113 OK. En ligne.
- Pas vérifié : sur un vrai téléphone ; les petits sauts de mise en page pendant le chargement avec un vrai compte (pas mesurés).

### 21/11/2026 — plusieurs espaces et Drive partagé : chaque dossier dans un seul espace ; autre compte Google ; immeubles

- **Problème trouvé** : avec la méthode principale (dossier Drive partagé avec l'appli), le serveur rendait **tous** les dossiers partagés de la personne dans **chaque** espace. Avec une SCI avec Paul et une autre avec Marc, les papiers de l'une pouvaient être proposés, voire rangés tout seuls, dans l'autre.
- **Corrigé** : table `partage_dossiers` (personne, dossier, espace ; `supabase/partage_espaces.sql`, appliqué, RLS : seulement un espace où l'on est éditeur). La fonction `partage` (action `lister` avec `espace`) ne rend que ce qui est à cet espace ou pas encore attribué ; le dossier attribué le plus proche décide, donc un sous-dossier peut aller dans un autre espace (`filtrerEspace`, testé avec le vrai code). Sans `espace` (ancienne appli en cache) : comme avant.
- **Appli** : `attribuerLibres` — un seul espace : tout va dedans ; plusieurs : un dossier déjà utilisé ici (document rangé, dossier relié à un logement) reste ici, ce qu'on vient de partager depuis cet espace ("C'est fait") va ici, le reste attend la carte "📁 … : pour quel espace ?" en haut de Documents (un bouton par espace) sans être lu ni rangé. "Dossiers et logements" › "Ce dossier =" propose "📦 l'envoyer dans <autre espace>" (Annuler, Ouvrir l'autre espace ; si des documents de ce dossier étaient déjà rangés ici : "Les retirer d'ici", avec Annuler).
- **Autre compte Google** (dossier sur le compte Google de la SCI…) : "+ Un autre compte Google" dans "Ajouter un dossier", Réglages › Google Drive et quand rien n'est trouvé. Connexion Google "openid email" seulement (pas d'écran "appli non validée"), le serveur garde l'adresse (table `google_adresses`, écriture réservée au serveur) et jette le jeton. Un faux code et l'écriture directe sont refusés (test).
- **Immeubles** : un papier qui ne cite que l'adresse commune à plusieurs lots ("Facture plombier 12 rue des Lilas") allait nulle part (égalité) ; il va maintenant dans la fiche de l'immeuble (et se range tout seul). Sans fiche immeuble : toujours proposé, pas deviné.
- **Bug serveur Drive** : "Débrancher" ne débranchait pas quand Gmail était branché avec Google (un commentaire `//` masquait la ligne, le `if` portait sur l'effacement). Corrigé, publié.
- **Écran "Ajouter un document"** : avec plusieurs espaces, "Va dans <espace> · Changer d'espace".
- **Limite connue** : la connexion "fichiers un par un" (sélecteur Google) reste une par personne, pour tous ses espaces ; les fichiers choisis, eux, sont rangés par espace. Pour un autre compte dans un autre espace : partager le dossier (méthode principale).
- Test **112** (23/23, vraie base, deux espaces temporaires supprimés à la fin). Série complète relancée : rien de cassé (échouent seulement les tests de vraie IA, budget du mois épuisé, et le test30 déjà en échec avant). Espaces laissés par les tests IA nettoyés sur test-a. En ligne, nouveauté ajoutée sans notification.
- **Pas vérifié** : avec un vrai Drive partagé et un vrai second compte Google (la connexion "openid email" n'a pas été essayée en vrai) ; les espaces réels de Théo (au 1er passage, les dossiers pas encore utilisés dans l'espace ouvert demanderont "pour quel espace ?").

### 21/11/2026 — deux relecteurs automatiques : relecture du code récent + 2e audit "débutant" ; 20 corrections

- **Relecture du code (diff 092983e..HEAD)** — corrigé : relevé PDF, la bonne année pour chaque ligne "jj/mm" (`periodeReleve`, `anneeLigne` : relevé de décembre édité en janvier, relevé à cheval sur deux ans) ; envoi de plusieurs documents ou "Annuler" une suppression après un changement d'espace (arrêté, jamais dans l'autre espace) ; code commune oublié quand l'adresse du logement change ; relevé reçu dans la boîte : plus de message à chaque ouverture, marqué lu seulement si la lecture a marché (`importerReleveFichier` renvoie true) ; "Pas besoin" respecté par les tâches d'assurance du locataire et de taxe foncière ; retard de l'an dernier compté sur la fiche en janvier ; Annuler d'un bail commercial (plus de "undefined") ; lien retour avec "$&" dans un nom. Serveur Qonto : dates à l'heure de Paris ; un nouveau branchement remplace proprement l'ancien (accès révoqué, anciennes opérations et comptes effacés).
- **2e audit débutant** (état des lieux, Compta, Réglages, recherche, "+", À faire, régularisation, relouer) — corrigé : régularisation des charges, provisions des mois d'avant le suivi comptées (le locataire était facturé de tout) + lignes mal écrites signalées ; avenant de provision proposé APRÈS le courrier de décompte (il le cachait) ; Bilan PDF = même calcul que la Compta (intérêts des tableaux de prêt, dépenses déjà ventilées) ; 2044 : intérêts d'un prêt "général" ; 2072 : taxe foncière sans les ordures ménagères, charges récupérables à part ; nom propre : plus de "Part de chaque associé" ni "La SCI en général" ; tâches DPE G et F avec boutons et "C'est fait" ; DPE G : relouer interdit dit dans Relouer et l'annonce ; candidat choisi : dépôt, date d'entrée et Visale repris, la liste "Relouer" se ferme (plus de 2e bail par erreur) ; retenue sans montant pas retenue (pas testé : l'exemple n'a pas d'état des lieux de sortie) ; parts d'associés non numériques refusées ; annonce : plus de "Pas d'e-mail pour ce locataire".
- Laissés (gêne, pas bug) : recherche d'un logement → liste des Biens ; suppression d'une photo d'EDL / d'un rappel sans Annuler ; démarrage "C'est en place" sans Drive ; régularisation proposée sur l'année en cours dans Compta › Plus ; "Famille n'est pas là ?" ; champ PNO loin dans le formulaire.
- Tests 110 (relecture, 7) et 111 (audit, 12) nouveaux OK.

### 21/11/2026 — Qonto (clé API de l'utilisateur, gratuit, lecture seule)

- Pourquoi : seule façon gratuite d'avoir la banque automatique pour d'autres que Théo en attendant le contrat Enable Banking ; beaucoup de SCI sont chez Qonto.
- Serveur (fonction banque-directe, v6) : action `qonto_brancher` {espace, login, cle} (propriétaire seulement) : vérifie la clé avec GET /v2/organization (en-tête `Authorization: login:clé`, doc docs.qonto.com), garde la clé chiffrée dans le coffre (`supabase/qonto.sql` : qonto_cle_poser / lire / retirer, service_role seulement, appliqué), crée la ligne banque_directe {banque "Qonto", type_compte "qonto", session_id "qonto"} et lit les opérations (GET /v2/transactions, completed, 120 jours, 100 par page, bank_account_id sinon iban ; side debit = négatif ; libellé = label · référence · note). Opérations et comptes rangés avec la source "enablebanking" (l'appli les traite comme la banque en direct : référence pour pointer les loyers). Relu toutes les 6 heures par la tâche planifiée existante ("toutes") et à l'ouverture. Débrancher efface la clé. Une ligne Qonto ne rend PAS "ouverte" la banque Enable Banking (`banqueOuverte` et `bqOuverte` l'ignorent). Uniquement des GET vers Qonto.
- Appli : `blocQonto()` "🟣 Ta banque est Qonto ? · Brancher Qonto" (Compta › Banque quand rien n'est branché, Réglages › Banque), `brancherQonto()` (3 étapes : Paramètres › Intégrations et partenariats › Clé API ; identifiant + clé secrète ; "Est-ce sûr ?" replié ; erreur affichée dans la fenêtre) ; une fois branché : bloc "🟣 Qonto" (pas de date d'accord), "Rebrancher Qonto" si la clé est refusée. Mentions légales : paragraphe Qonto.
- Test109 (nouveau, vraie base + vrai serveur Qonto avec une clé fausse, 11 contrôles) OK. **Pas vérifié** : avec un vrai compte Qonto (lecture des comptes et des opérations).

### 21/11/2026 — Dropbox (sélecteur officiel, gratuit)

- "📦 Choisir dans Dropbox" dans Ajouter un document (fiche logement : catégorie devinée par fichier, locataire, copiés dans l'appli, "Voir / En ajouter / Annuler") et "📦 Depuis Dropbox" dans Docs › Ajouter un document (vers la boîte : lus et rangés tout seuls). Sélecteur "Chooser" de Dropbox (dropins.js, liens directs temporaires vers les seuls fichiers choisis) ; fichiers trop lourds (> 20 Mo) ou liens expirés signalés. Fonctions : `dropboxDispo`, `chargerDropbox`, `choisirDropbox`, `fichiersDropbox`, `dropboxVersLogement`, `dropboxVersBoite`.
- Clé : `DROPBOX_APP_KEY` dans .env (publique, comme l'identifiant Google), mise par build.py dans `APP_SUPABASE.dropbox`. Vide = boutons cachés (état actuel).
- Mentions légales : paragraphe Dropbox. Test108 (nouveau, vraie base, Dropbox simulé, 9 contrôles) OK.
- 21/11 : clé reçue (appli "Gestion locative pro perso", clé vérifiée auprès de Dropbox : la bonne lecture est `e8lwqyzccstn6ma`, avec un l), mise dans .env (DROPBOX_APP_KEY), publiée. Vérifié en ligne sur les deux adresses : le bouton est là et la fenêtre Dropbox s'ouvre (page de connexion Dropbox). Pas vérifié : après connexion (domaines autorisés dans les réglages de l'appli Dropbox).
- Étapes données à Théo : https://www.dropbox.com/developers/apps › Create app › "Scoped access" › "App folder" › nom "Gestion locative" › Create ; onglet Settings : "Chooser / Saver / Embedder domains" : ajouter `sci-gestion-locative.com` et `gestion-locative-sci.pages.dev` ; copier l'"App key" (PAS l'App secret) et l'envoyer à Claude. Ensuite (Claude) : DROPBOX_APP_KEY dans .env, build, deploy, essai réel.

### 21/11/2026 — connecteurs gratuits : zone tendue officielle et loyers du marché par commune

- Demande de Théo : "des vrais connecteurs gratuits, pas compliqués, utiles". Choisis : données publiques sans compte ni clé.
- `donnees/zones-tendues.json` (11 Ko) : communes des agglomérations de plus de 50 000 habitants en zone tendue (liste "PlusDe50000" du simulateur Zones tendues de service-public.fr, gitlab pidila/sp-simulateurs-data, relevée le 21/11/2026). La 2e liste du simulateur ("DesequilibreOffreEtDemande", communes touristiques ajoutées en 2023, dont Agon-Coutainville) n'est PAS reprise : pas sûr qu'elle donne le préavis d'1 mois. À faire confirmer.
- `donnees/loyers-2025.json` (1 Mo, chargé à la demande) : "Carte des loyers" 2025 du ministère (data.gouv), loyer d'annonce charges comprises €/m² par commune : app 1-2 p., app 3+ p., maison, appartement, + estimation à la commune ou à la maille. Copiés dans dist/ par build.py.
- Appli : code commune du logement (`inseeDe` : bi.insee, sinon début de l'identifiant d'adresse BAN, sinon recherche d'adresse ; gardé avec saveAuto) ; arrondissements de Paris/Lyon/Marseille ramenés à la commune pour la zone tendue. Fiche logement : carte "📍 À <ville>" (`blocCommune`) : zone tendue ou non (préavis 1 ou 3 mois, loyer encadré à la relocation), loyer des annonces €/m² et pour la surface, écart avec le loyer actuel (dans la moyenne ±10 %, au-dessus, en dessous), source + mention de l'encadrement à Paris, Lyon, Villeurbanne, Lille, Bordeaux, Montpellier. Pas pour un local, un parking ou un immeuble.
- Départ (`finBail`) : "Préavis du locataire : 1 mois (zone tendue)" / 3 mois / 1 mois meublé (`preavisLocataire`), date de sortie proposée = préavis reçu + durée ; parcours de départ précisé. Nouveau locataire en zone tendue, ancien parti il y a moins de 18 mois : rappel que le loyer hors charges ne peut pas dépasser l'ancien.
- Test107 (nouveau, 11 contrôles : Rennes, Agon, Lyon 3e) OK.

### 21/11/2026 — déclaration de revenus en nom propre (2044, micro-foncier, meublé micro-BIC)

- Comparaison avec Rentila, Qalimo, BailFacile, Smovin (sources web, comparatifs souvent sponsorisés) : manques principaux = banque pour tous (devis), signature électronique certifiée, déclaration 2044 / LMNP, appli dans les stores. Théo a choisi la 2044.
- `calcul2044(y)` : logements vides (bail vide/commercial/pro ou logement vide) → revenus fonciers ; meublés (bail meublé/étudiant/mobilité, ou logement meublé sans bail) → micro-BIC. Ligne 211 = loyers encaissés sans les charges (`recettes`) ; 221 (gestion, honoraires, diagnostics), 222 (20 € × logement vide), 223 (PNO, GLI), 224 (travaux), 227 (taxe foncière − TEOM de la taxe liée), 229 (copro non récupérable) ; 250 (intérêts + assurance emprunteur + tableaux de prêt, y compris prêt de l'immeuble) ; dépenses récupérables, capital et achat exclus ; frais bancaires, énergie, catégorie Autre et dépenses sans logement (s'il y a du meublé) → "à vérifier". 261 ; 4BA ; déficit : 4BC (hors intérêts, ≤ 10 700 €) et 4BB (intérêts non couverts + excédent). Micro-foncier (4BE) si loyers ≤ 15 000 €, conseil = le moins imposé (réel − 4BC vs 70 %). Meublé : 5ND = loyers charges comprises, base 50 %, alerte si charges > 50 % (réel avec comptable).
- Écran `declaration2044(y)` dans Compta › Comptable (nom propre seulement) : "👉 le plus avantageux", cases 2042, lignes 2044 (dépliées si réel), meublé, dépenses à vérifier, "Copier les montants", lien impots.gouv, "Pourquoi ces chiffres ?". Lexique "decl2044". À faire (nom propre) : "Déclarer tes loyers <année>" du 10/04 au 28/05 + "Voir mes montants" ; plus d'AG / 2072 / CFE pour un particulier.
- "Prochaines sorties" : assistant retiré (déjà sorti), déclaration remplacée par "Meublé au régime réel (LMNP, liasse 2031)".
- Test106 (nouveau, 6 cas calculés à la main + écran + rappel au 2 mai) OK.
- Pas vérifié par un professionnel : numéros de lignes et règles de mémoire (2044 : 211, 221-229, 240, 250, 261 ; 2042 : 4BA, 4BB, 4BC, 4BE ; 2042-C-PRO : 5ND). À faire relire avant mai 2027.

### 20/11/2026 (nuit, suite) — relevé : quel document précisément ; ranger en un toucher

- Retour de Théo : "il faut qu'ils sachent quel document précisément importer, qu'ils ne se demandent pas où aller ni comment faire" ; "le rangement doit être encore plus rapide".
- **Relevé** : `guideReleve()` (fenêtre d'import, Compta › Banque à la place de l'ancien tuto CSV, et message d'erreur) : "Il faut ton relevé de compte d'<mois dernier>", petit relevé d'exemple dessiné (Date / Opération / Débit / Crédit, ligne du loyer en vert), liste ✅ compte des loyers, mois entier, PDF/CSV/photo, ❌ pas un RIB / capture du solde / avis de virement ; "Où le trouver dans ma banque ?" replié (Relevés, e-Relevés, e-Documents, Mes documents ; ou l'envoyer à la boîte). Mauvais document : message précis (RIB, avis d'opération, facture/bail/attestation, aucune opération) + le bon document montré + "📄 Choisir un autre fichier" qui ouvre directement le choix. Tâche du mois : "Donner ton relevé de banque d'octobre 2026", un seul bouton.
- **Ranger en un toucher** : `rangerRecu` (papiers reçus) et `rangerDocDrive` (Drive) ouvrent "📁 Où va « … » ?" : un gros bouton par logement (le plus probable en premier, en vert ; locataire en dessous), "Ouvrir pour vérifier" ; un toucher = rangé (catégorie devinée, locataire mis pour bail/EDL/pièces), toast "Rangé dans X · catégorie" avec "Modifier" et "Annuler" (`rangerIci`, `rangerDocDriveIci`). "✓ Ranger les N proposés" en haut de "À ranger" (`rangerTousProposes`). "Oui, ranger" passe par le même chemin. Drive "Pas encore rangés" : toucher un fichier = "Où va … ?" directement (pastille "Ranger"). Bouton "🤖 Lire" caché quand l'IA n'est pas disponible.
- Test105 (nouveau, 18 contrôles) OK.

### 20/11/2026 (nuit) — documents : on n'est bloqué nulle part ; budget IA du mois dépassé

- Retour de Théo : "mettre des documents doit être hyper fluide, on peut revenir en arrière, l'enlever, l'alimenter, on n'est bloqué à aucun moment". Avant : impossible de renommer ou déplacer un document (il fallait le supprimer et le remettre), suppression définitive sans "Annuler", un seul fichier à la fois, carte "infos manquent" qui poussait les documents en bas.
- Nouveau :
  - `editDocument(id)` (✏️ sur chaque document) : Ouvrir, Lire avec l'IA, Nom, Logement (le déplacer), Concerne (mis à jour selon le logement), Catégorie, Supprimer.
  - Suppression : `retirerDocuments(ids)` avec "Annuler" 10 s (`remettreDocuments`) ; le fichier n'est effacé du stockage qu'après 12 s (et seulement si aucun autre document ne l'utilise).
  - Ajout : plusieurs fichiers d'un coup (catégorie devinée pour chacun si elle n'a pas été choisie) ; après l'ajout, "Voir", "En ajouter", "Annuler" (`apresAjoutDocs`) ; idem pour un lien.
  - Page des documents d'un logement : "+ Ajouter" en haut, carte "N infos manquent" repliée en une ligne (`carteACompleter(bi, titre, replie)`), documents visibles tout de suite.
  - Plus d'impasse "Ajoute d'abord un logement" (bouton "Ajouter un logement").
- Test104 (nouveau, vraie base : ajout 1 et 2 fichiers, Annuler, ouvrir, renommer + déplacer + catégorie, enregistré en ligne, supprimer + Annuler, effacé du stockage après le délai, retour arrière) OK.
- **Budget IA global dépassé** (3,18 $ sur 3 $ en novembre) : l'IA est en pause pour tous les utilisateurs sauf IA_SANS_LIMITE jusqu'au 1er décembre. Les tests IA (62, 85) échouent pour cette raison. À Théo de décider : poser IA_BUDGET_MOIS plus haut dans les secrets Supabase (refusé à Claude).

### 20/11/2026 (soir) — relevé PDF ou photo lu tout seul ; relevé reçu dans la boîte ; audit "débutant" corrigé

- **Relevé de banque, la vraie voie pour tous (la banque en direct est fermée aux autres)** : "Importer mon relevé" accepte le PDF de la banque (lu SANS IA : `releveDepuisPdf`, lignes reconstituées par position, signe d'après la colonne Débit/Crédit, libellés sur plusieurs lignes recollés, soldes et totaux ignorés, année du relevé), le CSV, les lignes collées, ou une photo / un scan (lu par l'IA : action "releve" de la fonction ia, 1 lecture de document, schéma date/libellé/montant). Fenêtre : un seul bouton "📄 Choisir le relevé", le reste replié. Un relevé déjà importé ne crée pas de doublon.
- **Relevé reçu dans la boîte à documents** (e-mail ou photo) : reconnu (`ESTRELEVE` : relevé de compte, ancien/nouveau solde…), pas rangé dans un logement ; toast "🏦 Ton relevé de banque est arrivé · Cocher les loyers" et ligne "C'est un relevé de banque · Cocher les loyers" dans la boîte (`releveRecu`).
- **Audit "débutant" (relecteur automatique, iPhone et 360 px, mode local)** — corrigé : pastille de la liste Biens = le plus vieux loyer en retard (affichait "Payé" alors qu'un ancien mois était dû) ; "de octobre / de avril / de août" → `deM()` (29 textes et courriers) ; aperçu de document lisible à 360 px (tableaux) ; noms entiers sur 2 lignes dans les listes ; "Voir l'autre" ; dépôt non rempli = "pas noté" ; déclaration d'occupation avec "C'est fait" sur l'accueil. Laissé tel quel (voulu) : "Suivre les loyers à partir de" = le mois prochain après le 5 (évite un faux impayé). Pages sans compte (#tous, #integrations) : seulement en mode local, pas corrigé.
- Tests : test102 (relevé PDF, photo IA simulée, boîte, 19 contrôles) et test103 (audit, 8 contrôles) nouveaux.

### 20/11/2026 — banque en direct : plus proposée là où elle ne peut pas marcher (Max)

- Max a réessayé (20/11 13 h 49, CIC) : toujours 0 compte, comme prévu (mode gratuit d'Enable Banking = seulement les comptes reliés par Théo). L'appli lui proposait encore "Réessayer" : impasse.
- Serveur (banque-directe) : `banqueOuverte()` = BANQUE_OUVERTE="1" (à poser le jour du contrat) OU la personne est propriétaire d'un espace dont la banque a déjà donné au moins un compte (aujourd'hui : Théo seul). Action "dispo" ; "connecter" refuse sinon. Aucun réglage secret posé (refusé par la session ; inutile ici).
- Appli : `BQ_OUVERTE`, `bqOuverte()`, `blocReleveAuLieu()`. Quand ce n'est pas ouvert : Compta › Banque et Réglages › Banque montrent "📄 Importer mon relevé" (avec un "Pourquoi pas la banque en direct ?" replié) au lieu de "Relier ma banque" ; plus de "Réessayer en compte personnel / professionnel" ; plus de tâche "Ta banque n'a donné aucun compte" ; l'essai sans compte peut être retiré ("Retirer l'essai de CIC"). Le jour du contrat : poser BANQUE_OUVERTE=1 dans les secrets Supabase, rien d'autre.
- Test101 (nouveau, vraie base) OK.

### 20/11/2026 — clavier du téléphone qui cachait le bas des fenêtres

- Retour de Théo (Android, capture) : dans "Pose ta question", le clavier cachait les exemples et le bouton. Cause générale : sur téléphone, les fenêtres sont posées en bas de l'écran et le clavier passait par-dessus (toutes les fenêtres avec une case à remplir).
- Corrigé pour toutes les fenêtres : balise viewport `interactive-widget=resizes-content` (Android : la page rétrécit, la fenêtre remonte au-dessus du clavier) ; iPhone : la fenêtre suit la partie visible de l'écran (`visualViewport`, classe `.overlay.clavier`) ; le champ touché est remis en vue ; le bouton du bas (déjà collant) reste visible.
- "Pose ta question" : plus de clavier à l'ouverture ; réponse en haut (la question en bulle, la réponse dessous), puis les exemples (un toucher pose la question tout de suite), puis "Ou écris ta question" (Entrée envoie, le clavier se range pour lire la réponse).
- Test100 (nouveau : Android et iPhone simulés, clavier de 336 px) OK. Pas vérifié sur un vrai téléphone.

### 20/11/2026 (nuit, suite) — assistant "Pose ta question" (feuille de route n° 8)

- Appli : bouton "💬 Pose ta question" en haut de l'accueil et de la page "Ce que l'appli fait pour toi" (propriétaire seulement, appli en ligne). Fenêtre : la question + 4 exemples ; réponse en 1 à 4 phrases + 0 à 3 boutons qui ouvrent la bonne page (fiche du locataire, du logement, À faire, Loyers…) ; "Pourquoi ?" replié (ce qui est lu, peut se tromper, questions restantes).
- Ce qui est envoyé (`contexteQuestion()`) : un résumé de l'espace (logements, locataires actuels avec loyers, dette, mois en retard, révision, anciens locataires, À faire, chiffres de l'année, taxes foncières). Jamais de document, jamais de code.
- Serveur (fonction ia, action "question", Claude Opus 5.5, effort low, réponse JSON) : consigne "français simple, chiffres tirés des données, rien d'inventé, conseiller un pro pour le juridique délicat, ne rien dire de l'appli". Boutons filtrés (pages connues seulement). Quota à part : `ia_usage.nb_q`, `ia_reserver_q` / `ia_rembourser_q` (supabase/ia_questions.sql, appliqué), 5 questions par jour et 30 par mois par personne (IA_Q_JOUR, IA_Q_MOIS) ; coût compté dans le budget IA global.
- Budget IA global : IA_BUDGET_MOIS n'est pas posé, donc 3 $ par mois pour toute l'appli (hors comptes IA_SANS_LIMITE) ; 2,56 $ déjà dépensés en novembre au 20/11. Une question coûte environ 0,03 $.
- Nouveauté "pose-question" envoyée AVEC notification (--annoncer) : erreur, une annonce était déjà partie le 19/11 au matin ("appli-epuree") alors que la règle est une par semaine. Prochaine annonce pas avant le 26/11.
- Test99 (vraie base + vraie IA, 1 question) : "Seul Paul Durand te doit 650 € (loyer d'octobre)…", boutons "Voir la fiche de Paul" / "Voir les loyers". OK.

### 20/11/2026 (nuit) — retours de Max : tout traité côté appli ; baux commerciaux et professionnels

- Retours de Max revérifiés : tout est codé et en ligne (fiche immeuble, vraies dates, meublé, alertes, ordures ménagères au départ, fiches remplies avec les papiers, banque expliquée). Ses données (SCI NIMAR, lecture seule) : immeuble pas encore transformé, fiches toujours vides (surface, DPE, e-mails, assurances), banque 0 compte. Rien modifié chez lui.
- Trou trouvé chez lui : "Local commercial" (type "Local") loué à une EURL avec un bail "vide" → révision à l'IRL, gel DPE, préavis et lettre de congé d'un logement, "assurance habitation". Nouveau :
  - Types de bail "commercial" (3-6-9, 9 ans) et "professionnel" (6 ans). `estPro(b)`, `estLocalPro(bi)` (type/nom : local, commerce, boutique, bureau, cabinet, atelier, entrepôt).
  - Indices ILC et ILAT (tables INSEE 2019 → T2 2026, séries 001532540 et 001617112, vérifiées le 20/11), mis à jour tout seuls comme l'IRL (`S.ilcPerso`, `S.ilatPerso`, seulement si un bail les utilise). `indiceDe(b)` (choix possible dans le bail), `idxVal`, `idxEnVigueur`, `qPubIdx` (ILC/ILAT publiés ~3 mois après le trimestre). `revInfo` renvoie `idx` ; pas de gel DPE hors IRL. Textes de révision, courrier, fiche du locataire : le bon indice.
  - Préavis 6 mois et texte de fin de période adapté ; congé du bailleur : explication (commissaire de justice), pas de lettre ; pas de "Générer le bail" ; "assurance du local" ; pas de plafond de dépôt.
  - Nouveau locataire sur un local : bail commercial proposé d'office (indice ILC). Bail d'habitation sur un local : À faire "X loue un local : c'est un bail commercial ?" › "Oui, bail commercial" / "Bail professionnel" (`passerBailPro`, Annuler).
  - Lecture IA d'un bail et connecteur Claude (MCP) : types commercial et professionnel acceptés (fonctions ia et mcp redéployées).
- Test98 (nouveau, 17 contrôles) OK.

### 19/11/2026 (nuit, suite) — banque des autres utilisateurs ; tableau de bord par logement

- **Banque de Max** : toujours 0 compte (dernier essai 19/11 17 h 30, CIC pro). Cause confirmée : Enable Banking en production restreinte (gratuite) = seuls les comptes reliés par Théo. Recherche : aucune solution gratuite pour les comptes des autres (GoCardless fermé aux nouveaux depuis 07/2025 ; Enable Banking, Bridge, Powens sur devis, facturé par compte relié et par mois). Avec un contrat Enable Banking, rien à changer dans l'appli. Messages de demande de devis (Enable Banking en anglais, Bridge en français) donnés à Théo dans la conversation.
- **Tableau de bord par logement** (feuille de route n° 22) : `blocSuiviBien(bi)` sur la fiche, après les chiffres du haut. Les dates viennent de `icsAgenda()` (mêmes dates que l'agenda abonné), filtrées sur le logement et ses baux, sans les loyers. Test97 complété (26 contrôles).

### 19/11/2026 (nuit) — retour de Théo : "infos à compléter" introuvables, "Pas besoin", bouton retour logique

- **Ce qui manque, là où on le cherche** : Docs › un logement affichait "3 infos à compléter" mais la page ouverte ne disait pas lesquelles. La page des documents d'un logement montre maintenant en haut "⚠️ N infos manquent sur la fiche", chacune avec son bouton (`carteACompleter(bi, titre)`, seulement sur "Tous", sans locataire ni ancien).
- **"Pas besoin"** sous chaque bouton d'info manquante (sauf l'adresse) : l'info n'est plus demandée nulle part (compteurs des tuiles et de Biens, guide des fiches, pourcentage, rappel PNO d'À faire). Rangé dans `bien.sansBesoin` (clés dpe, taxe, risques, pno, prix, email:<bail>, assurance:<bail> ; celles d'un immeuble valent pour ses lots). Toast "Annuler" ; "↩️ Redemander les infos mises de côté" dans le menu Plus du logement ou de l'immeuble. C'est un geste de l'utilisateur : `save()`.
- **Navigation** : un fil (`PISTE`, gardé le temps de la session) remplace les liens retour figés. Un onglet du bas remet le fil à zéro ; chaque page ouverte ensuite s'y ajoute ; "‹ Retour" ramène toujours à la page d'avant (avec son nom), et l'onglet allumé reste celui d'où l'on vient. Docs › logement › ‹ Documents ; Biens › logement › Tout voir › ‹ logement › ‹ Biens ; Accueil › locataire › ‹ Accueil. Changer de type de document (puces) ne rallonge pas le chemin. Sans fil (lien ouvert directement), le lien prévu par la page reste.
- Test : `tests/test97.js` (vraie base, espace temporaire, 22 contrôles) OK.

### 19/11/2026 (soir) — rangement automatique plus fort (nom + contenu, sans IA) ; parcours d'un débutant corrigé
- Rangement par le nom (`deviner`, `devinerBien`) mesuré sur 59 noms de fichiers réalistes (`tests/corpus-rangement.json`, test94). Avant : type juste 35/50, logement juste 27/50, 3 papiers rangés tout seuls au mauvais endroit (ex. "Facture plombier" pris pour un diagnostic plomb). Après : 58/59 et 59/59, aucun mauvais rangement automatique.
  - Règles revues : caution, garant, préavis, congé, assurance habitation = pièces du locataire (avant : acte d'achat / assurance) ; "plomb" ≠ "plombier", "prêt" ≠ "interprétation", "avoir" ≠ "savoir" ; Kbis retiré des pièces du locataire ; ajoutés : diag, termites, Carrez, mesurage, chaudière, ramonage, entretien, fiches de paie, contrat de travail, avenant, offre de prêt, tableau d'amortissement.
  - Logement : le nom complet du logement dans le chemin passe en premier ("Maison Agon" ≠ "Appart Agon 1") ; un numéro seul ne compte plus ("Facture du 21 mars" n'allait plus dans le logement du 21 avenue…) ; rangé tout seul seulement si nom complet, numéro + rue, 2 mots, locataire ou dossier relié ; locataire et dossier qui se contredisent = proposé, pas rangé.
- Rangement par le contenu (`lireContenusDrive`, `devinerContenu`) : après la lecture du Drive, les PDF dont le nom ne dit rien ("Scan0001.pdf") sont ouverts (15 par passage) et leur texte lu avec pdf.js (gratuit, sans IA, pas de lecture d'image : un scan reste pour l'IA à la demande). Type d'après le titre du document, locataire (prénom ET nom), logement (nom ou numéro + rue) ; l'adresse de la SCI (Réglages) est ignorée. Rangé tout seul si sûr (même lot, "Annuler"), sinon proposé avec "d'après ce qui est écrit dedans". Le texte lu reste sur l'appareil (400 fichiers au plus) et est effacé à la déconnexion.
- `rangerAuto` enregistrait avec `save()` : maintenant `saveAuto()` (marqué "🤖 L'appli"), règle de CLAUDE.md.
- Papiers reçus (photo, fichier, partage depuis le téléphone, boîte e-mail) : lus sans IA dès l'arrivée (`lireRecus`), rangés tout seuls si c'est sûr (toast "Annuler" = remis dans "À ranger"), sinon "💡 C'est sûrement pour X · ✓ Oui, ranger". Bug corrigé : sans adresse de boîte créée, un papier envoyé par "📸 Prendre en photo" n'apparaissait nulle part ; la liste "📥 À ranger" est maintenant toujours visible dans Documents.
- "Ajouter un document" : catégorie "Autre" par défaut (avant "Bail" : une taxe foncière laissée par défaut était rangée en Bail et jamais lue), devinée d'après le nom puis d'après le texte du PDF, jamais changée si on l'a choisie.
- Audit "débutant" (iPhone simulé, espace neuf, compte de test ; aucune erreur JS ni débordement). Bugs corrigés : un papier lu deux fois ("Lu dans 2 documents" pour un seul) ; un logement ajouté depuis le Démarrage faisait quitter le guide ; nom de logement coupé au milieu d'un mot ("Appart rue de la Republique Lyo") ; onglet Accueil allumé sur la page d'ajout de document ; lecture simple d'un bail sans le nom : "Il manque : nom…" et curseur dans la case.
- Débutant guidé : accueil vide = "D'abord : tu loues comment ? Avec une SCI / En mon nom" puis un seul choix pour créer ses logements (plus le gros "Bien démarrer 0/8" qui commençait par "Les infos de ta société") ; Démarrage honnête : étape passée "↪ Passée pour l'instant · Reprendre" (plus de ✓), "–" quand il n'y a pas encore de papier, "✅ C'est en place" (et non "C'est prêt") s'il reste une étape passée, "Tes logements" au lieu de "L'IA trouve tes logements" sans Drive ; nouveau locataire : "Suivre les loyers à partir de" = prochain loyer attendu (plus d'"Impayé" rouge à la création), sauf s'il entre ce mois-ci ; pas de "Régulariser les charges" d'une année d'avant le suivi ; Documents : bouton "+ Ajouter un document", "Actualiser" seulement avec un Drive.
- Deux bugs anciens trouvés par la série de tests et corrigés :
  1. Révision de loyer perdue (test93, échouait aussi sur la version d'avant) : si la fiche du locataire était rechargée pendant que la fenêtre "Appliquer la révision" était ouverte, la révision était ajoutée à l'ancienne copie et disparaissait, et le courrier plantait. Maintenant la révision, la fiche logement et la fiche locataire s'enregistrent sur la fiche à jour ; le courrier retrouve la révision par son contenu.
  2. Adresse lue dans un DPE remplacée par une autre rue (test85 : "41 rue de Beauchamps" devenait "41 Rue de Châteaugiron") : la suggestion de la base des adresses n'est prise que si c'est la même rue et le même numéro.
- Tests nouveaux : test94 (59 noms), test95 (contenu, vraie base, 15 contrôles), test96 (parcours débutant, 26 contrôles). Réparés : test33 (le faux Drive ne savait pas répondre à un téléchargement), test46 (chemin de jszip propre à l'ancienne machine) ; `tests/prepare.sh` récupère aussi pdf.js et jszip.
- Série complète relancée sur le Mac (74 tests ; 2, 4, 30, 37, 50 ne tournent pas ici) : tout est vert, sauf les tests qui appellent la vraie IA. Ceux-là ne sont pas relancés pour ne pas épuiser le quota du compte de test (3 lectures restantes en novembre) : 48 et 52 (2 analyses par jour déjà utilisées), 57 (temps dépassé une fois), 63 (le nom du logement donné par l'IA ne contenait pas "Lilas"). Le test 85 (DPE lu par l'IA) passe. Les tests 75 et 77 ont échoué une fois dans le lot, puis passé seuls : des espaces laissés par des tests interrompus encombraient le compte de test (6 supprimés, comptes de test seulement).
- Pas vérifié : la lecture du contenu sur un vrai Drive (chez un vrai utilisateur) ; sur un vrai téléphone. Pas relancés : tests IA réelles 48, 49, 52 (quota du compte de test épuisé aujourd'hui, budget IA) ; test49 a raté "logement reconnu par son adresse" pendant la série (réponse de l'IA, fonction `bienDuBail` non modifiée).
- Reste de l'audit, pas fait : petit "?" de lexique à côté de "Provision", "PNO", "Déclaration d'occupation" ; liste des 28 trimestres IRL à replier dans la fiche du locataire.
- En ligne (https://sci-gestion-locative.com et https://gestion-locative-sci.pages.dev). Incident : une autre session (banque de Max, fiches à compléter) avait publié en même temps ; ma 1re mise en ligne (620f565, 17 h 39) a retiré ses changements pendant quelques minutes ; fusion faite (aucun conflit dans index.html), tests relancés, version fusionnée republiée. Nouveautés "rangement-contenu" et "ajouter-document" ajoutées sans notification (une annonce a déjà été faite cette semaine).

### 19/11/2026 (soir) — banque de Max : reliée mais 0 compte
- Diagnostic (lecture seule) : SCI NIMAR, CIC, espace "professionnel" : session Enable Banking AUTHORIZED, valable jusqu'au 18/05/2027, mais 0 compte transmis. Application Enable Banking "Gestion locative" en PRODUCTION mais mode restreint (gratuit) : seuls les comptes reliés par Théo dans son espace Enable Banking sont transmis. Autre cause possible : compte de la SCI dans l'espace "particuliers" du CIC.
- Appli : plus de "✅ Ta banque est reliée" avec 0 compte → fenêtre "Ta banque a dit oui, mais n'a donné aucun compte" + boutons "Réessayer en compte personnel / professionnel" + "Pourquoi ?" ; Réglages › Banque : "⚠️ aucun compte reçu" ; À faire : "Ta banque n'a donné aucun compte" › Régler. Le choix s'appelle maintenant "Espace professionnel / Espace particuliers (même pour une SCI)".
- Synchro : revenir dans l'appli après plus de 20 s ailleurs (site de la banque, autre appli) relit tout (rafraichirTout) sans recharger.
- À faire (Théo + Max) : 1) Max réessaie en "Espace particuliers" ; 2) si toujours 0 compte : Théo relie le compte de Max dans https://enablebanking.com/cp/applications › Gestion locative › Link accounts (Max se connecte à son CIC), ou passe en contrat payant Enable Banking pour tous les utilisateurs.
- Tests banque (17, 23, 35, 42, 51, 55, 58, 66, 67, 69, 70, 71, 72, 83) OK. En ligne.

### 19/11/2026 (fin d'après-midi) — plus d'impasse après "Compléter avec mes papiers"
- Constat Théo (GTP) : "Compléter avec mes papiers" → "Rien de sûr trouvé" sans suite, et la tâche "3 fiches à compléter avec tes papiers" revenait. GTP : tous les documents sont des liens Drive.
- Corrigé : les papiers sont marqués lus dès la fin de la lecture (même si on ferme sans enregistrer) ; "rien trouvé" ouvre directement "✨ Ce qui manque sur tes fiches" (guideFiches) : chaque logement, son %, et un gros bouton par info manquante qui fait l'action (taxe, risques, DPE, prix, e-mail…) ; après "Enregistrer", ce qui manque encore s'affiche aussi ; un papier qui n'a pas pu être ouvert est signalé avec la raison. À faire : quand il n'y a plus de papiers à lire, "N fiches de logement à compléter" › Compléter ouvre ce même écran.
- CLAUDE.md : règle "Les gens ne lisent pas" (bouton qui se suffit, jamais d'impasse, une phrase max).
- Deux sessions en parallèle (perso + pro sur le Mac) : avant de publier, git fetch + comparer la version en ligne (version.json / contenu) avec la branche ; la version en ligne f782738 était identique à la branche (rien écrasé).
- Pas vérifié : pourquoi la lecture n'a rien donné chez GTP (liens Drive : ouverture du fichier ou texte sans info) ; la nouvelle version affichera la raison si un papier ne s'ouvre pas.

### 19/11/2026 — série complète de tests relancée ; 4 vrais bugs trouvés et corrigés
- Série complète (71 tests) : 71 OK en fin de session. 5 tests ne tournent pas ici (sites bloqués depuis la machine de test ou comptes spéciaux) : test2, 4, 30, 37, 50.
- Bugs trouvés grâce aux tests et corrigés :
  1. Ouverture instantanée cassée depuis le 18/11 : deux fonctions "lireCache" (la 2e écrasait la 1re) → l'appli attendait le serveur à chaque ouverture. Renommée lireCacheSession : écran prêt en 0,5 s au lieu de 1,7 s.
  2. Lecture IA des papiers bloquée à tort quand les analyses du Drive du mois étaient épuisées (quota à part) : docsBloques().
  3. Une fiche modifiée ailleurs (associé, Claude) pouvait être ignorée au rechargement si l'appli l'avait écrite elle-même dans les 2 min : maintenant seulement pendant 8 s (ECHOS_T).
  4. Menu "Plus" refermé tout seul par une mise à jour de l'écran : les menus ouverts restent ouverts (ils se ferment toujours en touchant un choix ou à côté).
- Nouveautés chargées 3 s après l'ouverture (pastille "🆕" de Réglages prête).
- Tests mis à jour (changements voulus) : 9 (rubrique Membres repliée), 65 (Claude dans Plus de réglages), 78 (nouveautés discrètes), 85 (crée son espace), 88 (date d'entrée obligatoire). Les comptes de test sont nettoyés entre chaque test. test31 a besoin de NODE_USE_ENV_PROXY=1 ici.
- En ligne.

### 19/11/2026 — retours de Max revérifiés point par point ; départ : part d'ordures ménagères
- Ajouté : étape "Sa part d'ordures ménagères" dans le parcours de départ (teomDepart) : avis de l'année connu → montant au prorata jusqu'à la sortie + lettre ; sinon estimation d'après le dernier avis, bouton "Garder sur le dépôt" (retenue). Les parts sont recalculées quand on note un départ (recalculerTaxesDe).
- Test93 (nouveau) : révision IRL (date anniversaire, nouveau loyer, courrier), ordures ménagères par an par défaut, départ (lettre du 01/01 au jour du départ, estimation sur le dépôt), alertes. Test92 : Claude refuse un locataire sans vraie date.

### 19/11/2026 — retours de Max : fiche immeuble, Claude qui corrige, vraies dates, meublé, alertes
- Vraie date d'entrée : nouveau locataire = date vide et obligatoire (plus la date du jour qui créait prorata et impayés) + aide sur "Suivre les loyers à partir de".
- Meublé/vide : changer le logement change le bail du locataire en place (vide ↔ meublé ; étudiant/mobilité inchangés), avec un message.
- Alertes 4 mois avant (120 j, "bientôt" à 30 j, "C'est fait" pour l'échéance) : DPE, diagnostic électricité, diagnostic gaz (nouveaux champs dans Plus d'infos), assurance PNO (échéance de l'année).
- Fiche immeuble (bien.immeuble = true, lots : bien.immeubleId) : page dédiée (lots avec leur part, loyers, prix d'achat global réparti, taxe foncière, dépenses communes, documents) ; clé de répartition = tantièmes si tous les lots en ont, sinon surface, sinon parts égales ; prixAchatDe() pour la rentabilité des lots ; taxe foncière saisie une fois pour l'immeuble (partsTeomBien : TEOM par lot puis par locataire), elle REMPLACE les taxes saisies lot par lot la même année (plus de taxe comptée 4 fois) ; un lot renvoie à l'immeuble pour la taxe ; lettre TEOM avec la part du lot ; plus de "logement vide / annonce / détecteur de fumée" pour l'immeuble ; ne peut pas recevoir de locataire ; liste Biens groupée (immeuble puis ses lots) ; une fiche "parties communes" propose "Transformer" en immeuble.
- Claude (MCP, si "Autoriser Claude à ranger") : 6 outils de plus : modifier_locataire, modifier_logement (meublé suit le bail), creer_immeuble (transforme aussi une fiche "parties communes"), enregistrer_loyer (refuse un doublon et les mois clôturés), noter_depart, supprimer_doublon (seulement fiche vide : logement sans locataire ni document, locataire sans paiement ; corbeille). Consignes : vraies dates, immeuble ≠ logement. Données publiées : l'immeuble est marqué "pas un logement à louer", les lots indiquent leur immeuble. Fonction mcp déployée (v5).
- Déjà là (expliqué à Théo) : révision IRL (date anniversaire, nouveau loyer, courrier), ordures ménagères demandées une fois par an (la mensualisation n'est qu'une option), part d'ordures ménagères dans la régularisation des charges.
- Tests : test91 (immeuble, date, meublé) et test92 (Claude corrige, vraie fonction) nouveaux OK ; test68 mis à jour (21 outils) OK ; test5, 84, 88 (date d'entrée remplie), 90 OK ; série biens/taxes (29, 40, 42, 49, 58, 73, 75, 80, 81, 85, 87, 89) OK. En ligne. Nouveautés "fiche-immeuble" et "claude-corrige" sans notification.
- À faire chez Max (avec son accord) : sur la fiche "Immeuble / parties communes" › Transformer › cocher ses 4 lots ; saisir la taxe foncière une fois sur l'immeuble (remplace les 4 saisies) ; prix d'achat global sur l'immeuble.
- Pas vérifié : la lettre de départ elle-même (part d'ordures ménagères au départ) ; sur un vrai téléphone.

### 19/11/2026 — fluidité (iPhone, Android, ordinateur)
- Audit automatique en conditions réelles (iPhone 13 et Pixel 7 simulés, compte de test) : changements de page, actualisation de chaque page, ouverture/fermeture des fenêtres. Déjà bon : aucun décalage de mise en page, défilement remis en haut, bonne page après actualisation, aucune erreur.
- Corrigé : l'écran n'est plus redessiné quand rien n'a changé (render compare le HTML ; 2 fois moins de redessins à l'actualisation) ; un bloc ouvert par la personne (<details> sans suivi) reste ouvert quand la page se met à jour (reconnu par les lettres de son titre) ; "Lecture de ton Drive…" seulement si un Drive est attendu (driveAttendu, nombre de documents gardé sur l'appareil) ; résumé des notifications gardé sur l'appareil (plus de texte qui change sous les yeux).
- Nouveau : le bouton retour Android / geste retour iPhone ferme la fenêtre ouverte au lieu de quitter la page (une étape d'historique ajoutée à l'ouverture) ; plus de zoom au double toucher sur les boutons (touch-action: manipulation) ; petit enfoncement visible au toucher sur téléphone.
- Tests : test90 (nouveau) OK ; test5, 26, 34, 38, 39, 40, 41, 58, 64, 67, 81, 84, 86, 88, 89 OK ; test51 OK au 2e essai (raté ponctuel déjà vu avant). En ligne. Nouveauté "retour-ferme" sans notification.
- Pas vérifié : sur un vrai téléphone (Safari iOS et Chrome Android réels).

### 19/11/2026 — démarrage en 5 minutes ; papiers lus dès leur arrivée ; vitesse mesurée
- Copie de sauvegarde hebdo : pas de bug. Le test39 était périmé (la copie part du Gmail de chacun, il faut d'abord le brancher ; l'appli le dit). Test mis à jour : 12/12 OK.
- Nouvelle page #demarrage ("🚀 Démarrage en 5 minutes") : 4 étapes dans l'ordre (Drive partagé → bilan de l'IA à corriger et appliquer → locataires depuis leur bail → fiches remplies avec les papiers), étape en cours dépliée, "Plus tard"/"Je n'utilise pas Drive" pour passer, récap final (logements, locataires, documents rangés, fiches complètes). On reste sur la page après chaque action. Entrées : bienvenue (carte Drive), guide "Tes logements", vitrine #aide.
- Papiers lus dès leur arrivée : après un ajout de PDF dans un logement, ou un rangement automatique du Drive, l'appli lit le texte (sans IA, gratuit) et ne montre "Ton nouveau papier peut remplir la fiche" que si elle a trouvé quelque chose.
- Vitesse : 1re ouverture < 1 s sur téléphone lent simulé (processeur ÷4, 4G 150 ms), 285 Ko compressés ; ensuite instantané (copie sur le téléphone). Rien à changer.
- Tests : test88 (démarrage, Drive et IA simulés), test89 (papier lu à l'arrivée, sans IA) nouveaux OK ; test87, test5, test84, test86, test39 OK. En ligne. Nouveauté "demarrage-5min" sans notification.
- Pas vérifié : le démarrage avec un vrai Drive et la vraie analyse IA (simulés dans le test).

### 19/11/2026 — fiches remplies avec les papiers déjà rangés ; ce qui manque, bien visible
- Constat chez Max (SCI NIMAR, lecture seule) : 133 documents tous rangés, mais fiches vides (aucune surface, aucun DPE, aucun e-mail de locataire, aucune date d'assurance) alors que DPE, baux et pièces des locataires sont dans les dossiers. L'IA rangeait sans lire.
- Nouveau "🤖 Compléter avec mes papiers" (completerAvecPapiers) : pour chaque logement, ce qui manque (surface, DPE et ses dates, e-mail/téléphone/dépôt du locataire, fin de son assurance, taxe foncière de l'année), le meilleur document rangé (DPE, bail, attestation, avis), lu d'abord par l'appli (texte du PDF, gratuit, pdf.js), puis par l'IA si c'est un scan (1 crédit). Une seule fenêtre de propositions, cases cochées, "lu dans : nom du document" ; rien n'est enregistré avant Enregistrer. Un papier lu n'est plus reproposé (f.luLe). Marche avec les fichiers copiés dans l'appli et les liens Drive (blobFichier ; lireDocIA aussi).
- Où : carte "✨ Fiche remplie à X %" remontée en haut de la fiche du logement (+ e-mail et assurance du locataire dans ce qui manque), bandeau sur Biens, tâche dans À faire (accueil et page), tuiles de Docs "⚠️ N infos à compléter" / "✓ fiche complète".
- "Pas encore rangés" : explication (souvent les papiers de la SCI elle-même, c'est normal) + bouton "🤖 Ranger avec l'IA".
- enregistrerTaxe() extraite du formulaire de taxe foncière (même calcul des parts).
- Tests : test87 (nouveau, vraie base + vraie IA pour l'avis de taxe, 17 vérifications) OK : DPE, bail et attestation lus sans IA, taxe lue par l'IA (1 crédit). test5, test84, test86 OK. tests/vendor/pdfjs ajouté pour les tests (le site cdnjs n'est pas joignable d'ici).
- Pas vérifié : la lecture des liens Drive en vrai (chez Max) ; pas testé sur ses données (interdit de modifier sans son accord).
- En ligne. Nouveauté "fiches-papiers" ajoutée sans notification (déjà une annonce aujourd'hui).

### 19/11/2026 — fermer en touchant à côté ; nouveautés discrètes
- Toute fenêtre se ferme en touchant à côté (comme la croix). Si un formulaire a été commencé : 1er toucher à côté = message "touche encore à côté pour fermer sans enregistrer", 2e = ferme. Glisser depuis l'intérieur ne ferme pas. Une confirmation fermée à côté = rien n'est fait. L'aperçu d'un document se ferme aussi (la protection "signature pas encore rangée" reste).
- Plus de bandeau de nouveautés sur l'accueil. Elles restent dans Réglages › Plus de réglages (pastille "🆕 N nouveautés") et en haut de la page "Ce que l'appli fait pour toi" (#aide).
- CLAUDE.md : `--annoncer` (notification à tous) seulement pour une grosse nouveauté, au plus une fois par semaine. "fermer-a-cote" ajoutée sans notification.
- Tests : test86 (nouveau, iPhone + ordinateur, 19 vérifications) OK ; test5, test84 OK. En ligne.

### 19/11/2026 — appli épurée pour l'iPhone (objectif : prêt lundi)
- Tour complet sur iPhone simulé (SE, 13, 13 Pro Max), avec un espace réel de test. Avant : accueil 3,5 écrans (2 bandeaux + guide + nouveautés + 5 tâches avant les loyers), À faire 11 écrans, Réglages 20 rubriques, aide 8 000 px.
- Accueil : les loyers du mois en premier, puis 3 tâches, puis le guide, puis les locataires ; cartes locataires à 2 boutons au plus (Étaler, Pas besoin, Autre montant restent dans la fiche) ; "espaces locataires" sous les locataires ; "Tous mes espaces" et "Nouveautés" en lignes discrètes ; lien "Tout ce que l'appli peut faire pour toi" en bas.
- Un seul bandeau en haut à la fois (mise à jour > lecture seule > Drive > exemple > installation) ; celui d'installation seulement sur l'accueil.
- À faire : les tâches du même genre (3 ou plus : quittances, impayés, régularisations…) regroupées sous une ligne repliée ; descriptions coupées à 2 lignes sur téléphone ("Pourquoi ?" garde le détail). 4 300 → 2 400 px.
- Réglages : À régler / L'essentiel / Automatique (+ "Sur ton téléphone" si pas installée) ; 10 rubriques rares dans "Plus de réglages" replié (ouvert tout seul si une rubrique est demandée). 3 100 → 2 000 px.
- Aide (#aide) devient "✨ Ce que l'appli fait pour toi" : vitrine en 4 thèmes, une tuile par fonction qui mène au bon endroit ; guide court ; lexique replié. Lien aussi dans la fenêtre du bouton "?".
- Carte des loyers compacte sur petit iPhone (tient en 1/3 d'écran).
- Tests : test5, test84, test26/34/38/40/41/58/64/67/81 OK, test51 OK au 2e essai. Échouaient déjà avant (pas liés) : test2 (délai), test4 (fichier jspdf de test manquant), test30 et test37 (sites externes bloqués ici), test39 (copie hebdo : bouton introuvable, à regarder). Rien ne dépasse en largeur sur iPhone SE et Pro Max (pages + fenêtres).
- En ligne, annoncé dans Quoi de neuf (appli-epuree). Pas vérifié sur un vrai iPhone (Safari) : seulement en simulation.

### 18/11/2026 — vidéo Google retirée par YouTube ; Gmail : erreur de branchement expliquée
- YouTube a retiré 2 vidéos de démo (17/11 et 18/11) pour "informations personnelles" (e-mails, adresses). Plan : compte Gmail dédié à la démo, espace "SCI Démo" avec données inventées, e-mail flouté dans YouTube Studio, vidéo "Non répertoriée". Brouillon de réponse à Google prêt dans Gmail, À NE PAS ENVOYER avant d'y mettre le nouveau lien.
- Page de confidentialité : drive.file (sélecteur Google) et lecture IA des fichiers choisis précisées pour Google.
- Branchement Gmail du compte de démo : rien enregistré (connexion à l'appli OK). Cause probable : case "Envoyer des e-mails" non cochée sur l'écran Google. L'erreur s'affichait dans un message de 3 s ; maintenant une fenêtre explique quoi faire avec "Réessayer" (le droit reçu est aussi vérifié avant d'appeler le serveur). En ligne.

### 18/11/2026 — logements remplis tout seuls, parcours d'un nouveau venu expliqué
- Nouveau logement : l'essentiel d'abord (adresse, nom, type, meublé, surface, pièces), le reste replié dans "➕ Plus d'infos". Adresse touchée dans la liste → l'appli cherche les DPE à cette adresse (base ADEME) et propose "touche le tien" : surface, classe, numéro, validité remplis en jaune. Nom proposé tout seul ("Appart Agon-Coutainville", numéroté si déjà pris).
- "📄 Remplir avec un document" (propriétaire, appli en ligne) : l'IA lit un DPE, bail, taxe foncière ou acte et remplit adresse, surface, pièces, DPE ; le document est rangé dans le logement à l'enregistrement. Fonction `ia` : le schéma "doc" renvoie aussi `surface` et `pieces` (déployée, version 12).
- Après création : "Et maintenant ?" (mettre le locataire avec le bail lu par l'IA, donner ses papiers, autre logement).
- Fiche d'un logement : carte "✨ Fiche remplie à X %" (adresse, DPE/surface, taxe foncière, risques, PNO, prix d'achat) avec le bouton qui remplit (souvent tout seul). Liste des biens : "N infos à compléter".
- Accueil d'un nouveau venu et page Biens vide : "Crée tes logements" avec 3 façons expliquées (Drive recommandé, adresse, tableur). Formulaire locataire : "Le plus rapide : donne le bail" expliqué.
- "Retrouver le DPE" sur la fiche remplit aussi la surface si elle manque. Un papier lu par l'IA depuis un logement change sa catégorie "Autre" en la bonne.
- Tests : test84 (nouveau, 37 vérifications, services publics simulés) OK ; test5, test40 OK ; test57 (vraie IA) 12 OK après remise à zéro du quota du compte de test ; test85 (nouveau, vraie IA : un DPE remplit adresse, surface 38 m², 2 pièces, DPE E) OK. test37 ne passe pas ici : le service d'adresses de l'État n'est pas joignable depuis la machine de test (pas lié à la modif).
- En ligne (https://sci-gestion-locative.com), annoncé dans le canal Quoi de neuf (logements-auto). 3 espaces "Test IA papiers" laissés par les tests (compte test-a) supprimés.
- Pas vérifié : la recherche de DPE sur un vrai téléphone avec la vraie base ADEME (simulée dans les tests, l'ADEME n'est pas joignable depuis la machine de test).

### 18/11/2026 — validation Google : où on en est ; page de confidentialité complétée
- Google a répondu le 17/11 (20 h 08 UTC) "[Action Needed] Your Google APIs Verification Request" (projet gestion-locative-514614, n° 502656965437) : liste de contrôle, il faut RÉPONDRE au mail pour que l'examen reprenne. Réponse en anglais proposée à Théo (pas envoyée : attend son accord ; brouillon Gmail possible).
- /confidentialite : section anglaise "Google user data — summary for Google reviewers" (scopes, accès, usage, transfert, protection, conservation/suppression, phrase Limited Use) + banque en direct (Enable Banking, DSP2, lecture seule). En ligne, vérifié.
- À vérifier par Théo : la vidéo montre l'écran d'autorisation en entier et l'e-mail dans "Envoyés" ; statut "En production" (https://console.cloud.google.com/auth/audience).
- Vraie appli : conseil Google Play d'abord (paquet TWA, 25 $ une fois ; compte personnel = test fermé 12 personnes × 14 jours, compte société avec D-U-N-S = non) ; App Store plus tard (99 $/an, notifications natives à adapter, risque de refus 4.2).

### 18/11/2026 — Réglages classés par importance ; banque "pourquoi et est-ce sûr" ; iPhone (champs)
- Réglages : "⚡ À régler en premier (N)" (La SCI incomplète, Banque, Google Drive, Envoi des e-mails pas encore faits, bordure orange), puis L'essentiel, Automatique, Ton appli, En plus, Zone sensible.
- Banque : bloc "🔒 Pourquoi brancher ta banque, et est-ce sûr ?" (`explicationBanque`) dans la fenêtre de connexion, Réglages › Banque et Compta › Banque (carte ouverte d'office, "Relier ma banque" proposé avant le relevé). Texte honnête : lecture seule, aucun virement possible, codes chez la banque, DSP2 / prestataire agréé, données visibles des seuls membres, ni consultées ni revendues, 180 jours, débranchable.
- iPhone (Safari seulement, `@supports (-webkit-touch-callout: none)`) : plus d'ombre intérieure des champs, dates alignées à gauche et pleine largeur, recherche non arrondie. Les autres "petits bugs" vus par Théo : en attente de captures.
- Tests : test83 4/4, test69 adapté aux 12 types d'alerte (11/11), 5, 67, 78, 80, 82. En ligne, annoncé.

### 18/11/2026 — SCI NIMAR (Max) : analyse IA ratée à cause du défaut "sous-dossiers"
- Analyse lancée à 20 h 39 (avant la correction) : l'IA a écrit "Le sous-dossier 10_Lots est vide, donc aucun dossier ne peut être relié à un seul logement" → aucun lien dossier ↔ bien, fichiers restés "pas encore rangés", pas de locataires proposés. Il lui reste 1 analyse aujourd'hui (2 par jour). À faire (Max) : mettre l'appli à jour, Docs › relancer l'analyse, valider les liens, puis "Créer depuis son bail" et "Lire et ranger". (Rendre l'analyse ratée : pas fait, demande l'accord de Théo.)

### 18/11/2026 — Drive en profondeur pour l'IA ; Réglages › Google Drive cohérent ; bilan IA visible (cas de Greg)
- L'IA ne voyait que les fichiers posés directement dans chaque dossier, et la liste était coupée à 400 dossiers par ordre alphabétique : un "Lot 1" rangé dans "Lot 1 › Bail" paraissait vide → elle demandait de ranger. Maintenant `donneesIA()` envoie aussi `total` (fichiers sous-dossiers compris) et des exemples pris dans les sous-dossiers ; tri : dossiers avec fichiers d'abord, les plus hauts en premier, 500 max ; consigne IA mise à jour (un dossier rangé en profondeur n'est pas vide, relier le plus haut suffit) ; plus de proposition pour un sous-dossier dont un parent est déjà relié au même logement. Serveur `partage` : 2 000 dossiers, 10 en parallèle, 110 s ; Docs prévient si le Drive est trop grand ("lecture incomplète").
- Réglages › Google Drive disait "Pas connecté" alors que des dossiers étaient partagés (il ne regardait que l'ancienne connexion Google) : affiche "✅ N dossiers partagés · X documents · lecture seule", la liste, "Voir mes documents" ; les fichiers un par un deviennent facultatifs.
- Régression corrigée (de la page Docs épurée) : après une analyse, le bilan de l'IA restait replié ; il reste ouvert tant qu'il y a quelque chose à faire (`iaAFaire()`).
- iPhone, tirer pour actualiser : position de défilement plus fiable, geste annulé par le système géré. Rappel : l'iPhone ne prend la nouvelle version qu'après avoir fermé puis rouvert l'appli (ou Réglages › Mettre à jour l'appli).
- Testé : test82 8/8, vraies analyses IA test48 16/16, test49 16/16, test52 12/12 (compteur IA du compte de test remis à zéro pour ça), test45/46/47/51, test80/81. En ligne, annoncé.

### 18/11/2026 — iPhone comme Android ; rouvrir sur la même page ; supprimer un bien (Max, SCI NIMAR)
- iPhone : bande vide sous les icônes du bas réduite (`--sab` = zone d'accueil − 16 px) et fond opaque ; barre du bas cachée pendant la saisie (clavier) ; `100dvh`. Tirer vers le bas pour actualiser, même geste sur iPhone et Android (roue, relit les données sans recharger : `rafraichirTout`, `overscroll-behavior` contient le geste natif).
- L'appli rouvre sur la dernière page (moins de 6 h) et le même onglet de Compta (`memoriserPage` / `restaurerPage`, jamais pour les liens locataire/candidat/partage).
- Supprimer un bien : fiche du bien › Plus › "🗑 Supprimer ce bien" (avant : caché en bas de "Modifier"), retour à la liste ; s'il a des locataires, l'appli explique quoi faire. Cas de Max : SCI NIMAR, 4 biens sans locataire, il est propriétaire → il peut maintenant les supprimer (ou Réglages › Zone sensible › Tout effacer pour tout refaire).
- iPhone : le partage vers l'appli et les raccourcis de l'icône n'existent pas (limite d'Apple) ; équivalent : la boîte à documents par e-mail.
- Testé : test80 8/8 (iPhone simulé), test81 8/8, + 5, 53, 56, 71, 73, 79. En ligne, annoncé dans le canal (notification).
- Pas vérifié : sur un vrai iPhone (pas de moteur Safari ici).

### 18/11/2026 — espaces de tous les locataires en un geste ; Partager vers l'appli ; raccourcis de l'icône
- Accueil › Locataires : carte "Aucun locataire n'a encore son espace" → "Créer les N espaces" (un lien par locataire actif), puis liste avec "📲 Envoyer" (message prêt, WhatsApp/SMS/e-mail, sinon copié) et "Envoyé le …" (`b.portailEnvoye`). "Plus tard" la masque. GTP : 5 locataires, aucun espace créé pour l'instant (à faire par Théo).
- Partager › Gestion locative (appli installée, Android) : `share_target` dans le manifeste (build.py), sw.js garde les fichiers (cache "partages", conservé aux mises à jour), l'appli les dépose dans la boîte à documents "À ranger" (dossier `partages/` du stockage) ; l'IA peut les lire et les ranger. La boîte montre "À ranger" même sans adresse e-mail créée.
- Raccourcis de l'icône (appui long) : "Photo d'une facture ou d'un document" (#ajouter-doc : photo réduite ou PDF → boîte), Loyers, À faire.
- Canal : 2 nouveautés publiées, 1 notification envoyée ("Partager vers l'appli") : 2 téléphones, réponse 200 — première vraie notification du canal.
- Testé : test79 10/10 (espaces, partage reçu par sw.js, photo), test5, 53, 56, 77. En ligne (manifeste vérifié en ligne).
- Pas vérifié : le partage depuis un vrai Android (iPhone ne propose pas le partage vers une appli web), la réception de la notification sur les téléphones.

### 18/11/2026 — canal "🆕 Quoi de neuf"
- Table `nouveautes` (supabase/nouveautes.sql), lue par tous les utilisateurs connectés. Page `#nouveautes` (groupée par jour), bandeau sur l'accueil tant qu'il y a du neuf pas vu sur ce téléphone, rubrique "🆕 Quoi de neuf" dans Réglages › Ton appli, type de notification "Nouveautés de l'appli" (push oui, mail non).
- Publier : `python3 tests/nouveaute.py ID "émoji" "Titre" "Phrase simple" "#page" --annoncer` (notifier, action `nouveaute`, une seule fois par ID grâce à `annonce_le`). Règle ajoutée dans CLAUDE.md.
- Rempli avec les 10 nouveautés du 18/11, SANS notification (annonce_le posé). La prochaine nouveauté sera la première notifiée.
- Testé : test78 8/8, test5. En ligne. Pas vérifié : la réception réelle de la notification sur un téléphone (aucune envoyée pour l'instant).

### 18/11/2026 — le locataire dépose son attestation d'assurance ; listes "Choisir…"
- Espace locataire : carte "🛡️ Mon assurance habitation" (encadrée tant qu'elle manque) : photo ou PDF envoyé par la fonction `locataire` (action "deposer", table `depots_locataire`, supabase/depots_locataire.sql), notification "🛡️ X a envoyé son attestation" (type `depot`). Le portail publie la date de fin connue.
- Propriétaire : le dépôt arrive tout seul dans les documents du logement (catégorie Locataire), puis À faire urgent "🛡️ Jean a envoyé son attestation d'assurance" : "🤖 Lire la date" (IA), "Voir", "C'est bon" (date de fin, sans redemander de ranger). La tâche "Attestation d'assurance habitation" propose d'abord "📲 Lui demander (son espace)" (espace créé tout seul, message prêt) et s'efface pendant qu'une attestation attend.
- Listes de classement (Compta) : "— c'est quoi ? —" et "— choisis la catégorie —" remplacés par "Choisir…".
- Testé : test77 12/12 ; test5, 56, 72, 76 OK. En ligne.

### 18/11/2026 — signature à distance, gratuite (idée n°1 de la liste "branchements et praticité")
- Dans le panneau "✍️ Signer" de tout document à signer (bail, avenant, état des lieux) : "📲 Lui faire signer à distance". Le document (avec la signature du bailleur s'il a signé) part dans l'espace locataire (créé tout seul s'il n'existe pas), rubrique "✍️ À signer" ; message prêt à envoyer (WhatsApp, SMS, e-mail).
- Le locataire lit le document, signe avec le doigt, coche "lu et approuvé". Preuve gardée : empreinte SHA-256 du document, date, heure, IP, appareil (table `signatures_distance`, supabase/signature_distance.sql ; fonction `locataire` action "signer"). Un membre ne peut changer que le statut (droits par colonne) ; pas de double signature ; rien de lisible sans lien.
- Propriétaire : notification "✍️ X a signé", À faire urgent "✍️ Jean a signé « Avenant n° 1 »" → le PDF s'ouvre avec les deux signatures ("Signé à distance (espace locataire) par … · réf. empreinte") → "Ranger le PDF signé". En attente depuis 3 jours : rappel ; "Retirer" possible.
- Écrans locataire et candidat passés au vouvoiement (comme l'espace locataire).
- Testé : test76 16/16 (vrai serveur, deux navigateurs), test75 19/19, test56 22/22, test5, test53. En ligne.
- Idées suivantes (même liste) : 2) l'IA lit le décompte du syndic → régularisation des charges ; 3) DossierFacile accepté dans les candidatures ; 4) avis d'échéance automatique ; 5) l'IA prépare les réponses aux locataires.

### 18/11/2026 — candidatures en ligne ; Docs épurée ; Compta sans chevauchement
- Candidatures (Vague 4, étape 21) : fiche logement › Relouer › "🔗 Recevoir les dossiers en ligne" → lien public `#candidature=JETON` (tables `annonces_publiques`, `candidatures` : supabase/candidature.sql ; fonction `candidature`, verify_jwt=false). Le candidat voit l'annonce (sans l'adresse exacte), dépose nom, contact, situation, revenus, garantie, message et pièces (autorisées par la loi, 5 Mo chacune, photos réduites), accord obligatoire. Notification "🙋 Nouvelle candidature" (type `candidature` dans notifier). Propriétaire : À faire "🙋 Candidature de X · logement · taux d'effort", dossier (pièces en liens temporaires, ce qui manque), "➕ Garder" (ajouté aux candidats du logement, avec ses pièces) ou "Pas retenu" (pièces effacées). L'annonce se met à jour toute seule ; lien désactivable.
- Docs (captures de Théo) : vue d'ensemble = recherche + tuiles "Par logement" (+ "Pas encore rangés", "Tout le Drive") + 5 derniers ajoutés ; la liste complète n'apparaît que sur demande ou en cherchant. Drive avant la boîte à documents ; "un par un", ".zip" et "ailleurs" rangés dans "Plus" ; adresse de la boîte sur une ligne, explication repliée ; carte "Ton Drive est à jour" retirée ; bilan de l'IA replié sur une ligne. Page : plus de 10 écrans → 2.
- Compta : les cartes d'un onglet se chevauchaient (pas d'espace entre elles) : corrigé.
- Testé : test75 19/19 (candidatures, vrai serveur), test45, 46, 47, 51 (adaptés au menu Plus), 5, 43, 56, 73. Non vérifiables aujourd'hui : test48/49/52 (crédits IA du compte de test épuisés pour la journée), test57/62/65 (déjà en échec avant, services extérieurs). 11 espaces de test oubliés supprimés (GTP et NIMAR intacts). En ligne.

### 18/11/2026 — congé donné par le bailleur (Vague 4, étape 19)
- Fiche du locataire › Plus › "📤 Lui donner congé (vente, reprise)", et bouton "📤 Préparer un congé" sur la tâche "Fin de période du bail" tant qu'il est temps.
- Calcul : fin du bail (période de 3 ou 6 ans selon SCI familiale / non familiale / perso, 1 an meublé), date limite = 6 mois avant (vide) ou 3 mois (meublé) ; si c'est trop tard, l'appli le dit et prend la fin suivante. Bail mobilité / étudiant : pas de congé (message).
- Trois motifs : vente (prix obligatoire ; offre au locataire en vide, art. 15-II), reprise (bénéficiaire, lien, adresse, justification obligatoire ; refusée pour une SCI non familiale), motif légitime et sérieux (faits). Lettre art. 15 (vide) ou 25-8 (meublé), notice d'information mentionnée pour vente/reprise en vide (lien Legifrance JORFTEXT000036236664), conseils d'envoi (recommandé AR, commissaire de justice, main propre), avertissement locataire protégé (+65 ans). Congé noté sur le bail (`b.conge`).
- Testé : `tests/test74.js` 14/14 ; pas de régression : test5, 56, 73. En ligne.
- Pas fait : la notice officielle n'est pas générée dans le PDF (lien vers Legifrance à imprimer et joindre).

### 18/11/2026 — suivi des interventions (Vague 4, étape 20)
- Demande du locataire (À faire › Voir) : bouton "🛠 En faire une intervention" → fiche pré-remplie (texte, "Signalé par…"), artisan choisi dans le carnet d'adresses (Réglages › La SCI) avec son e-mail rempli tout seul, statut (À organiser / Artisan prévu / En cours / Fini), date de passage.
- À faire : une ligne "🛠 Fuite… · Studio" par intervention pas finie (la demande n'apparaît plus en double) ; passage dépassé → "c'est fini ?" avec "✓ C'est fini" ; "À organiser" depuis plus de 14 jours → "relancer l'artisan ?".
- Dans la fiche : "📲 Prévenir l'artisan" (adresse, locataire et son téléphone, problème) et "📲 Prévenir le locataire" (date de passage), par le partage du téléphone (WhatsApp, SMS, e-mail) : rien ne part sans toi.
- Fini (+ facture) : dépense en compta, demande réglée, le locataire voit "✓ Réglé". Avant ça, son espace montre "🛠 Pris en charge / Artisan prévu · passage prévu le …".
- Carte du logement renommée "🛠 Travaux et interventions".
- Testé : `tests/test73.js` 16/16 (parcours complet, vrai serveur, vrai espace locataire) ; pas de régression : test5, 56, 72. En ligne.
- Pas vérifié : le partage sur un vrai téléphone (WhatsApp/SMS).

### 18/11/2026 — appli plus fluide (demande de Théo : la compta n'est pas la priorité)
- Compta en 4 onglets (`view.comptaOnglet` : resume, banque, depenses, comptable). Hauteur sur téléphone : 7 249 px → 2 112 px. Les liens vers Compta ouvrent le bon onglet (banque-mini, trésorerie, "Voir les opérations", sorties à mettre en compta).
- Tâche "N opérations de la banque à classer" retirée de À faire (pas la priorité) ; le compteur reste dans l'onglet Comptable, sans pastille.
- Bouton "?" (souci / idée) déplacé dans la barre du haut : il cachait des montants sur tous les écrans. "Changer d'espace" → "Changer ▾" (tient sur une ligne).
- Réglages rangés en 4 groupes : Ta SCI / Ce que l'appli fait pour toi / Branchements / Ton appli.
- Bail : "Fin de période du bail" ne dit plus "il faut l'envoyer avant le 9 juillet 2026" quand la date est passée.
- Tests adaptés aux onglets (test23, 42, 58, 71, 72) et passés : 5, 17, 23, 26, 42, 53, 58, 67, 70, 71, 72. Hors service avant ce changement, pour une autre raison : test2, 4, 30 (anciens tests en fichier local / paquet jsPDF absent). En ligne.
- Feuille de route : nouvelle Vague 4 (gestion locative fluide), Vague 3 compta en pause.

### 18/11/2026 — chaque opération de la banque a sa place ; affichage Compta réparé
- Compta : carte compteur "🧮 Il reste N opérations à classer" (barre, %), boutons vers les entrées ou les dépenses ; tâche "🧮 N opérations de la banque à classer" dans À faire (propriétaire).
- Nouvelle carte "💶 Ranger tes entrées d'argent" (comme les dépenses) : l'appli devine loyer d'un locataire (même avant le suivi), Airbnb/Booking, apport d'un associé (nom dans le libellé, choix "Apport de X"), déblocage de prêt, dépôt de garantie, remboursement/avoir, CAF ; retient les corrections (`S.sci.reglesEntrees`). Classement gardé dans `S.banqueVus[tx] = { e, qui }` : ne crée ni loyer ni dépense. Sur les données GTP : 28 entrées devinées sur 31.
- Affichage : plus de clignotement au rechargement (banque et associés gardés sur le téléphone : `lireCache`/`ecrireCache`) ; menu "Plus" qui sortait de l'écran à gauche (s'aligne tout seul) ; opérations bancaires par pages de 8 avec filtre Tout / Entrées / Sorties.
- Testé : `tests/test72.js` 14/14 ; reproductions sur une copie privée des données GTP (supprimée ensuite, GTP intact : 302 lignes) ; pas de régression (test5, 53, 67, 70, 71). En ligne.
- Pas vérifié : l'affichage sur les téléphones de Théo et Gab.

### 18/11/2026 — mois clôturés (verrou)
- Compta › carte "🔒 Mois clôturés" (après "Ranger tes dépenses") : le propriétaire clôture mois par mois ("Clôturer aussi novembre 2026") ou rouvre le dernier ("Rouvrir octobre 2026"). Avant de clôturer, l'appli prévient s'il reste des dépenses de la banque pas rangées ou des entrées pas reliées à un loyer.
- Le mois compte d'après la DATE de l'opération (un loyer d'octobre payé le 3/11 compte en novembre : toujours possible à noter).
- Double verrou : appli (`garderClotures()` dans `save()`, remet l'affichage et prévient) + serveur (`supabase/cloture.sql` : colonne `espaces.cloture_jusqua`, RPC `cloturer` réservée au propriétaire et seulement pour un mois terminé, déclencheur `a_docs_cloture` qui ignore toute écriture paiements/dépenses d'un mois clôturé, journal `clotures_journal`). Le pointage automatique de la banque saute les mois clôturés ; le connecteur Claude refuse une dépense dans un mois clôturé (fonction mcp redéployée).
- Correction technique en SQL malgré la clôture : `set app.cloture_off = '1'` dans la même session.
- Testé : `tests/test71.js` 18/18 (appli, écriture directe sur le serveur, pointage auto, mois en cours refusé, non-propriétaire refusé, réouverture, suppression d'un espace clôturé). Pas de régression : test5, 53, 55, 56, 59, 67, 68, 70. En ligne.
- Pas fait : GTP n'a encore aucun mois clôturé (c'est à Théo de le faire, quand octobre est vérifié).

### 18/11/2026 — "qui a fait quoi" : la personne OU l'appli toute seule
- Théo : l'historique disait "Gab a supprimé…" alors que c'était l'appli, toute seule, sur le téléphone de Gab. Corrigé : l'appli signale ses écritures automatiques (en-tête `x-auto` : pointage des virements, quittance automatique, indice IRL ; `saveAuto()`), y compris celles parties plus tard de la file hors-ligne. Le serveur le note (`docs.auto`, `docs_historique.auto`, `docs_supprimes.auto`, `supabase/auto.sql`).
- Affichage : "🤖 L'appli (automatiquement, sur le téléphone de Gab)" dans l'historique et l'activité ; "🛠️ Correction technique" pour les corrections faites directement sur le serveur. L'incident de 13 h 50 est re-marqué "automatique".
- Tests : test70 (vrai navigateur, vraie base : le signal passe, main vs automatique, historique) 6/6 ; test5, test53, test55, test56, test59, test67 OK. En ligne.

### 18/11/2026 — incident GTP : loyers de novembre disparus (bug de l'appli), réparé ; plus de suppression automatique ; historique et corbeille
- **Ce qui s'est passé** (prouvé par l'historique des suppressions) : avec la banque directe ET Pennylane branchés, une ancienne version de l'appli encore ouverte a pris les virements vus par Pennylane pour de nouveaux loyers et les a imputés sur décembre (Emma 600, Antoine 500, Sofiane 750). À 13 h 50, la nouvelle version, ouverte sur le téléphone de Gab, a vu le doublon et a supprimé le MAUVAIS côté (les vrais paiements de novembre). Gab n'a rien fait de travers ; Théo non plus. Rien n'a été écrit dans Pennylane (l'appli n'y fait que lire).
- **Réparé** : les 3 paiements de novembre restaurés tels quels, les 3 doublons de décembre retirés (gardés dans l'historique). Novembre : Emma 600, Antoine 500, Sofiane 750, Godefroy 200.
- **Pour que ça ne revienne pas** :
  - l'appli ne supprime plus JAMAIS de paiement toute seule : un paiement peut-être compté deux fois devient une tâche urgente "⚠️ Paiement peut-être compté deux fois" avec "Garder novembre / Garder décembre / Ce sont 2 paiements" (l'autre va dans l'historique, restaurable) ;
  - quand la banque directe est branchée, les opérations Pennylane ne sont plus lisibles directement (règles du serveur) : une vieille version encore ouverte ne peut plus les recompter ; la comparaison les lit par la fonction protégée `banque_pennylane_comparaison` (`supabase/banque_protection.sql`).
- **Historique et corbeille** (Réglages › ♻️, page `#historique`, lien aussi depuis l'activité) : toutes les modifications et suppressions des paiements, dépenses, locataires, logements, documents, taxes, relances, rappels, états des lieux, prêts sont gardées 60 jours par le serveur (`docs_historique`, déclencheur `docs_historiser`) avec qui et quand, et ce qui a changé (ex. "novembre → décembre") ; "♻️ Restaurer" ou "↩️ Revenir à avant" en un geste (annulable).
- Tests : test67 réécrit (scénario de l'incident : rien supprimé tout seul, tâche, "Garder novembre", historique, Restaurer) 16/16 ; test5, test53, test55, test59, test66 OK. En ligne.

### 18/11/2026 — notifications complètes ; vrais logos et émojis dans les Réglages
- Pictos des Réglages : vrais logos Google Drive et Gmail (SVG), vrais émojis en couleur pour toutes les rubriques (plus de remplacement par des icônes grises dans `.rgl-ico`, `.rgl-i`, `.notif-*`), pastilles teintées gardées. Aide : 💬.
- **Notifications** (Réglages › Notifications) : bandeau "📱 Ce téléphone reçoit / ne reçoit pas les alertes" (Activer, Essai, Couper) ; raccourcis ✅ Tout / ⭐ L'essentiel / 🔕 Rien ; tableau de 8 types × 📱 téléphone / ✉️ e-mail (interrupteurs) : 💶 loyer reçu, ⏰ loyer en retard, 🔁 relance automatique envoyée, 🔧 problème signalé par un locataire, 📨 document reçu dans la boîte, 📊 point du mois, 🏦 banque à vérifier, 🛡️ rappels et échéances. Enregistré par personne (`notif_prefs.types`, `supabase/notif_types.sql`) ; résumé de la rubrique "N alertes sur 8 · téléphone activé ou non".
- Serveur `notifier` : chaque envoi respecte le type et le canal de chaque membre (`veutDe`, `alerter` ; e-mail depuis le Gmail de la personne, sinon celui du propriétaire). Nouveaux : banque à vérifier (accord qui finit dans 15, 7, 1 jour ; banque ou Pennylane en erreur) au propriétaire ; rappels du jour ; assurance d'un locataire qui finit dans 30 jours ou aujourd'hui. "Essai" envoie maintenant une vraie alerte d'essai. Mode "à blanc" (clé de la tâche + `aBlanc`) : toute la tournée calculée, rien envoyé ni noté — tournée à blanc OK.
- Tests : test69 11/11 (interrupteurs, enregistrement, rechargement, raccourcis) ; test5, test53, test56, test60, test62 OK. En ligne.
- Pas vérifié : la réception réelle des nouvelles alertes sur un téléphone (première tournée : demain 8 h).

### 18/11/2026 — ranger l'appli avec Claude (connecteur en écriture, sur autorisation)
- Demande de Théo : que chaque utilisateur branche SON Claude et range son espace avec lui (documents, logements…), sans que Claude voie comment l'appli est faite. Claude ne reçoit que des outils décrits en français et les données de l'espace, jamais le code ni la base (vérifié : rien sur la fabrication dans les consignes ni la liste des outils).
- Réglages › Brancher sur Claude : interrupteur "🧹 Autoriser Claude à ranger avec moi" (coupé par défaut, propriétaire seulement : RPC `connecteur_ecriture`, colonne `ecriture`, les éditeurs ne peuvent plus changer que les chiffres publiés ; `supabase/connecteur_ecriture.sql`). Une fois autorisé : message tout prêt à coller dans Claude ("Range mon appli… montre-moi d'abord ton plan… attends mon OK").
- Fonction `mcp` : 6 outils d'écriture en plus des 9 de lecture (seulement si autorisé) : creer_logement, creer_locataire (suivi des loyers à partir du prochain loyer à payer), ajouter_document (lien Drive ou https, catégorie, locataire), ranger_document (documents "à ranger"), ajouter_depense, ajouter_rappel. Logement et locataire trouvés par leur nom (ou une partie), refus clair si ambigu ou inconnu ; pas de doublon (logement, locataire, même lien, même dépense). Aucun outil pour supprimer, payer ou envoyer. Invite MCP "ranger_mon_appli". Consigne à Claude : montrer son plan et attendre l'accord.
- Ce que Claude crée arrive en direct dans l'appli (marqué `parClaude`) et s'affiche sur l'accueil ("🤖 Ce que Claude a rangé", ou dans l'activité des associés). Confidentialité complétée.
- Tests : test68 (vraie base, vraie fonction, appels comme Claude) 23/23 ; test5, test53, test59, test65 OK. En ligne.
- Pas vérifié : une vraie séance de rangement dans claude.ai avec le Drive de Théo.

### 18/11/2026 — Compta : "Ranger tes dépenses" expliqué et regroupé ; couleurs des Réglages
- Retour de Théo sur "37 sorties d'argent à mettre en compta" : incompréhensible (quoi cocher, que fait le bouton, trop de lignes). La carte devient "🧾 Ranger tes dépenses de 2026" avec une explication en 3 questions (C'est quoi ? À quoi ça sert ? Que fait le bouton ? — rien ne change à la banque ni à Pennylane, annulable). Les lignes sont **regroupées par catégorie** (repliées ; "À classer" ouvert et en orange en premier), avec "Ranger ces N" par groupe et "Tout ranger" ; "Ignorer" devient "Pas une dépense" ; avec Pennylane branché : "Masquer : mon comptable s'en occupe" (réaffichable).
- Correction de classement : "ECH PRET INT" (≈ 1 540 €) = échéance complète de prêt, plus "Intérêts d'emprunt" (ça gonflait les intérêts déductibles) → "Échéance de prêt (capital + intérêts, à ventiler)".
- Réglages : chaque rubrique a sa couleur (pastille teintée et pictogramme de la même couleur, version sombre adaptée), à la demande de Théo ("je veux de la vie").
- Tests : test5, test53, test58, test64, test67 OK ; captures clair et sombre vérifiées. En ligne.

### 18/11/2026 — Pennylane rebranché (jeton de Théo accepté), comparaison réelle
- Demande de Théo : accepter son jeton même s'il n'est pas en lecture seule, à condition que l'appli ne fasse rien chez Pennylane. Vérifié dans le code et sur le serveur : l'appli n'appelle Pennylane qu'en lecture (GET sur /me, /bank_accounts, /transactions, rien d'autre) et le jeton reste dans le coffre du serveur. `banque_brancher` n'exige plus la lecture seule (`supabase/pennylane_tout_jeton.sql`) ; l'assistant conseille toujours la lecture seule mais dit que l'appli ne fait que lire.
- Jeton de Théo (celui du `.env`, valide ; droits : lecture + quelques droits d'écriture que l'appli n'utilise jamais) branché sur GTP INVEST : 200 opérations Pennylane relues.
- **Comparaison réelle** : soldes identiques (18 897,02 € à la banque et dans Pennylane) ; du 28/07 au 13/11/2026, 67 opérations identiques, **aucun décalage**.
- test5, test67 OK. En ligne.

### 18/11/2026 — banque directe ET Pennylane ensemble, comparaison, doublons réparés
- Théo a relié sa banque (Crédit Mutuel, compte GTP INVEST …0250, accord jusqu'au 17/05/2027, 73 opérations lues). Deux erreurs de ma part : (1) relier la banque effaçait le jeton Pennylane (choix "remplace Pennylane") ; (2) le pointage a recompté 4 virements de novembre déjà pointés via Pennylane (Emma 600, Antoine 500, Sofiane 750 imputés sur décembre, Godefroy 200 en double). Aucune quittance ni relance n'est partie à cause d'eux.
- Réparé sur le serveur : les 4 doublons supprimés, les 4 paiements d'origine reliés au virement vu par la banque (`tx`), l'ancien gardé (`txAutre`).
- **Les deux sources ensemble** (`supabase/banque_deux.sql`) : colonne `source` sur `banque` et `banque_comptes` ; `banque_liens` = Pennylane seulement ; `banque_directe` garde sa dernière lecture et son erreur. Débrancher l'une n'efface plus l'autre. La banque directe est la référence pour pointer les loyers et la trésorerie ; Pennylane sert à comparer. Notifications de virement : une seule source (pas de doublon).
- **Jamais deux fois le même virement** : `dedoublonnerPaiements` (un paiement créé depuis la source de référence qui double un paiement relié à l'autre source, même locataire, même montant, à 12 jours près, est retiré et l'ancien est relié) ; le pointage relie aussi un virement à un paiement déjà relié à l'autre source au lieu d'en créer un.
- **Comparaison** (Réglages › Banque, et tâche "🔎 N décalages entre ta banque et Pennylane") : rapprochement à 7 jours près sur tout l'historique, décalages comptés seulement sur la période commune (sans les 3 derniers jours, Pennylane étant en retard) : "Seulement à la banque", "Seulement dans Pennylane", soldes des deux côtés.
- Réglages › Banque : deux blocs (🏦 Ta banque en direct · référence ; 📒 Pennylane · pour comparer) et le bloc de comparaison ; résumé "Banque en direct + Pennylane · ⚠️ N décalages".
- Tests : test67 (vraie base, deux sources insérées, doublon de ce matin reproduit) 13/13 ; test5, test53, test55, test58, test66 OK. En ligne.
- **Reste pour Théo** : rebrancher Pennylane (Réglages › Banque › Brancher Pennylane, jeton en lecture seule). Pas vérifié : la comparaison avec ses vraies données (en attente du jeton).

### 18/11/2026 — Réglages : tuiles Aide / Un souci / Une idée
- Demande de Théo (capture) : les 3 boutons du haut des Réglages manquaient de contours. Remplacés par 3 tuiles blanches avec bord, ombre et coins arrondis : icône dans une pastille de couleur (vert, rouge, jaune), titre ("Aide", "Un souci" au lieu de "Un problème" qui passait sur 2 lignes, "Une idée") et sous-titre. Alignées en haut ; une règle générale des boutons écrasait leur marge (corrigé avec une règle plus précise). Clair et sombre vérifiés (capture tests/shots58/reglages-tuiles.png). En ligne.
- Le connecteur Claude ajouté par Théo dans claude.ai fonctionne (outils "Gestion locative" visibles côté Claude).

### 18/11/2026 — banque en direct (Enable Banking)
- Théo a créé l'application Enable Banking "Gestion locative" (production, lecture des comptes, active ; retour https://sci-gestion-locative.com/). Identifiant `ce885f55-e7cd-427d-95c6-1e41589ab36a`, clé privée dans `.env` (`ENABLEBANKING_APP_ID`, `ENABLEBANKING_KEY`) et en secrets Supabase. Hôte api.enablebanking.com ajouté au réseau de la session.
- Serveur : table `banque_directe` (`supabase/banque_directe.sql`) ; fonction `banque-directe` : `banques` (132 banques françaises), `connecter` (adresse d'accord officielle, compte pro ou perso, accord jusqu'à 180 jours), `valider` (retour de la banque, session, comptes), `actualiser` (au plus toutes les 6 h : les banques limitent à 4 lectures par jour), `debrancher` (retire l'accès chez la banque), `toutes` (tâche planifiée `banque-directe` toutes les 6 h, clé de la tâche du matin). Soldes et opérations (120 jours, nom du payeur + libellé) rangés dans `banque`, `banque_comptes`, `banque_liens` (source `enablebanking`) : pointage des loyers, quittances automatiques et trésorerie marchent tels quels. Relier sa banque remplace Pennylane pour cet espace (`banque_vider_pennylane`).
- Appli : Réglages › Banque › "🏦 Relier ma banque" (aussi proposé quand Pennylane est branché) : recherche de la banque (sans accents), type de compte (pro pour une SCI), départ vers la banque ; au retour, l'adresse est nettoyée avant tout, puis "✅ Ta banque est reliée · N comptes · N opérations". Annulation ou faux retour : message clair. "↻ Relire maintenant", "Débrancher". Tâche "Renouvelle l'accès à ta banque" 15 jours avant la fin de l'accord, ou si la banque ne répond plus.
- Tests : test66 (vrai Enable Banking jusqu'à la page d'accord de la banque, sans codes bancaires) 12/12 ; test5, test53, test58 OK. En ligne.
- Pas vérifié : la lecture de vrais soldes et opérations (il faut que Théo se connecte à sa banque) ; le format exact des libellés de sa banque pour reconnaître les locataires.

### 18/11/2026 — connecteur Claude : adresse sur le domaine de l'appli
- Essai de Théo dans claude.ai : "Connexion requise" puis "Impossible de s'inscrire auprès du service de connexion". Cause : à l'adresse Supabase, la recherche OAuth de Claude (`/.well-known/oauth-protected-resource/functions/v1/mcp/…`) reçoit un 401 de Supabase ("No API key"), Claude croit qu'il faut un identifiant.
- Correction : le connecteur est servi sur https://sci-gestion-locative.com/mcp/JETON (Cloudflare Pages Functions, dossier `functions/` : `mcp/[[chemin]].js` relaie vers la fonction Supabase `mcp` ; `.well-known/[[chemin]].js` répond 404 propre). Le lien affiché dans l'appli est le nouveau ; le jeton de Théo reste valable.
- Vérifié : découverte OAuth → 404 JSON, GET → 405, faux lien → 404, vrai lien de Théo → initialize OK et 9 outils avec la bibliothèque officielle MCP. test65 OK. En ligne.
- Pas vérifié : l'ajout dans claude.ai avec la nouvelle adresse (Théo).

### 18/11/2026 — brancher l'appli sur Claude (connecteur MCP)
- Réglages › "🤖 Brancher sur Claude" (propriétaire) : un lien secret par espace (`supabase/connecteur.sql`, table `connecteurs`, empreinte du jeton seulement), servi par la fonction `mcp` (protocole MCP en HTTP, lecture seule). Étapes affichées : claude.ai › Paramètres › Connecteurs › Ajouter un connecteur personnalisé (nom, URL), puis l'activer dans une conversation.
- 9 outils : résumé du mois, locataires (avec recherche par nom et mois impayés), logements, impayés, à faire, échéances 90 jours, trésorerie, compta de l'année, liste des documents (sans contenu). Aucun outil d'écriture.
- L'appli republie les chiffres à chaque modification (si changés). "Désactiver ce lien" coupe tout accès. Confidentialité complétée.
- Tests : test65 (vraie base, vraie fonction) 17/17 ; vérifié aussi avec la bibliothèque officielle MCP (`@modelcontextprotocol/sdk` 1.17.0, transport HTTP) : connexion, liste des outils, appels. test5, test53, test64 OK. En ligne.
- Pas vérifié : l'ajout réel dans claude.ai (à faire par Théo, 1 minute).

### 18/11/2026 — tous mes espaces sur un écran, prochaines sorties, défaut de suppression corrigé
- **Tous mes espaces** (page `#tous`, carte sur l'accueil et bouton dans "Mes espaces" dès 2 espaces) : en haut, loyers reçus du mois sur tous les espaces (barre), montant en retard, tâches urgentes, logements et quittances à envoyer ; puis une carte par espace (ce mois-ci, retards par locataire, 3 urgences, "✓ Rien d'urgent", Ouvrir), les espaces avec quelque chose à faire en premier. Les autres espaces sont lus en entier (hors documents) et calculés avec les mêmes règles que l'appli.
- **Prochaines sorties** (Réglages › 🚀, page `#bientot`) : assistant IA, banque en direct, signature à distance, prélèvement, recommandé, App Store, déclarations préremplies ; "👍 Ça m'intéresse" (table `envies`, `supabase/envies.sql`, nombre d'intéressés par fonction via `envies_compte`), classées par nombre d'intéressés.
- **Défaut grave corrigé** (introduit à l'étape "qui a fait quoi") : le déclencheur qui garde les suppressions bloquait la suppression d'un espace entier (et donc "Supprimer mon compte"). Il ignore maintenant les suppressions en cascade. Vérifié : suppression d'espaces OK. Espaces de test oubliés du compte de test supprimés.
- Tests : test64 (vraie base, 2 espaces) 12/12 ; test5, test53, test59 OK. En ligne.

### 18/11/2026 — importer depuis un tableur (Excel, export Rentila / autre appli)
- Biens › "📊 Depuis un tableur" (propriétaire) : .xlsx, .xls, .ods (lus avec SheetJS 0.18.5 depuis cdnjs, toutes les feuilles) ou .csv. L'IA (`ia` action `tableur`, 1 lecture de document) comprend les colonnes, garde seulement les locataires ACTUELS, ignore totaux, encaissements et anciens, ne recrée pas un logement déjà là.
- Fenêtre "Ce que l'IA a trouvé" : bilan chiffré, remarques de l'IA, tout est modifiable (logements : nom, adresse, type, vide/meublée ; locataires : nom, logement y compris 🆕, loyer, charges, jour, entrée, e-mail, téléphone), décocher = ne pas créer.
- Défaut évité en testant : le loyer du mois déjà passé était compté comme impayé (et les relances automatiques seraient parties). Le suivi commence au prochain loyer à payer.
- Tests : test63 (vrai fichier Excel à 2 feuilles, vraie IA, 9 s) 9/9 ; test5, test53 OK. En ligne.

### 18/11/2026 — boîte à documents par e-mail
- Docs › "📨 Ta boîte à documents" › "Créer mon adresse" : une adresse par espace (ex. gtp-invest-xxxxx@sci-gestion-locative.com, table `boites`, `supabase/boite.sql`). On y transfère factures, avis, attestations : les pièces jointes PDF et photos arrivent dans "À ranger" (documents `boite: true`, sans logement), avec l'expéditeur et l'objet ; notification à tous les membres.
- Seuls les membres de l'espace (adresse du compte ou Gmail branché) et les adresses ajoutées ("Autoriser une autre adresse" : syndic, comptable…) peuvent déposer ; les autres sont refusés avec un message.
- "🤖 Lire et ranger" : l'IA lit le document, ouvre le bon formulaire rempli ET range le fichier dans le bon logement et la bonne catégorie (`rangerApresLecture`). "🏠 Ranger" à la main, Ouvrir, ✕.
- Chaîne : Cloudflare Email Routing (règle "catch-all") → programme Cloudflare `boite-documents` (dossier `email-worker/`, postal-mime, déployé) → fonction Supabase `boite` (clé `BOITE_SECRET`, dans `.env`, les secrets Supabase et le programme Cloudflare).
- Tests : test62 (vraie base, vraie IA pour 1 document) 15/15 ; programme Cloudflare testé avec un vrai e-mail au format brut (PDF envoyé en "octet-stream" reconnu, logo du mail ignoré, majuscules, refus 403/422). En ligne.
- **À faire par Théo (2 minutes, le jeton Cloudflare n'a pas ce droit)** : 1) https://dash.cloudflare.com/ad8f78937df88f2398700f8584351cfc/sci-gestion-locative.com/email/routing/overview › "Activer Email Routing" › "Ajouter les enregistrements et activer" ; 2) onglet "Règles de routage" › "Adresse catch-all" › Modifier › Action "Envoyer à un Worker" › "boite-documents" › Enregistrer, puis activer la règle. Ensuite : Docs › Créer mon adresse, et s'envoyer une facture pour essayer.
- Pas vérifié : la réception d'un vrai e-mail (en attente de l'activation ci-dessus).

### 18/11/2026 — agenda abonné (Google Agenda, iPhone, Outlook)
- Réglages › "📅 Dans ton agenda" › "Abonner mon agenda" (aussi dans le menu rapide) : un lien secret par espace (`supabase/agenda.sql`, table `agendas`, empreinte du jeton seulement) lu par la fonction `agenda` (sans connexion, `?j=…`, text/calendar). Boutons Google Agenda (`calendar.google.com/calendar/r?cid=webcal://…`), iPhone / Mac (webcal), Outlook, Copier, Désactiver, "lu il y a…".
- L'appli republie le calendrier à chaque modification (si changé) : loyers attendus, révisions, fins d'assurance, préavis, départs, PNO, DPE, rappels, déclarations, taxe foncière, AG. Fichier .ics rendu conforme (lignes repliées, rafraîchissement toutes les 3 h conseillé, identifiants propres à l'espace). Le téléchargement d'un .ics reste possible.
- Tests : test61 (vraie base, lecture sans connexion comme un agenda) 12/12 ; test5, test53 OK. En ligne.
- Pas vérifié : l'abonnement réel dans Google Agenda et sur un iPhone (Google relit ces liens toutes les quelques heures, pas tout de suite).

### 18/11/2026 — relances automatiques (comme Qalimo)
- Réglages › "🔁 Relances automatiques" (propriétaire) : chaque matin (tâche `notifier` v13), un locataire en retard reçoit depuis le Gmail du propriétaire un rappel gentil à J+3 (jusqu'à J+10), puis un 2e rappel ferme à J+8 (jusqu'à J+25) si le 1er date d'au moins 4 jours. Mêmes mots que les relances de l'appli, prénom du propriétaire, IBAN rappelé. Jamais la mise en demeure. Rien pendant un accord d'étalement, rien sans e-mail, rien pour un locataire exclu (fiche › Plus › "Pas de relance automatique pour lui").
- Chaque relance envoyée est notée dans l'appli (relance du mois, `auto: true`), dans le journal des envois (anti-doublon entre associés) et annoncée par une notification ; si Gmail refuse, notification "pas envoyée".
- "👀 Voir ce qui partirait demain matin" : aperçu exact des e-mails (le serveur calcule sans rien envoyer ; refusé sans connexion ou à un non-membre).
- Tests : test60 (vraie base, aucun e-mail envoyé) 11/11 ; test5, test53 OK. En ligne.
- Pas vérifié : un vrai envoi (le compte de test n'a pas de Gmail). 1er passage réel : le matin qui suit l'activation.

### 18/11/2026 — feuille de route, étape 7 : surveillance de l'appli
- GitHub Action `.github/workflows/surveillance.yml`, chaque jour à 6 h 17 UTC (7 h 17 à Paris en hiver), et à la demande (onglet Actions › Surveillance de l'appli › Run workflow) : la page https://sci-gestion-locative.com s'ouvre et contient l'appli ; l'adresse pages.dev s'ouvre ; la base répond (requête légère sur `espaces`, qui évite aussi la mise en pause du projet Supabase gratuit) ; la fonction `locataire` refuse un faux lien (404). Si une étape échoue, GitHub envoie un e-mail. La clé utilisée est la clé publique lue sur la page (aucun secret).
- Essai des 4 vérifications depuis la machine de session : page ok, pages.dev ok, base 200, fonction 404. 1er passage sur GitHub lancé à la main le 18/11 : réussi (https://github.com/crbntheo-png/Logements-/actions/runs/44197732192).

### 18/11/2026 — feuille de route, étape 6 : qui a fait quoi entre associés
- Serveur (`supabase/activite.sql`) : la table `docs` note l'auteur de chaque ajout ou modification (déclencheur `docs_auteur` : `maj_par` = la personne connectée, nouvelle colonne `cree_le`) ; les suppressions de paiements, dépenses, locataires et logements sont gardées 60 jours (`docs_supprimes`, lisible par les membres). Les anciennes lignes ont reçu `cree_le = maj_le`.
- Accueil : carte "👥 Ce que font tes associés" (seulement à plusieurs) : ce que les AUTRES ont fait ces 14 jours, regroupé ("Gabriel a enregistré 3 paiements (1 650 € · Jean, Marie)", "a ajouté une dépense : Plombier (120 €)", "a supprimé…", "a envoyé « Relance » à …"), "Tout voir". Rechargée quand on revient dans l'appli.
- Anti-doublon : un document adressé à un locataire à qui un associé a écrit ces 3 derniers jours affiche en grand "👥 Gabriel a déjà écrit à … il y a 2 h · « objet »".
- Tests : test59 (vraie base, 2 vrais comptes : propriétaire + associé) 10/10 ; test33, test47, test55, test56 (écritures serveur après le déclencheur) OK ; test5, test58 OK. En ligne.
- Pas vérifié : avec Gabriel et Pierre pour de vrai.

### 18/11/2026 — feuille de route, étape 5 : trésorerie des 12 prochains mois
- Compta (année en cours) : carte "📈 Trésorerie des 12 prochains mois". Départ = solde lu dans la banque (Pennylane), sinon solde saisi une fois. Chaque mois : + loyers prévus par les baux en cours (les retards passés ne comptent pas), − échéances de prêts (tableaux d'amortissement ; sans prêt saisi, moyenne des échéances vues dans les dépenses), − taxe foncière en octobre (dernier montant connu par logement), − moyenne des dépenses courantes des 12 derniers mois (hors taxe foncière, prêts, achat, travaux d'amélioration).
- En grand : "✅ Pas de trou prévu · au plus bas X € en …" ou "⚠️ Ton compte pourrait passer sous X € en …". Graphique de 12 barres (rouge sous le seuil, orange au plus bas), détail mois par mois repliable, seuil d'alerte réglable. Sous le seuil : tâche "Trésorerie" dans À faire.
- Tests : test58 (mode local, clair et sombre) 21/21, calculs vérifiés (100 €/mois de courantes, 900 € de taxe en octobre, mensualité du prêt) ; À faire reste rapide (2 ms). test5, test22, test33, test38, test53 OK. En ligne.
- Pas vérifié : avec les vraies données de GTP (prêts pas encore saisis : la moyenne des "ECH PRET" de la banque sert en attendant).

### 18/11/2026 — feuille de route, étape 4 : l'IA lit tous les papiers
- Bouton "🤖 Lire" sur chaque document rangé dans l'appli (PDF ou photo, propriétaire seulement), et "🤖 Lire avec l'IA" dans les actions d'un fichier du Drive. L'IA reconnaît le papier et ouvre le bon formulaire déjà rempli, avec un message en grand "vérifie" :
  - avis de taxe foncière → fiche taxe foncière du bon logement (retrouvé par l'adresse), bonne année, total et ordures ménagères (les parts des locataires se calculent) ;
  - facture, assurance du propriétaire, appel de charges → nouvelle dépense (date, total TTC, catégorie, logement d'après l'adresse du chantier, fournisseur et objet) ;
  - DPE → classes énergie et climat, numéro ADEME, dates, enregistrés sur le logement ;
  - attestation d'assurance d'un locataire → le bon locataire et sa date de fin (rappel un mois avant) ;
  - bail → renvoie vers "🤖 Remplir depuis le bail" ; autre → résumé, rien à remplir.
- Serveur `ia` v7 : action `doc` (schéma `S_DOC`), même crédits que la lecture des baux (lectures de documents), remboursé si l'IA échoue.
- Confidentialité : précise que le contenu d'un document est envoyé à Anthropic seulement quand on demande sa lecture (c'était déjà le cas pour les baux, pas écrit).
- Test réel : test57 (4 vrais PDF, vraie IA, 6 à 9 s chacun) 12/12 : taxe 831 € dont 133 € de TEOM sur le bon logement, facture 1 039,50 € TTC en travaux sur le 43 (adresse du chantier), DPE E/B avec numéro et dates, attestation jusqu'au 31/08/2027 sur Jean. test5, test45, test49, test53 OK. En ligne.
- Pas vérifié : sur de vrais avis scannés ou photographiés (le test utilise des PDF avec du texte).

### 18/11/2026 — feuille de route, étape 3 : espace locataire
- **Propriétaire** : fiche du locataire › Plus › "🔗 Son espace locataire" : ce qu'il verra / ne verra jamais, "Créer son lien", puis Copier, Envoyer (WhatsApp, SMS…), "Voir ce qu'il voit", "Désactiver ce lien", et "ouvert pour la dernière fois il y a…". Réservé aux éditeurs (pas aux lecteurs).
- **Locataire** (lien https://sci-gestion-locative.com/#locataire=…, sans compte, vouvoiement) : son logement et le contact du propriétaire ; en grand "✅ Vous êtes à jour" ou "Reste à payer" ; loyer, prochain loyer, IBAN à copier ; quittances des 12 derniers mois en PDF ; son bail et ses états des lieux rangés dans l'appli (liens temporaires d'1 h) ; "🔧 Signaler un problème" avec photo, et "Mes demandes" (Envoyée / Réglé). Aucun menu de l'appli.
- **Propriétaire prévenu** : notification à tous les membres et e-mail au propriétaire depuis son Gmail (`notifier` v13, `{ demande }`) ; la demande est dans À faire en urgent ("🔧 Jean signale un problème") ; "Voir" (texte, photo, appeler, répondre) puis "✓ C'est réglé".
- **Serveur** : `supabase/locataire.sql` (tables `portails_locataire` : empreinte SHA-256 du jeton, photo des données publiée par l'appli ; `demandes_locataire` ; lecture par les membres, écriture par les éditeurs, rien pour l'anonyme). Fonction `locataire` (sans connexion, vérifie le jeton) : `voir`, `signaler` (10 demandes par jour maximum, photo réduite à 1600 px dans le bucket documents). L'appli republie la photo des données à chaque modification (`planifierPortails`, seulement si elle a changé).
- **Sécurité vérifiée** : sans le lien, rien n'est lisible (3 tables testées en anonyme) ; faux lien refusé ; lien désactivé = plus d'accès ; le locataire ne voit ni l'autre locataire ni son bail.
- Confidentialité : paragraphe "Espace locataire" ajouté.
- Tests : test56 (vraie base, 2 locataires, vrai PDF, vraie photo, sans compte côté locataire) 22/22 ; test5, test22, test33, test38, test45, test53, test55 OK. En ligne.
- Pas vérifié : la notification et l'e-mail réels au propriétaire (le compte de test n'a ni Gmail ni téléphone abonné) ; l'ouverture sur un vrai téléphone de locataire.

### 18/11/2026 — feuille de route, étape 2 : quittance dès que le loyer arrive
- Quand la banque (Pennylane) montre un loyer payé en entier (`rapprocherBanque` garde maintenant la liste `RECUS`), l'appli réagit, seulement pour les loyers qui viennent d'arriver (jamais l'arriéré) :
  - option arrêtée (par défaut) : message "💶 Loyer de Jean reçu : 500 €" avec le bouton "Envoyer la quittance" (ouvre la fenêtre habituelle, on valide) ;
  - option activée (Réglages › 🧾 Quittances automatiques, propriétaire seulement, Gmail branché avec Google) : la quittance part toute seule au locataire, message "🧾 1 quittance envoyée automatiquement (Marie)". Pas de double envoi (quittance notée envoyée), rien pour un paiement partiel, rien chez un associé (ni son appareil ni son Gmail).
- Limite : ça se fait quand le propriétaire ouvre l'appli (synchro de la banque), pas la nuit appli fermée. Le faire côté serveur demanderait de fabriquer le PDF sur le serveur.
- Tests : test55 (vraie base, envoi simulé, aucun vrai e-mail) 11/11 ; test5, test38, test53 OK. En ligne.
- Pas vérifié : avec un vrai virement sur le compte de GTP.

### 18/11/2026 — feuille de route, étape 1 : signer au doigt
- Bouton "✍️ Signer" sur les documents qui ont une zone de signature : bail, état des lieux, avenant, plan d'apurement (pas sur les quittances ni les courriers). Une ligne par signataire (bailleur, locataire), nom prérempli et modifiable, cadre où l'on signe au doigt, Effacer / Valider. Refusé sans dessin ou sans nom.
- La signature (image rognée), "Lu et approuvé" quand le document le demande, le nom, la date et l'heure sont ajoutés au document affiché et au PDF (téléchargé, partagé, envoyé par e-mail). Le bouton devient "Signé (N)".
- "📁 Ranger le PDF signé dans le logement" : copie le PDF dans les documents du logement ("Bail (signé le JJ/MM/AAAA)", rattaché au locataire, catégorie Bail ou État des lieux, `signe: true`). Fermer le document sans ranger : avertissement une fois (sinon la signature est perdue).
- Barre du document sur téléphone : elle débordait (le bouton Envoyer sortait de l'écran à 390 px) ; le titre se raccourcit et PDF / Partager n'affichent que leur icône quand Signer est là.
- Valeur légale : c'est une signature simple (comme sur papier, faite devant toi). Pour signer à distance avec valeur renforcée, il faudra un service payant (Youtrust).
- Tests : test53 (local, clair et sombre) 31/31 ; test54 (vraie base, compte de test, espace supprimé à la fin) 9/9 : PDF rangé, vrai PDF avec la signature, ouvrable. test5, test22, test38 OK. test30 échoue aussi sans ce changement (bibliothèque en ligne injoignable depuis la machine de test). En ligne.
- Pas vérifié : sur un vrai téléphone, au doigt.


### 18/11/2026 — bilan de l'IA, propositions modifiables
- Carte IA renommée "🤖 Le bilan de l'IA" ; bouton "🤖 Qu'est-ce que tu me suggères ?". En tête, des chiffres : logements à créer, dossiers à relier, locataires actuels, anciens locataires, logements sans dossier, documents lus.
- Chaque proposition est modifiable avant d'appliquer : logement à créer (nom, adresse, type, vide/meublée ; l'adresse "rue, 35000 Ville" est découpée en adresse / code postal / ville), dossier à relier (choix du logement, y compris un logement proposé 🆕), ancien locataire (nom, logement). Décocher = ne pas appliquer.
- Guide de démarrage : l'étape "Tes logements" propose d'abord "🤖 Depuis mon Drive" (l'IA crée les logements, on corrige), sinon Biens › + Ajouter.
- Tests réels : test52 (nouvel utilisateur sans logement : 4 logements proposés en 16 s, compta écartée, corrections appliquées, logement décoché non créé, ancienne locataire rattachée, 10 documents rangés) 12/12 ; test48 16/16.
- À savoir : un document d'un dossier non relié peut être rangé par la règle des noms dans un logement voisin (ex. "lot 2" dans "Agon lot 1" si le lot 2 n'est pas créé) ; annulable via "Derniers rangements automatiques".

### 18/11/2026 — demander une intégration avec une autre appli
- Les utilisateurs peuvent demander de brancher une autre appli : fenêtre "🔌 Brancher une autre appli" (choix parmi Dropbox, OneDrive, iCloud Drive, banque directe, Qonto, signature électronique, Outlook, Excel/Sheets, logiciel comptable, WhatsApp, Autre + nom), "Pourquoi ? Qu'est-ce que ça t'éviterait ?" (obligatoire), "🔥 Indispensable / 👍 Pratique". Accès : bouton "?", page Docs ("Tes documents sont ailleurs ? Demande-nous de le brancher"), Réglages › "Une autre appli ?".
- Enregistré comme signalement de type `integration` (fonction `signaler` existante) : Théo est prévenu par e-mail depuis son Gmail et par notification (titre "[Intégration demandée n°…]", `notifier` v11).
- Page admin `#integrations` (lien dans Réglages › Une autre appli, visible seulement par l'administrateur) : classement par appli (nombre de demandes et de personnes, raisons, 🔥, bouton Répondre par e-mail). SQL `est_admin()` et `demandes_integrations()` (refusée à tout autre compte, supabase/integrations.sql).
- Tests : test51 8/8 (envoi simulé pour ne pas envoyer de vrai e-mail ; refus admin testé sur le vrai serveur).

### 18/11/2026 — nouveaux utilisateurs, invitations, IA réservée au propriétaire
- Vérifié de bout en bout avec de vrais comptes neufs (test50, 11/11) : connexion → "Bienvenue / Créer mon espace" → propriétaire ; crédits normaux pour tout nouveau compte (2/jour, 5/mois d'analyses ; 15 lectures de documents/mois ; budget global 3 $/mois) ; Théo seul sans limite (IA_SANS_LIMITE).
- Invitations : plusieurs adresses d'un coup (séparées par virgules ou espaces), puis fenêtre "📤 Dernière étape : préviens-les" en grand, avec un message prêt (lien https://sci-gestion-locative.com, nom de l'espace, adresse à utiliser, tutoiement ou vouvoiement selon le nombre) : Envoyer (WhatsApp, SMS…), Copier, Par e-mail. "Partager le lien" donne toujours le nouveau domaine.
- Crédits IA réservés au propriétaire de l'espace : le serveur `ia` (v6) vérifie `est_proprietaire` (403 "réservée au propriétaire" sinon) ; dans l'appli, un associé a la lecture simple du bail, sans IA ; Réglages › Membres et la carte IA disent "les crédits IA sont à toi".
- test9 (ancien test d'invitation du 13/11) échoue aussi sans ces changements : obsolète, remplacé par test50.

### 18/11/2026 — l'IA lit les baux et remplit la fiche du locataire
- Comparaison avec Qalimo (qalimo.fr) : l'appli a déjà relances en 3 niveaux, quittances, avis d'échéance, IRL, régularisation, états des lieux, candidats, aide à la déclaration. Manquent surtout : signature électronique et recommandé en ligne (services payants), synchronisation bancaire sans Pennylane (compte chez un fournisseur à ouvrir). Choix de la mise en prod : créer un locataire depuis son bail, sans rien taper (Qalimo fait tout saisir).
- Serveur `ia` (v5) : action `bail` (Claude Opus 5.5, sortie JSON imposée) : 21 champs (locataires, colocataires, contact, adresse précédente, type, date d'effet, loyer HC, charges et mode, jour de paiement, dépôt, IRL, révision, garant, Visale, clauses particulières, adresse du logement, remarques). Texte du PDF envoyé quand il est lisible (moins cher), sinon le PDF scanné ou la photo. Compteur séparé : 10 lectures par jour, 15 par mois (IA_DOCS_JOUR / IA_DOCS_MOIS), même budget global ; lecture ratée non comptée (supabase/ia_docs.sql).
- Appli : le bouton du formulaire devient "🤖 Remplir depuis le bail" (l'IA d'abord, l'ancienne lecture par règles en secours), cases remplies surlignées, message en grand "L'IA a rempli N cases : vérifie-les", logement reconnu par l'adresse du bail. Carte "Ce que l'IA a compris" : "🤖 Créer depuis son bail" pour chaque locataire actuel probable dont le bail est dans un dossier partagé (y compris pour un logement que l'IA vient de faire créer).
- Test réel (test49, bail PDF de 2 pages) : 16/16, 15 cases justes en 9 s ; même résultat depuis un dossier partagé ; locataire enregistré.
- Théo : 1 analyse réelle de son Drive le 17/11 (0,08 $). Il est bien sans limite (IA_SANS_LIMITE).

### 17/11/2026 (23 h) — crédits IA limités et annoncés en grand
- Serveur `ia` (v4) : 2 analyses par personne et par jour, 5 par mois (IA_JOUR, IA_MOIS), budget global de l'appli 3 $ par mois (IA_BUDGET_MOIS), Théo sans limite (IA_SANS_LIMITE). Coût réel de chaque appel enregistré (table `ia_usage`, colonne `cout` en millionièmes de dollar, supabase/ia_quota.sql). Une analyse ratée n'est pas comptée. Action `credits` : ce qui reste.
- Appli : messages "à lire" en grand (`grosMsg` : attention orange, ok vert, stop rouge). Avant : "⚠️ 5 analyses par mois · il te reste…". Confirmation obligatoire "Cette analyse utilise 1 de tes crédits IA". Après : "✅ Analyse faite · il te reste…". Épuisé : "⛔ Tu as utilisé tes 5 analyses de ce mois-ci", plus de bouton. L'analyse n'est plus lancée toute seule après un partage (elle coûte un crédit) : on invite à la lancer.
- Tests : test48 16/16 (vraie analyse, 9 s), test47 11/11, test45 25/25.

### 17/11/2026 (22 h) — l'IA organise le Drive (Claude)
- Théo veut que l'appli détecte seule les logements, les dossiers qui leur correspondent, les logements à créer ou à retirer. Les règles sur les noms (`deviner`) ne savent que ranger dans des logements existants.
- Clé Anthropic de Théo vérifiée (200 avec la clé, 401 avec une fausse), rangée dans `.env` et en secret Supabase `ANTHROPIC_API_KEY`.
- Nouvelle fonction serveur `ia` (verify_jwt true) : membre éditeur de l'espace obligatoire, 20 analyses par personne et par jour (table `ia_usage`, supabase/ia.sql). Envoie à Claude Opus 5.5 (effort medium, sortie JSON imposée par schéma, repli automatique en cas de refus) SEULEMENT les noms des dossiers, 10 noms de fichiers par dossier, les logements et les locataires. Rend : liens dossier → logement, logements à créer, anciens locataires, locataires actuels probables, logements sans dossier, résumé ; ne garde que des ids connus.
- Appli : carte "🤖 Ce que l'IA a compris" dans Docs (cases à cocher, "Appliquer ce qui est coché", rien n'est supprimé), lancée automatiquement après un nouveau dossier partagé, ou bouton "Analyser mon Drive". Appliquer crée les logements, relie les dossiers, ajoute les anciens locataires, puis le rangement automatique range les documents. Les questions "ancien locataire ?" des règles sont masquées quand l'IA a analysé. Confidentialité mise à jour (noms envoyés à Anthropic, pas de contenu, pas d'entraînement).
- Test réel (test48, Drive imitant GTP : Agon 2 lots, 41 et 43 Beauchamps, Compta) : 12/12, 11 s, ~2 900 jetons lus + 800 écrits ≈ 0,03 $. Corrigé en route : un commentaire avait masqué une ligne de code (détecté par test45 avant mise en ligne).

### 17/11/2026 (20 h) — clé de l'appli posée
- Compte de service `lecture-dossiers@gestion-locative-drive.iam.gserviceaccount.com` (projet gestion-locative-drive). Clé JSON rangée dans `.env` (GOOGLE_PARTAGE_SA, une ligne) et en secret Supabase. Vérifié : `config` prêt, `lister` répond (Google accepte la clé, API Drive active), `fichier` sur un fichier non partagé refusé, appel sans connexion refusé (401).

### 17/11/2026 (19 h) — dossiers PARTAGÉS avec l'appli (méthode principale)
- Essai du mode "tout le Drive" : la lecture marche (399 fichiers de GTP Invest), mais Théo refuse l'écran "appli non validée" et la phrase "accès à tout ton Drive" : les autres utilisateurs ne l'accepteront pas.
- Nouvelle méthode, comme beaucoup d'outils pros : la personne **partage son dossier avec l'adresse de l'appli** (un compte de service Google), en "Lecteur", comme avec un associé. Pas d'écran Google, pas d'accès au reste du Drive, arrêt en retirant le partage.
- Serveur : nouvelle fonction `partage` (verify_jwt true) : `config` (adresse de l'appli), `lister` (dossiers et fichiers partagés PAR CETTE personne, reconnue à ses adresses Google : connexion, identités, Drive, Gmail ; lecture des sous-dossiers côté serveur), `fichier` (téléchargement seulement si un dossier parent a été partagé par cette personne). Le jeton de l'appli ne quitte jamais le serveur. Secret attendu : `GOOGLE_PARTAGE_SA` (clé JSON).
- Appli : page Docs refaite autour de **+ Ajouter un dossier** (adresse à copier, étapes téléphone/ordinateur, "C'est fait" → lecture et rangement automatique) ; dossiers marqués "partagé, lecture seule" ; Retirer explique comment arrêter le partage ; "Des fichiers un par un" et "Importer un .zip" en options discrètes. L'accès à tout le Drive n'est plus proposé (le code reste, bouton "Retirer cet accès" pour ceux qui l'ont). Plus d'écran "Connecte ton Google Drive" obligatoire. Confidentialité et présentation mises à jour.
- Tests : test47 réécrit (partage) 11/11 ; test43, test45 adaptés aux nouveaux libellés.

### 17/11/2026 (17 h) — projet Google "Gestion locative Drive" créé
- Théo a créé le projet (n° 954754947849) et son client Web. Clés vérifiées auprès de Google (réponse "invalid_grant" à un faux jeton = client et secret reconnus), rangées dans `.env` et dans les secrets Supabase `GOOGLE_DRIVE_CLIENT_ID` / `GOOGLE_DRIVE_CLIENT_SECRET`. La fonction `drive` répond `complet: true`.

### 17/11/2026 (9 h) — lire les dossiers en entier (projet Google à part)
- Théo : ne pas pouvoir lire un dossier entier est "catastrophique", et l'écran d'import n'était pas clair. Confirmé par un test d'un autre développeur (github.com/shitikanth/calibre-cloud/issues/156) : avec drive.file, choisir un dossier ne donne jamais son contenu. Seule la lecture du Drive (drive.readonly, "restreint") le permet.
- Choix : un **second projet Google réservé au Drive**, publié non vérifié (écran "appli non validée" une fois, 100 utilisateurs maximum tant qu'il n'y a pas d'audit). La connexion Google et Gmail restent sur le projet principal, dont la validation est en cours (on n'y ajoute pas d'accès restreint).
- Serveur `drive` : mode `choix` (drive.file, projet principal) ou `complet` (drive.readonly, secrets `GOOGLE_DRIVE_CLIENT_ID/SECRET`), colonne `drive_comptes.mode` (supabase/drive_complet.sql), renouvellement avec le bon client ; `config` dit si le mode complet est installé. `envoyer-gmail` : débrancher Gmail retire son accès chez Google si le Drive est sur l'autre projet.
- Appli : un seul bouton **+ Ajouter des dossiers ou fichiers** (le sélecteur accepte les deux), bandeau "Tes dossiers sont lus à moitié › Lire mes dossiers en entier" tant que le mode complet n'est pas actif, sélecteur rattaché au bon projet. Fenêtre d'import réduite au .zip / fichiers de l'appareil ("📦 Importer un .zip"), sans doublon avec le Drive. Textes de confidentialité et page de présentation mis à jour (lecture seule, seulement les dossiers choisis).
- Tests : test47 (nouveau) 12/12, test46 16/16, test45 25/25, test43 24/24, test33, test44 OK. En attente : les clés du projet Drive (sans elles, rien ne change pour l'utilisateur).

### 17/11/2026 (8 h) — import : directement dans le Drive
- Sur le téléphone de Théo, le bouton d'import ouvrait le choix Photo / Vidéo / Fichiers (champ sans filtre). Corrigé : le champ n'accepte que .zip, PDF, Word, Excel, texte, donc le téléphone ouvre directement ses fichiers.
- Nouveau gros bouton **📁 Choisir dans mon Drive** dans "Importer des documents" : le sélecteur Google s'ouvre, les fichiers touchés sont lus (documents Google convertis en PDF) et passent par le même aperçu (logement deviné) avant copie.
- Tests : test46 18/18, test45 25/25, test43 24/24.

### 17/11/2026 (0 h) — importer un dossier entier
- Théo a choisi "02 - GTP Invest" et l'appli a lu 0 fichier. C'est la règle de Google pour l'accès "fichiers choisis seulement" (drive.file) : choisir un dossier ne donne pas son contenu. Seul l'accès à tout le Drive (drive.readonly, "restreint") le permettrait, avec l'écran rouge et un audit de sécurité payant chaque année : écarté.
- Ajout de **📦 Importer un dossier entier** (page Docs, même sans Drive connecté) : sur ordinateur, clic droit sur le dossier dans drive.google.com › Télécharger → un .zip avec tous les sous-dossiers ; sur téléphone, plusieurs fichiers d'un coup. L'appli ouvre le .zip (JSZip 3.10.1, cdnjs), devine logement et type de chaque document (même fonction `deviner` que le Drive), montre la liste (Reconnus / À choisir toi-même, menu du logement sous chaque fichier, déjà présents et formats refusés signalés), et ne copie qu'après "Importer".
- Corrigés en route : nom `IMPORT` déjà pris (l'appli ne démarrait plus, jamais mis en ligne), fichiers du .zip sans type refusés par le stockage, aperçu serré sur téléphone.
- Tests : test46 (nouveau, vrai .zip avec sous-dossiers) 14/14, test45 25/25, test43 24/24, test33 OK.

### 16/11/2026 (23 h) — page Documents refaite en explorateur
- Retour de Théo : on ne pouvait pas ajouter de dossier (bouton caché derrière "Dossiers connectés"), "Ouvrir" bloquait dans GTP Invest sans pouvoir remonter, et toucher un fichier n'offrait aucun moyen de le retirer.
- Nouvelle page (appli installée) : carte **Mes dossiers Drive** toujours visible (nombre de fichiers par dossier, + Ajouter des dossiers / des fichiers). On entre dans un dossier (+ Choisir des fichiers ici, Ouvrir dans Drive, Retirer ce dossier avec confirmation) et on en ressort par "← Tous mes dossiers".
- Toucher un fichier ouvre ses actions : Ouvrir, Ranger dans un logement (logement deviné), Envoyer par e-mail (marche maintenant hors claude.ai), Retirer de l'appli (le fichier reste dans le Drive). La ligne indique où il est déjà rangé.
- Sélecteur Google : onglets "ce dossier", **Mon Drive** (pour remonter tout en haut), "Partagés avec moi", "Drives partagés". Les fichiers choisis depuis un dossier restent groupés sous ce dossier, même pris dans un sous-dossier.
- `envoyer-gmail` (v10) : la pièce jointe garde son vrai type (photo, Word…) au lieu de toujours "PDF".
- Titres du sélecteur Google raccourcis (le titre long recouvrait les onglets sur téléphone) ; consigne affichée par l'appli, au-dessus du sélecteur.
- Tests : test45 (nouveau) 25/25, test43 adapté 24/24, test33, test44, test5, test22, test26 OK.

### 16/11/2026 (22 h) — nom de domaine à soi
- Google refuse une page d'accueil sur une adresse partagée (`pages.dev`). Théo a acheté **sci-gestion-locative.com** chez Cloudflare (`gestion-locative-sci.com` était pris) et créé les 2 CNAME (`@` et `www` vers `gestion-locative-sci.pages.dev`).
- Domaine rattaché au projet Pages (API) : actif. Vérifié en se faisant passer pour Googlebot : `/`, `/presentation`, `/confidentialite`, le fichier de preuve Google et `/robots.txt` répondent 200 sur les deux adresses.
- Supabase : `site_url` = https://sci-gestion-locative.com, nouvelles adresses ajoutées à la liste autorisée (anciennes gardées). Secret `APP_URL` et adresse par défaut de `notifier` passés au nouveau domaine (redéployé, verify_jwt false).
- L'ancienne adresse pages.dev marche toujours.

### 16/11/2026 (21 h) — premiers essais réels de Google : ça marche
- Théo s'est connecté avec **Continuer avec Google** (20:00 UTC, compte rattaché au même utilisateur : fournisseurs email + google), a rebranché **Gmail avec Google** (20:01) et a **envoyé une attestation de loyer depuis son Gmail** (20:03, table `envois`). Tout le chemin Google est donc vérifié en vrai.
- Validation Google : site validé dans la Search Console (fichier servi par réécriture `_redirects`), accès déclarés, vidéo filmée : https://youtu.be/WzOVD4jxKMw . Fiche (branding) refusée une première fois car la preuve de propriété n'était pas encore enregistrée : **relancer le 17/11 au soir** ("J'ai corrigé les problèmes"), puis envoyer la demande au Centre de validation.
- Google : écran d'autorisation forcé à chaque branchement (`prompt: "consent"`), sinon pas de clé de renouvellement au 2e branchement.
- Reste : le code de connexion par e-mail (Brevo) tant que l'appli Google n'est pas publiée pour tous.

### 16/11/2026 (nuit, fin) — dossier de validation Google (Gmail)
- Page d'accueil publique **https://gestion-locative-sci.pages.dev/presentation** (`presentation.html`, copiée par `build.py`) : présente l'appli et ce qu'elle fait des données Google ; lien "Découvrir l'appli" sur l'écran de connexion.
- `build.py` copie dans `dist/` tout fichier `googleXXXX.html` posé à la racine du projet (vérification Google Search Console) : quand Théo donne le nom du fichier, créer `googleXXXX.html` contenant `google-site-verification: googleXXXX.html`, puis `./deploy.sh`.
- Dossier pas à pas pour Théo (5 étapes, textes en anglais pour gmail.send) : page privée https://claude.ai/artifact/2AWe6uC4Wz98xc27m2PXck
- Attend : le nom du fichier Search Console, puis la vidéo et l'envoi de la demande par Théo.

### 16/11/2026 (nuit, fin) — plus d'écran "Google n'a pas validé cette application" pour le Drive
- Essai réel de Théo : le dossier coché "02 - GTP Invest" n'a rien montré (avec `drive.file`, Google ne donne pas le contenu d'un dossier coché), et "Autoriser la lecture des dossiers" (`drive.readonly`) a affiché l'écran rouge de Google. Ce bouton est **supprimé** : l'appli ne demande plus jamais d'accès large au Drive.
- À la place : carte "Google ne laisse pas l'appli ouvrir ce dossier tout seul" avec un bouton **Ouvrir « nom du dossier »** : le sélecteur Google s'ouvre directement dans ce dossier (`ouvrirPicker(..., parent)`), on touche les fichiers à garder, Sélectionner. Ces fichiers sont rangés sous le nom du dossier (dossier = logement marche).
- Reste un écran d'avertissement : **brancher Gmail** (`gmail.send` est un droit "sensible" pour Google) tant que l'appli n'est pas validée par Google (demande gratuite : domaine vérifié, texte de justification, courte vidéo).
- test43 24/24, test33 OK, test5 OK. En ligne.

### 16/11/2026 (nuit, suite) — Drive : cocher des dossiers entiers (demande de Théo après essai sur son téléphone)
- Le sélecteur Google marche en vrai chez Théo (sans clé d'API). Mais cocher fichier par fichier n'est pas pratique : on coche maintenant **des dossiers entiers, plusieurs d'un coup** (`choisirDossierDrive` → sélecteur en mode dossiers), et l'appli lit leur contenu et leurs sous-dossiers (`S.sci.driveDossiers`). Les fichiers un par un restent possibles (`choisirFichiersDrive`).
- **Revenir dessus** : liste "Ce que l'appli peut lire dans ton Drive" (`blocConnecte`, Docs › Dossiers connectés et Réglages › Google Drive) avec "+ Ajouter des dossiers", "+ Des fichiers" et "Retirer".
- Incertain chez Google : avec l'accès limité (`drive.file`), un dossier coché donne-t-il accès à son contenu ? Si Google ne montre rien, carte "Google ne montre pas l'intérieur de ce dossier" avec "Autoriser la lecture des dossiers" (`connecterDrive(true)`, droit `drive.readonly` ; l'appli ne lit toujours que les dossiers cochés). À observer au premier essai de Théo.
- "Dossiers et logements" (dossier = logement) revient avec les dossiers cochés.
- test43 22/22 (dossiers, sous-dossiers, alerte, liste, retirer, doublons), test33 OK, test5, 26, 44 OK. En ligne.

### 16/11/2026 (nuit) — plus aucun e-mail par l'appli, connexion Google, Drive par le sélecteur Google (session du compte principal, demande de Théo)
- **Plus aucun e-mail envoyé par un serveur commun (Brevo)**, sauf les codes de connexion de secours (voir plus bas). Chacun envoie depuis **son** Gmail branché (droit "envoyer" seulement) :
  - documents, quittances, relances : `peutEnvoyer()` exige un Gmail branché ; sans Gmail, l'aperçu propose Partager / Ouvrir ma messagerie / SMS / WhatsApp + "Déjà envoyé autrement", et un lien "branche ton Gmail". `envoyerViaServeur` supprimé ; RPC `envoyer_mail` fermée à tous (`supabase/sans_brevo.sql`).
  - résumé des loyers (1er et 5) et copie de sauvegarde du lundi : partent du Gmail de la personne, vers elle-même (fonctions `notifier` v4 et `sauvegarde` v5, helper `envoyerParGmail`). Sans Gmail : alerte sur le téléphone seulement / copie en pause.
  - signalements (bouton ?) : gardés dans la table ; alerte au Gmail et au téléphone de l'administrateur (`admin_destinataire()`, notifier `{signalement}`).
  - ⚠️ `notifier` et `sauvegarde` doivent rester en `verify_jwt=false` (appelées par les tâches planifiées) : `tests/deploy_fn.sh` le fait tout seul.
- **Connexion "Continuer avec Google"** (jeton d'identité Google vérifié par Supabase, `signInWithIdToken` + nonce ; fournisseur Google activé côté Supabase avec l'ID client). Le code par e-mail reste en lien de secours ("Pas de compte Google ?") : c'est le **seul** envoi restant via Brevo. Le retirer quand la connexion Google est confirmée.
- **Drive par le sélecteur officiel de Google** : droit `drive.file` au lieu de `drive.readonly` (plus d'audit de sécurité Google, plus d'écran "accès à tout le Drive"). L'appli ne connaît que les fichiers cochés (`S.sci.driveChoisis` : nom, type, lien). "Choisir mes documents" (Docs, Réglages) et "Ajouter un document › Choisir dans mon Google Drive" ouvrent le sélecteur (`ouvrirPicker`, `GOOGLE_PROJET` = 502656965437). Analyse et rangement automatique inchangés, sur les fichiers choisis. Fini : lecture des dossiers, "dossier = logement". Ancienne connexion (lecture de tout le Drive) signalée dans Réglages (Débrancher puis Connecter). Débrancher le Drive ou Gmail ne retire plus l'autorisation Google si l'autre est branché (sinon les deux sautaient).
- Tests : test43 réécrit (sélecteur simulé) 15/15, test33 adapté 14/14, test36 (dossiers) supprimé, test31 (envoi serveur fermé) OK, test44 15/15 ; test5, 22, 26, 29, 38 OK. 25 tests coupent le vrai bouton Google (injoignable depuis la machine de test). Espaces de test restés supprimés. En ligne.
- Pas vérifié en vrai (Google injoignable d'ici) : la connexion Google, le sélecteur Google, un envoi Gmail réel. Le sélecteur peut demander une clé d'API Google (`window.APP_GOOGLE_API_KEY`, pas encore posée) : à ajouter si Google la réclame.

### 16/11/2026 (soir) — loyers de Beauchamps, confidentialité (session du compte principal, demandes de Gaby et Théo)
- **Loyers faux corrigés dans la vraie base** (Gaby : "pas précis") : 41 Margottet – Fravelle **612 €** (au lieu de 500), 43 Steve **515 €** (au lieu de 510). Preuves : prorata du notaire (244,80 € = 612 × 12/30 ; 206 € = 515 × 12/30), bordereau CAF de janvier 2026 (612 €), quittance de février 2026 de Steve (515 €). Modifiés : `loyerHC`, l'avenant n° 1 (loyer gardé), `loyerRef` du 41, plan de Steve (dette 315 € au lieu de 310). Anciennes valeurs : 500 / 510 / 310. L'appli acceptait déjà les centimes (cases à 0,01 €).
- ⚠️ **Margottet – Fravelle** : la CAF verse l'allocation directement au bailleur (612 € en janvier, 594 € en décembre, à M. Loslier). Si la CAF n'a pas été prévenue du changement de propriétaire, elle paie encore l'ancien : c'est sans doute pourquoi novembre n'est pas arrivé.
- **Taxes foncières** : déjà par logement dans l'appli (Compta › Plus › Saisir une taxe foncière). Agon reste à parts égales et sans ordures ménagères : il faut le détail par local de l'avis 2026 (introuvable dans Gmail et Drive). Dès qu'il est saisi, "À faire" propose d'envoyer la demande à Antoine, Emma et Sofiane.
- **Gmail "envoi seulement"** : le mot de passe d'application (accès à toute la boîte) est remplacé par "Continuer avec Google" avec le seul droit `gmail.send` (même client Google que le Drive). Serveur : `supabase/gmail.sql` (colonne `mode`, `gmail_google_enregistrer`, `gmail_oublier`, clé dans le coffre `gmailg_<user>`, l'ancien mot de passe est effacé au passage, `gmail_brancher` n'est plus appelable), fonction `envoyer-gmail` v7 (envoi par l'API Gmail, actions config / brancher_google / debrancher ; l'ancien mot de passe marche encore le temps de rebrancher). Appli : écran Réglages › Envoi des e-mails, tâche "Rebrancher ton Gmail avec Google" pour les comptes à l'ancienne (Théo et Maxence).
- **Pennylane** : `banque_brancher` refuse désormais un jeton qui peut modifier la compta (scopes autres que `:readonly` et `exports:`). Testé avec le jeton actuel de GTP (refusé : il a des droits d'écriture ; celui déjà branché continue de marcher).
- **Page "Mentions légales et confidentialité"** : éditeur Théo Corbin (crbntheo@gmail.com), engagement de l'hébergeur à ne jamais consulter les données sauf demande, Gmail envoi seul, banque et Drive en lecture seule.
- Nouveau `tests/test44.js` (vraie base, Google simulé) 15/15 ; `tests/deploy_fn.sh <nom>` publie une fonction serveur. test5, test22 OK. En ligne.
- Page publique **https://gestion-locative-sci.pages.dev/confidentialite** (fabriquée par `build.py` depuis `pageLegal()`, exigée par Google pour publier l'appli Google) + section "Tes données Google" (utilisation limitée).
- Pas vérifié : un vrai branchement Google + envoi réel (il faut que Théo le fasse), et si l'API Gmail est activée dans le projet Google Cloud.

### 16/11/2026 (suite) — contrôle de confidentialité (session du compte principal)
- Le jeton d'administration Supabase avait été remplacé : nouveau jeton `sbp_fc39…` donné par Théo, rangé dans `.env` (et dans le secret réseau de l'environnement cloud). Les autres sessions doivent mettre à jour leur `.env`.
- Test « inconnu » (sans compte, puis compte test-b non invité) sur les 15 tables, les buckets et les fonctions : aucune donnée de GTP lisible, écriture refusée, `envoyer_mail` et `banque_actualiser` refusés. Côté serveur : 15 tables sur 15 avec RLS, buckets `photos` et `documents` privés, seules fonctions appelables sans compte : `est_membre`, `est_editeur`, `est_proprietaire` (renvoient faux sans compte).
- Nettoyé : 2 espaces de test « Nouveau venu » restés sur test-b (pense à supprimer les espaces de test à la fin des tests).

### 16/11/2026 — « Ajouter un document » : choisir dans Google Drive (session du compte principal, demande de Théo)
- Fenêtre « Ajouter un document » : bouton **📁 Choisir dans mon Google Drive** (propriétaire, Drive connecté) ; sinon lien « Connecte ton Drive ». Le choix sur le téléphone reste en dessous.
- Navigateur Drive (`choisirFichierDrive`) : dossiers choisis en premier (« tes documents »), Mon Drive, partagés avec moi, sous-dossiers (› / ← Retour), recherche par nom, plusieurs fichiers cochés, catégorie et locataire.
- `importerDepuisDrive` : chaque fichier est **copié** dans le bucket `documents` (les associés l'ouvrent sans accès au Drive) ; documents Google (Docs, Sheets) convertis en PDF ; si trop lourd (> 20 Mo) ou refusé par Drive, gardé en lien ; pas de doublon (`driveId`).
- Nouveau `tests/test43.js` (vraie base, comptes de test, Drive simulé) 12/12. test5 et test22 OK. En ligne.
- Pas vérifié : un vrai choix dans le Drive de Théo depuis son téléphone.

### 14/11/2026 (message 2) — Bloc 5 : prêts, rentabilité nette, avances des associés
- **Prêts** (nouvelle collection `prets`, ajoutée à `COLLS`, à `blank()` et à la copie de sauvegarde du lundi) : Compta › Emprunts › "+ Prêt" (banque, logement ou SCI, montant, taux, durée en mois, 1re échéance, assurance emprunteur par mois, différé en mois : partiel = intérêts seuls, total = intérêts ajoutés au prêt). `tableauPret` calcule le tableau (mensualités constantes, dernière échéance ajustée) ; la mensualité s'affiche pendant la saisie. Taux variable ou différé compliqué : "Importer le tableau de la banque (CSV)" (fichier ou copier-coller ; colonnes date, intérêts, capital/amortissement, assurance et capital restant dû si présentes ; nombres et dates à la française) qui remplace le calcul. Vue du tableau par année (intérêts, capital, assurance, reste dû).
- **Ventilation** (`propositionsVentilation`, `ventilerEcheances`) : une dépense "Échéance de prêt (à ventiler)" OU une dépense "Intérêts d'emprunt" qui est en fait une échéance complète, dont le montant correspond (à 1 € près, à 12 jours près) à une échéance du tableau, est **proposée** ; fenêtre avec aperçu (intérêts, capital, assurance, écart d'arrondi), cases à décocher, "Oui, ventiler les N". Chaque échéance devient 3 dépenses (`pretId`, `ventileDe`, même `banqueTx`, donc pas reproposée par la banque). Rien sans validation.
- **Compta et 2072** : quand des prêts sont saisis, les intérêts de l'année viennent des tableaux (`interetsTableaux`), et les dépenses d'intérêts déjà couvertes (ventilées ou échéance complète reconnue) ne sont pas comptées deux fois. Note dans l'aide à la 2072.
- ⚠️ À noter pour GTP : 8 dépenses "ECH PRET INT" d'environ 1 540 € sont classées en intérêts. Si Théo saisit son prêt et que ce sont des échéances complètes, l'appli les proposera à la ventilation (et le résultat de -16 506 € changera).
- **Fiche logement** : "Rentabilité nette" et "Cash-flow" (`rentaNette`) à côté de la rentabilité brute, avec "Pourquoi ? Comment c'est calculé" (loyers HC sur 12 mois − charges non récupérables des 12 derniers mois − taxe foncière sans les ordures ménagères − assurances propriétaire et loyers impayés − intérêts et assurance de prêt des 12 prochains mois d'après le tableau, sinon des dépenses) ÷ prix d'achat ; cash-flow = (loyers − charges − taxe − assurances) ÷ 12 − mensualité complète.
- **Avances des associés** (SCI seulement) : Compta › Plus › "Un associé a payé de sa poche" (qui, combien, quand, pour quoi, catégorie, logement) : la dépense compte pour la SCI (`avancePar`) ; section "Avances des associés" : "La SCI lui doit X €" par associé, bouton "Remboursé" (date, `rembourseLe`). Masqué en nom propre.
- Corrigé : bouton "Annuler" du message illisible en mode sombre automatique (thème du téléphone).
- Nouveau `tests/test42.js` (mode local, clair et sombre) 40/40 : 100 000 € à 3 % sur 20 ans = 554,60 €/mois, différé, saisie, CSV, ventilation, intérêts en compta et 2072, rentabilité nette et cash-flow recalculés à la main, avances. test5, test17, test23, test29, test30 49/49, test38 OK. En ligne.
- Rien n'a été modifié dans les données réelles de GTP INVEST.

### 14/11/2026 (message 2) — Bloc 6 : espace locataire (pas codé, à décider)
Ce que ça apporte : chaque locataire a son accès (lien + code par e-mail, comme l'appli) pour voir ses quittances, son bail, ses avis d'échéance, et signaler un problème avec photo (fuite, panne). Le propriétaire reçoit la demande dans À faire.
Ce que ça demande :
- **Comptes** : les locataires se connectent avec le même système (code à 6 chiffres par e-mail, Supabase Auth). Nouveau rôle `locataire` dans `membres`, lié à un bail (`bail_id`), invitation depuis la fiche du locataire (aperçu + "Oui, envoyer").
- **Sécurité Supabase (le plus important)** : aujourd'hui un membre voit TOUT l'espace (table `docs` générique). Un locataire ne doit voir que SES lignes. Il faut donc des règles d'accès (RLS) nouvelles : soit une vue/fonction serveur `espace_locataire()` qui renvoie seulement son bail, ses quittances, ses paiements et les documents marqués "visibles par le locataire" ; soit des tables séparées. Les documents (bucket `documents`) : URL signées générées côté serveur, seulement pour ses fichiers. Aucun accès aux autres locataires, à la compta, à la banque, aux associés.
- **Signalements avec photo** : table `demandes` (bail, texte, photos dans un bucket `demandes`, statut), RLS : le locataire écrit et lit les siennes, les membres de l'espace lisent tout ; alerte (notification + À faire) chez le propriétaire.
- **Écrans** : une petite appli à part (mêmes fichiers, mode "locataire") : Mes quittances, Mon bail, Signaler un problème, Mes demandes.
- **Tests** : comptes de test locataire A et B, vérifier qu'aucun ne voit l'autre ni la compta (comme test9 et test31).
- **Temps estimé** : 3 à 4 sessions (1 pour la sécurité et les fonctions serveur, 1 à 2 pour les écrans, 1 pour les tests d'isolement et le passage en ligne). Aucun service payant à ouvrir. À faire seulement si Théo veut l'ouvrir à ses locataires.

### 14/11/2026 (message 2) — Bloc 4 : déclaration d'occupation (GMBI)
- **Sources vérifiées** :
  - [impots.gouv.fr, la déclaration d'occupation](https://www.impots.gouv.fr/particulier/la-declaration-doccupation) : avant le 1er juillet, déclarer les changements d'occupation survenus entre le 2 janvier de l'année d'avant et le 1er janvier, dans "Gérer mes biens immobiliers".
  - [FAQ officielle GMBI (PDF impots.gouv)](https://www.impots.gouv.fr/sites/default/files/media/1_metier/1_particulier/EV/5_patrimoine_logement/560_travaux_habitation/faq_gmbi.pdf) : amende de 150 € par local (article 1770 terdecies du CGI), même amende en cas d'omission ou d'inexactitude ; une personne morale (SCI) adhère au service GMBI par son espace professionnel.
  - Espaces vérifiés : cfspro.impots.gouv.fr (professionnel), cfspart.impots.gouv.fr (particulier).
- **Tâche** (`tacheGmbi`, `changementsOccupation`) : à partir du 1er juin, "Déclarer les changements d'occupants avant le 1er juillet", avec la liste calculée (arrivées, départs y compris anciens locataires de l'historique, logement vide au 1er janvier après un départ) ; lien vers l'espace professionnel (SCI) ou particulier (`estPerso()`). Après le 1er juillet : "en retard", urgente (jusqu'à la fin de l'année). "C'est fait" (clé `gmbi-<année>`). Aucune tâche s'il n'y a eu aucun changement.
- Lexique ("gmbi") et "Pourquoi ?" (amende 150 € par logement).
- Nouveau `tests/test41.js` (mode local, dates simulées 20/05, 10/06, 05/07/2027) 13/13. test5, test30 49/49. En ligne.
- Données GTP actuelles : aucun changement entre le 2/01/2025 et le 1/01/2026 dans l'appli, donc pas de tâche pour 2026 ; la 1re tâche viendra le 1er juin 2027 (arrivées d'Antoine, Emma, Sofiane en 2026).

### 14/11/2026 (message 2) — Bloc 3 : DPE électrique
- **Sources vérifiées** :
  - [INC, inc-conso.fr](https://www.inc-conso.fr/content/1er-janvier-2026-abaissement-du-coefficient-de-conversion-de-lelectricite-des-dpe) : coefficient de l'électricité 1,9 depuis le 1er janvier 2026 (avant 2,3) ; attestation pour les DPE établis du 1er juillet 2021 au 31 décembre 2025, à télécharger sur l'Observatoire DPE-Audit de l'ADEME (observatoire-dpe-audit.ademe.fr/accueil).
  - [ecologie.gouv.fr](https://www.ecologie.gouv.fr/presse/dpe-audits-energetiques-publication-larrete-abaissant-facteur-conversion-lelectricite-17-1er) : 1,7 au 1er janvier 2027 (arrêté publié au Journal officiel le 31/08/2026) ; à partir de cette date, mise à jour gratuite et immédiate des DPE faits jusqu'au 31/12/2026, sans nouvelle visite.
  - [service-public.fr F1311](https://www.service-public.gouv.fr/particuliers/vosdroits/F1311) : révision interdite pour les logements F et G (baux signés, renouvelés ou reconduits depuis le 24 août 2022, métropole) ; une révision se demande dans l'année qui suit la date de révision, sinon elle est perdue ; pas d'effet rétroactif.
  - [service-public.fr F2042](https://www.service-public.gouv.fr/particuliers/vosdroits/F2042) : G exclu de la location depuis 2025, F à partir de 2028, E à partir de 2034.
  - Le site de l'ADEME (observatoire) bloque la lecture automatique : je n'ai pas pu lire sa page directement, seulement les pages officielles ci-dessus qui y renvoient.
- **Fiche logement** : champ "Numéro du DPE (13 caractères)" (`dpeNumero`, mis en majuscules, refusé s'il ne fait pas 13 caractères ; déjà rempli par "Retrouver le DPE").
- **Tâche** "Ton DPE peut s'améliorer gratuitement" (`tacheDpeElec`) : chauffage électrique ou pompe à chaleur, classe E, F ou G, DPE fait depuis le 1er juillet 2021 (date du DPE, sinon validité moins 10 ans). DPE de juillet 2021 à fin 2025 : à faire maintenant (1,9) ; DPE de 2026 : prévenu pour le 1er janvier 2027 (1,7) ; à partir de 2027 : nouvelle tâche pour tous les DPE d'avant 2027. Boutons "Copier le numéro" (ou "Noter le numéro" s'il manque) et "Ouvrir l'Observatoire". "C'est fait", et "Pourquoi ?" ajouté.
- **F ou G vers E ou mieux** (fiche du logement ou "Retrouver le DPE") : fenêtre "La révision de loyer est de nouveau possible" par locataire (montant si l'indice est connu, bouton Réviser) ; rappel : pas de rattrapage des mois passés, à demander dans l'année. L'écran de révision refusait déjà une date passée ; `revInfo` limitait déjà à un an après la date anniversaire.
- Nouveau `tests/test40.js` (mode local) 18/18. test5, test30 49/49 OK. En ligne.

### 14/11/2026 (message 2) — Bloc 2 : ne rien perdre
- **File des modifications sur l'appareil** (`ecrireSupabase`, `viderFile`, `appliquerFile`) : chaque modification est d'abord notée dans `localStorage gestion-sci-file-<espace>`, puis envoyée ; elle n'en sort que quand le serveur l'a reçue (et pas si elle a été remodifiée entre-temps). Avant : en cas d'échec, l'appli oubliait la modification (elle était perdue si on fermait l'appli). Renvoi : retour du réseau (`online`), retour dans l'appli (`visibilitychange`), ouverture de l'espace. À l'ouverture (copie de l'appareil ou chargement en ligne), les modifs en attente passent par-dessus les données en ligne, et le temps réel ne les écrase pas. Badge "⏳ N modifs en attente" à la place de "Synchronisé". Se déconnecter avec des modifs en attente : avertissement (elles seraient perdues).
- `tests/test32.js` complété : modif hors réseau gardée dans la file + badge, appli rouverte sans réseau (modif là), rouverte avec réseau (pas écrasée par la version en ligne, partie toute seule, file vide), retour du réseau sans recharger (événement online). 16/16.
- **Supabase** : l'API ne donne pas l'offre (accès refusé à l'organisation), mais la liste des sauvegardes est vide et la sauvegarde continue (PITR) n'est pas activée : c'est l'offre gratuite. D'après la doc officielle (supabase.com/docs/guides/platform/backups), les sauvegardes quotidiennes sont réservées aux offres Pro (7 jours), Team (14), Enterprise (30) ; l'offre gratuite n'en a pas. Base : 14 Mo, données de GTP : 70 ko.
- **Copie chaque semaine par e-mail** (Réglages › Sauvegarde et import, propriétaire seulement) : `supabase/sauvegarde.sql` appliqué (table `sauvegarde_hebdo`, RPC `sauvegarde_activer` réservée au propriétaire, tâche `sauvegarde` chaque lundi 6 h UTC) ; fonction `sauvegarde` (sans JWT ; tâche protégée par la clé `x-cle-cron` des notifications ; appel direct = propriétaire connecté vérifié). Même contenu que `exportJSON`. Avant d'activer ou d'envoyer : aperçu (adresse, taille, nombre de logements, locataires, documents) puis "Oui, activer" / "Oui, envoyer". **Brevo refuse les pièces jointes .json** (doc officielle, liste des extensions) : solution la plus simple, le fichier part en `.json.txt` (même JSON), et "Ouvrir une sauvegarde" accepte maintenant le `.txt`.
- Nouveau `tests/test39.js` (vraie base, comptes de test) 11/11 : aperçu, activer, arrêter, refus pour un autre compte. **Aucun e-mail envoyé pendant les tests** (aperçu seulement). test5, test30 49/49, test31 OK. En ligne.
- Pas vérifié : un vrai envoi (Théo : Réglages › Sauvegarde et import › M'envoyer une copie chaque semaine, case "maintenant" cochée), et l'ouverture du `.txt` reçu.

### 14/11/2026 (message 2) — Bloc 1 : quittances du mois en un geste
- Accueil et À faire : dès 2 quittances, bouton "Envoyer les N quittances" (bandeau en haut de À faire).
- Une seule fenêtre "Quittances à envoyer (N)" : une ligne par locataire et par mois (montant, logement), case à décocher, adresse e-mail modifiable, bouton "Voir" pour l'aperçu de chaque quittance ; un seul bouton "Oui, envoyer les N" (le nombre suit les coches). "⚠️ Un e-mail envoyé ne peut pas être annulé."
- Respecte "Pas besoin" (`qno-`) et `sansQuittance` (via `qAFaire`). Sans e-mail : listés à part avec "Télécharger le PDF".
- Une adresse corrigée dans la fenêtre est enregistrée sur la fiche du locataire, seulement si elle a vraiment été modifiée (défaut trouvé en test : quand un locataire avait 2 mois dans la liste, la 2e ligne remettait l'ancienne adresse). Chaque quittance part à l'adresse affichée sur sa ligne.
- Nouveau `tests/test38.js` (mode local, envoi simulé, clair et sombre) 24/24. test5, test22 (aucun envoi sans validation), test25, test30 49/49 OK. En ligne.

### 14/11/2026 (suite) — Partie 2 : intégrations (demande de Théo)
**A. Gratuites, codées et en ligne** (toujours en proposition : rien n'est rempli sans validation). Vérifiées avant de coder : service public, gratuit, sans clé, appelable depuis le téléphone (en-tête CORS `*` contrôlé).
- **Adresse (Géoplateforme IGN)** `https://data.geopf.fr/geocodage/search` (limite : 50 requêtes/s par adresse IP). Formulaire du logement : en tapant l'adresse, l'appli propose les adresses ; un choix remplit rue, code postal, ville et garde `banId`, `lat`, `lon` (oubliés si on retape l'adresse). Rien n'est enregistré avant "Enregistrer".
- **DPE (ADEME)** jeu "DPE Logements existants (depuis juillet 2021)", Licence Ouverte, `data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines`. Fiche logement › "Retrouver / Vérifier le DPE" : cherche par identifiant d'adresse (`identifiant_ban`), ou par numéro de DPE (13 caractères). Plusieurs DPE à la même adresse (un par logement de l'immeuble) : liste à choisir (classe énergie et climat, surface, complément, date, validité, expiré signalé), triée par surface la plus proche. "Utiliser ce DPE" note `dpe`, `dpeGes`, `dpeValidite`, `dpeDate`, `dpeNumero`.
- **Risques (Géorisques)** API v1 `www.georisques.gouv.fr/api/v1/resultats_rapport_risque?latlon=` (sans clé). Fiche logement › "État des risques" : liste des risques naturels et technologiques présents, lien vers le rapport complet, et bouton vers l'**ERP officiel** sur `errial.georisques.gouv.fr` (gratuit, à joindre au bail, moins de 6 mois). Le résumé n'est rangé dans les documents du logement que si on le demande ("vérifiés le …" sur la fiche). L'appli ne fabrique pas l'ERP officiel elle-même : seul le formulaire de l'État fait foi.
- Corrigé en testant : listes à choisir (DPE, et aussi dossiers Drive) dont les lignes se tassaient et se chevauchaient quand il y en a beaucoup.
- Nouveau `tests/test37.js` (mode local, vrais appels aux services publics avec une adresse publique neutre, clair et sombre) 24/24. Aucune donnée de GTP envoyée.

**B. Avec un compte à ouvrir par Théo : PAS codé.** Prix vérifiés sur les sites officiels le 14/11/2026 (HT).
1. **Yousign (devenu "Youtrust")** : signature en ligne des baux, avenants, états des lieux, sans imprimer ; l'appli saurait quand c'est signé et rangerait le PDF signé.
   - Prix : appli seule dès 9 €/mois (10 signatures/mois) ; pour la brancher à l'appli il faut l'offre **API** : Plus 104 €/mois ou Pro 129 €/mois, 500 signatures/an, engagement 12 mois. Espace de test (sandbox) gratuit, sans carte bancaire (durée annoncée : 40 jours).
   - Théo doit : créer un compte sandbox sur youtrust.com (Développeurs › "Créer un compte sandbox"), puis la clé API dans l'espace développeur ; plus tard l'offre API payante.
   - Code : par une fonction Supabase (clé secrète, retour "signé" par webhook). Environ 1 à 2 sessions.
2. **GoCardless** : prélèvement automatique des loyers (le locataire signe un mandat en ligne une fois, le loyer est prélevé tout seul, l'appli sait aussitôt, quittance prête, alerte si rejet). Plus besoin de surveiller la banque pour les loyers.
   - Prix (page tarifs France) : 1 % + 0,20 € par prélèvement, plafonné à 2 € (offre Standard), pas de frais de mise en place ni d'abonnement ; nom de la SCI sur les relevés en option 50 €/mois. Pour un loyer de 500 € : 2 €.
   - Théo doit : créer un compte GoCardless au nom de la SCI (Kbis, IBAN, pièce d'identité du gérant), puis un jeton d'accès (Développeurs › Créer un jeton) ; un compte sandbox gratuit pour l'essai.
   - Code : fonction Supabase + webhooks (mandats, paiements, rejets). Environ 2 sessions.
3. **Bridge ou Powens** : lire n'importe quel compte bancaire (toutes les banques françaises) sans Pennylane.
   - Prix : **aucun tarif public** chez l'un comme chez l'autre, devis commercial obligatoire. Espace de test : Bridge a une "Demo Bank" de test, Powens un bac à sable en libre-service.
   - Théo doit : demander un devis (bridgeapi.io ou powens.com), créer le compte développeur, récupérer l'identifiant et le secret client.
   - Code : fonction Supabase (secret), même rangement que Pennylane aujourd'hui. Environ 2 sessions. À comparer avec l'import du relevé (gratuit) et Pennylane (déjà branché).
4. **Stripe** : offre payante de l'appli (abonnement mensuel pour d'autres propriétaires).
   - Prix : 1,5 % + 0,25 € par paiement par carte européenne ; prélèvement SEPA 0,35 € ; abonnements (Stripe Billing) 0,7 % du montant ; pas de frais mensuels.
   - Théo doit : créer un compte Stripe (entreprise, IBAN), activer les paiements, récupérer la clé secrète et la clé publique (Développeurs › Clés API), décider du prix et de ce qui est payant. Et remplir le nom de l'éditeur dans les mentions légales avant toute vente.
   - Code : Stripe Checkout + webhook dans une fonction Supabase + blocage des fonctions payantes. Environ 2 à 3 sessions.

### 14/11/2026 — Drive partie 1 : plusieurs dossiers, dossier = logement, rangement automatique (demande de Théo)
- **Choix des dossiers** (`choisirDossierDrive`) : on coche plusieurs dossiers (Mon Drive + Partagé avec moi), on peut descendre dans un sous-dossier (› puis ← Retour), les coches restent. Enregistré dans `S.sci.driveDossiers` [{id, nom}] ; `S.sci.driveId` = le 1er (compatibilité, et un lien collé à la main remplace la liste). `indexerDriveG` lit tous les dossiers choisis et leurs sous-dossiers sans doublon ; chaque fichier garde ses dossiers (`ancetres`).
- **Avant l'écran Google** : "Google va dire que l'appli peut voir tout ton Drive. En vrai, elle ne lira que les dossiers que tu choisis juste après." `texteDrive()` et la page confidentialité mis à jour. Droit Google inchangé : `drive.readonly`.
- **Dossier = logement** : Docs › "Dossiers et logements" (liste repliée, un choix "Ce dossier =" par dossier) ; `S.sci.driveLogements` {dossierId: bienId}. `deviner()` prend le logement du dossier relié le plus proche (dossier ou sous-dossier), avant toute devinette par le nom ; le type vient toujours de `REGLES_DOCS`.
- **Rangement automatique** (`rangerAuto`, `lectureDriveFond`) : seulement le propriétaire, Drive connecté. Déclencheurs : dossiers choisis, dossier relié, logement ou locataire créé ou modifié, ouverture de l'appli (lecture en fond, 1 fois par 24 h au plus par appareil, `localStorage gestion-drive-lu-<espace>`). Range seul les documents sûrs (type trouvé ET logement trouvé sans égalité, ou par dossier relié) ; les autres restent en propositions. Chaque document : `auto: true` + `lot` ; `S.sci.driveLots` garde les 10 derniers. Message "N documents rangés automatiquement · Voir · Annuler" ; Docs › "Derniers rangements automatiques" avec Annuler. Annuler retire tout le lot et marque ces fichiers `drv-noauto-` (plus jamais rangés tout seuls, mais toujours proposés). Toujours `dejaLies`, `dejaTitres`, `drv-ign-`.
- **Bandeau** sur l'accueil si le Drive s'est déconnecté (pas si on l'a débranché soi-même : `S.sci.driveDebranche`).
- **Tests** : nouveau `tests/test36.js` (vraie base, compte de test, Google simulé) 22/22 : plusieurs dossiers, sous-dossier + retour, dossiers lus sans "Photos vacances", 4 rangés auto, document ignoré non rangé, message Voir/Annuler, aucun doublon en relançant, dossier relié -> facture d'un sous-dossier rangée, Annuler retire le lot et ne le range plus tout seul (reste proposé), renommer un logement relance, membre non propriétaire : rien, bandeau. Rejoué en sombre : OK (corrigé : bandeau coupé en colonnes, boutons du message peu lisibles en sombre). test33 adapté (cases à cocher, rangement auto) OK ; test5 OK ; test30 49/49.
- **Copie locale des vraies données GTP INVEST** (rien en ligne) : liste du Drive reconstruite à partir des 151 documents déjà rangés (mêmes identifiants Google, mêmes noms) -> 0 rangé une 2e fois, 0 proposition. Pas fait avec la vraie liste du Drive de Théo (je n'ai pas lu son Drive).
- En ligne. Pas vérifié : sur ton téléphone avec ton vrai Drive (choisir les dossiers, relier, rangement auto).

### 14/11/2026 (suite 5) — tous les téléphones + Pennylane en libre-service (demande de Théo)
- **Tous les téléphones** : contrôle automatique de 11 pages et 7 fenêtres sur 5 tailles (320×568 vieil iPhone SE, 360×740 Android, 375×667 iPhone SE, 430×932 iPhone Pro Max, 844×390 paysage), rubriques ouvertes. Corrigé : menu "Plus" qui pouvait sortir à droite (aligné à droite), boutons d'aide des Réglages trop serrés, gros montants qui sortaient des cartes (taille qui s'adapte), barre des documents (quittance) coupée en 320, textes de boutons longs qui débordaient (passent à la ligne sous 420 px), bulles "?" avec une zone de toucher plus grande. Plus aucun débordement.
- **Pennylane pour n'importe qui** (vérifié dans la doc Pennylane : offre Essentiel ou plus, onglet Développeurs visible pour dirigeant ou comptable, droits `bank_accounts:readonly` et `transactions:readonly`, expiration au choix) : assistant "Brancher ta banque" avec 2 chemins. "J'ai accès à Pennylane" = 5 étapes + coller le jeton. "C'est mon comptable" = message prêt (modifiable) à copier, envoyer par e-mail (ouvre ta messagerie, rien ne part tout seul) ou SMS/WhatsApp, puis coller le jeton reçu. Nouvelle rubrique Réglages › Banque.
- **Serveur** (`supabase/banque2.sql`, appliqué) : brancher/débrancher la banque réservé au propriétaire de l'espace (avant : n'importe quel membre, même en lecture seule) ; le jeton est vérifié (format, accepté par Pennylane, droit de lire comptes ET opérations) avec des messages clairs ; synchro horaire : messages clairs si le jeton expire (401) ou manque de droits (403). Synchro GTP relancée après : OK, 200 opérations.
- Nouveau `tests/test35.js` (comptes de test, faux jetons, rien envoyé) 12/12. test5, 29, 30 (49/49), 33, 34 OK. En ligne, version 07fd120.
- Pas vérifié : avec un vrai jeton Pennylane d'une autre société ; sur un vrai téléphone.

### 14/11/2026 (suite 4) — "Mettre à jour l'appli" (demande de Théo)
- **Version** : `build.py` calcule un numéro stable (7 caractères, d'après index.html + build.py) et une date gardée tant que rien ne change ; posés dans `window.APP_VERSION` et dans `dist/version.json` (jamais en cache : en-tête `no-store`, ignoré par le service worker). Le service worker prend ce numéro (avant : un nombre au hasard à chaque fabrication).
- **Réglages › Outils › Mettre à jour l'appli** : version actuelle, "Chercher une mise à jour" (compare avec `version.json` en ligne, puis demande au téléphone de télécharger), "Mettre à jour maintenant" (recharge ; si le téléchargement n'est pas fini, attend jusqu'à 10 s).
- **Bandeau "🆕 Nouvelle version prête · Mettre à jour"** : dès que la nouvelle version est installée (événement `maj-prete` envoyé par le petit script de build.py), collé en haut de toutes les pages. La mise à jour automatique quand on quitte l'appli reste en place.
- Nouveau `tests/test34.js` (vraie appli avec service worker sur un serveur local, compte de test, "fausse" version 2 publiée) : 11/11 OK. test5, test32 (9/9), test33 OK. En ligne, version 1448642.
- Pas vérifié sur ton téléphone. Comme l'appli installée a encore l'ancienne version (sans cette rubrique), elle doit d'abord se mettre à jour une fois toute seule (quitter puis rouvrir l'appli).

### 14/11/2026 (suite 3) — grand ménage de l'affichage (demande de Théo : "encore trop brouillon")
Constat sur téléphone avec les vraies données : tout s'affichait en grosses fiches avec étiquettes (À PAYER LE, LOYER HC…). Compta faisait 20 100 px de haut, Loyers 2 060, Biens 2 560.
- **Listes compactes** (`.lr-list`, `ligneLoyer`, `sousTitreLoyer`, `actionsCourtes`) : une ligne par élément, montant et statut à droite, boutons seulement quand il y a quelque chose à faire. Loyers (en retard d'abord, total en bas), Biens (logement, locataire, loyer, statut ; touche = fiche), Compta (par logement : résultat + loyers/dépenses ; dépenses avec icône, libellé de banque nettoyé `libelleLisible`, 12 dernières + "Voir les autres"), mois par mois de la fiche locataire (6 derniers + "Voir les mois d'avant").
- **Menus "Plus"** (`menuPlus`) : fiche locataire = Documents, Modifier, Plus (bail, révision, avenant, départ) ; Compta = + Dépense (et Importer si pas de banque), Plus (Excel, FEC, Bilan, Régulariser).
- **Fiche locataire** : en haut seulement Loyer et Doit ; "Infos du bail" et "Historique" repliés ; parcours d'arrivée replié en une ligne après le 1er mois.
- **Accueil** : locataires qui ont besoin d'une action en premier ; ceux à jour tiennent sur une ligne (plus de bouton "Rien à faire").
- Compta sans banque : le tuto du relevé est replié en une ligne.
- Résultat : Compta 3 600 px, Loyers 970, Biens 850, fiche locataire 2 600 (au lieu de 3 770).
- Tests : test5, test22, test25, test26, test29 (adapté au menu Plus), test30 49/49, test33 OK ; test15 identique à avant ; perf < 0,04 s par page. Clair et sombre vérifiés. En ligne. Pas vérifié sur ton téléphone.

### 14/11/2026 (suite 2) — Tom Dogon rangé dans l'historique (accord de Théo)
- Vraies données GTP INVEST : ancien locataire "Tom Dogon" ajouté au logement Agon · RDC droite (`anciens`, id `anc-tom-dogon`, dates inconnues), et le document "Ancien bail – Tom Dogon" rattaché à lui (`ancienId`). Il n'apparaît plus dans les documents du logement ni d'Antoine.
- Vérifié sur une copie locale des vraies données (390 × 844) : Tom dans "Historique du logement" avec 1 document. Pas vérifié depuis l'appli connectée (rouvrir l'appli si elle était ouverte).
- Reste : Julie Sergent et Lilou Douillard (logement à choisir par Théo), dates de Tom si connues (bouton Modifier).

### 14/11/2026 (suite) — historique des logements et Drive réservé au propriétaire (demande de Théo)
- Théo a connecté son Drive (crbntheo@gmail.com) et rangé 72 documents (79 → 151).
- **Historique du logement** (fiche logement, à la place de "Locataires") : locataire en place, locataires partis, et **anciens locataires d'avant l'appli** (`bien.anciens` : nom, arrivé, parti, notes). Aucun loyer calculé pour eux. Leurs documents ont `ancienId` : ils sont à part (page `#docs-<bien>~-1~~<ancienId>`), plus mélangés aux documents du logement ni du locataire actuel. "+ Ancien locataire" : en tapant le nom, l'appli coche les documents du logement qui le mentionnent (bail, EDL, pièces). "Concerne" d'un nouveau document propose aussi les anciens.
- **Drive** : un bail trouvé au nom d'un inconnu (y compris "Ancien bail – X") propose "Ranger dans l'historique" (choix du logement).
- **Drive réservé au propriétaire de l'espace** : seul le propriétaire (rôle `proprietaire`, ici Théo) connecte le Drive, choisit le dossier et range les propositions. Gabriel et Pierre (membres) voient "Le Drive est géré par …" dans Docs et Réglages, sans bouton. Contrôle fait dans l'appli (pas de blocage côté base : un membre peut toujours ajouter un document à la main depuis une fiche).
- Pas fait : Tom Dogon, Julie Sergent, Lilou Douillard ne sont pas encore créés dans les vraies données (Théo le fait dans l'appli ; Tom = Agon RDC droite, doc "Ancien bail – Tom Dogon" déjà là).
- Tests : test33 16/16 (dont droits d'un associé), test5 OK, test30 49/49. Essai sur une copie locale des vraies données (Tom dans Agon RDC droite) OK. En ligne.

### 14/11/2026 — Google Drive branché dans l'appli installée (demande de Théo, pour lui et ses potes)
- **Serveur** : `supabase/drive.sql` appliqué (table `drive_comptes`, clé de renouvellement Google dans le coffre `drive_<user>`, fonctions réservées au serveur) ; fonction `drive` déployée (actions config, brancher, jeton, debrancher ; vérifie la connexion). Secrets attendus : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (pas encore posés : il faut le projet Google Cloud de Théo).
- **Appli** : "Connecter mon Google Drive" (onglet Docs et Réglages › Google Drive) avec l'explication de ce que la connexion permet et ne permet pas (lecture seule, rien modifier, rien partager, pas de copie, associés). Connexion Google en fenêtre (GIS, code envoyé au serveur) : elle reste branchée, l'appli redemande un jeton d'1 h au serveur quand il faut. Choix du dossier (Mon Drive + Partagé avec moi), lecture du dossier et sous-dossiers, puis le "cerveau" `analyserDrive()` propose les rangements et ce qu'il faut compléter (validation avant rangement). Débrancher = révoque l'accès chez Google. Confidentialité mise à jour.
- Nouveau `tests/test33.js` (vraie base, compte de test, Google simulé) : 11/11 OK. test5 OK. En ligne.
- Projet Google Cloud créé par Théo le 13/11 : `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` posés dans les secrets Supabase et dans `.env` ; Google les reconnaît, la fonction `drive` répond (config prête).
- Pas vérifié : connexion avec un vrai compte Google (à faire par Théo dans l'appli, Docs › Connecter mon Google Drive).

### 13/11/2026 (nuit) — Réglages simplifiés (demande de Théo)
- Page Réglages refaite en rubriques repliées, une ligne chacune avec un petit résumé (on touche pour ouvrir) : "Ton compte" (La SCI, Membres, Envoi des e-mails, Notifications, Appli sur le téléphone), "Outils" (Agenda, Indice des loyers, Sauvegarde et import, Rappels), puis "Zone sensible". Rien n'a été retiré : le contenu de chaque rubrique est le même qu'avant.
- En haut : 3 petits boutons sur une ligne : Aide, Un problème, Une idée.
- Les boutons qui menaient aux réglages (guide, "Brancher Gmail", "Inviter", "Voir le tuto", "Remplir", Drive, Notifications) ouvrent directement la bonne rubrique (`reglage(id)`).
- Tests : test5, test26, test30 (49/49), test31 (10/10, comptes de test) OK. Vérifié en 390 × 844 clair et sombre. En ligne (vérifié sur gestion-locative-sci.pages.dev). Pas vérifié sur ton téléphone connecté.

### 13/11/2026 (soir, suite) — roue crantée et "Proposer une idée" (demande de Théo)
- Bouton des réglages en haut à droite : roue crantée à la place des curseurs.
- Réglages : à côté de "🐞 Signaler un problème", nouveau bouton "💡 Proposer une idée" qui ouvre la même fenêtre avec "Une idée" déjà choisi et un exemple d'idée. Le bouton "?" flottant ouvre toujours sur "Ça ne marche pas".
- Les fenêtres ne mettent plus le curseur sur un choix à cocher (il va dans la première case à remplir).
- Tests : test5 OK, test28 OK (envoi simulé, rien n'est parti). En ligne (vérifié sur gestion-locative-sci.pages.dev). Pas vérifié sur ton téléphone.
- Théo trouve qu'il y a beaucoup de choses dans les réglages ("pourquoi pas") : rien changé, piste si besoin de simplifier plus tard.

### 13/11/2026 (soir) — plus clair : états des lieux, quittances "Pas besoin", page À faire (demande de Théo)
- **États des lieux** (fiche locataire) : un état des lieux déjà rangé en PDF dans les documents, ou une date d'entrée notée, compte comme fait. L'appli ne redemande plus l'entrée (cas de Steve et Margottet) : elle affiche "Entrée du …" avec "Ouvrir". La sortie n'est proposée que si un départ est noté ; sinon "se fera le jour du départ". Pareil sur la fiche logement et dans le bouton +.
- **Quittances** : bouton "Pas besoin" partout où une quittance est demandée (accueil, À faire, carte du locataire, Faire le point). Le loyer reste payé, la quittance ne revient plus (clé `qno-<bail>|<mois>` dans `S.faits`, avec Annuler). Nouvelle case dans la fiche locataire : "Il n'a pas besoin de quittance chaque mois" (`sansQuittance`).
- **Page À faire** : "À surveiller" replié par défaut (rien d'urgent) ; texte de l'assurance habitation raccourci (le détail reste dans "Pourquoi ?"). Accueil : sur téléphone, les boutons passent sous le texte quand ils sont longs.
- **Drive** : documents rangés vérifiés (79, tous avec un lien ; les doublons sont voulus : même PDF pour bail + état des lieux, actes partagés entre logements). Rien à nettoyer. La connexion Google Drive dans l'appli installée n'existe pas encore dans le code (aucune connexion Google trouvée, ni ici ni dans les autres projets) : toujours bloquée sur les 3 infos Google (voir "À faire").
- Aucune donnée réelle modifiée (contrôles faits sur une copie locale des vraies données, en 390 × 844 clair et sombre). Tests : test5 OK. En ligne (vérifié sur gestion-locative-sci.pages.dev).
- Pas vérifié : sur ton vrai téléphone connecté.

### 13/11/2026 — optimisation de la vitesse (demande de Théo : "optimiser de ouf")
- **Calculs** : les loyers étaient recalculés des milliers de fois par écran (chaque mois relisait tous les paiements, et le suivi d'étalement relançait tout le calcul). Ajouté une mémoire de calcul pendant chaque affichage (`MEMO`, `indexBail`, `echeancesBail`/`planEtat` mémorisés, vidée à chaque `save()`), et des formats de dates préparés une fois (`F_D`, `F_M`, `cache1` pour `addM`, `dim`, `fm`). Avec 28 locataires sur 10 ans (3 640 paiements, 905 dépenses) : avant, l'appli restait bloquée plusieurs minutes ; maintenant chaque page s'affiche en moins de 0,04 s (`tests/perf.js`).
- **À faire** : au-delà de 60 tâches dans un groupe, on en montre 40 et un bouton "Voir les N autres".
- **Associés** : plusieurs changements reçus d'un coup ne redessinent l'écran qu'une fois (`remoteChanged` regroupé sur 60 ms).
- **Ouverture instantanée** : les données de la dernière visite sont gardées sur l'appareil (`gestion-sci-cache`) et affichées tout de suite, puis remises à jour en ligne sans bloquer (`ouvrirDepuisCache`, `ouvrirEspace(id, true)`) ; ce que tu modifies pendant cette mise à jour n'est pas écrasé. Sans connexion, tu vois tes données de la dernière ouverture. Copie effacée à la déconnexion (et l'ancienne `gestion-sci-v1` aussi).
- **Appli installée** (`build.py`, sw.js) : la copie de l'appli sur le téléphone s'ouvre d'abord, la nouvelle version se télécharge en fond et s'installe quand l'appli passe en arrière-plan (jamais pendant une saisie ou une fenêtre ouverte) ; vérification des mises à jour à chaque retour dans l'appli.
- Tests : test5 OK ; test15, 17, 20, 22, 23, 25, 26, 28, 29, 30 OK ; test31 10/10 ; nouveau test32 9/9 (vraie base) ; test9 OK (corrigé : B ouvre bien l'espace de A, le direct est vérifié : 1 paiement vu). Tests 17, 20, 23, 26 et 28 rendus utilisables sans proxy (comme test9). test17 et test23 ont besoin des clés chargées (`set -a; . ./.env; set +a`). Un espace "Copie GTP compta" laissé par test23 (planté faute de clés) a été supprimé (compte de test).
- En ligne (vérifié sur gestion-locative-sci.pages.dev).
- Pas vérifié : sur un vrai téléphone, l'ouverture sans connexion et l'installation automatique d'une nouvelle version (la 1re fois, l'ancienne version de l'appli doit d'abord se mettre à jour une fois).

### 12/11/2026 (suite) — session du compte principal
- Retiré la rubrique « Mes autres applis » (Boussole Fiscale, Contre-Visite) de l'accueil et des réglages, et vidé les liens de l'espace GTP.
- Réglage Google Drive réécrit (à quoi il sert, comment copier le lien).
- Ajouté `analyserDrive()` + bloc « Ce que l'appli a trouvé dans ton Drive » (onglet Docs) : testé sur 198 fichiers réels du Drive GTP → 46 rangements proposés (bon logement / type / locataire) et 5 infos à compléter. Ne s'affiche que si la liste du Drive est disponible (pas encore dans l'appli installée, voir « À faire »).
- Fusionné avec le travail de la session Pro (7 enregistrements) puis remis en ligne.

### 12/11/2026 (soir, suite) — réglages serveur appliqués (accord de Théo)
- Appliqués sur la base : `supabase/lecteurs.sql` (rôle lecture seule, règles d'accès docs et fichiers, envoi d'e-mails réservé à ceux qui peuvent modifier), `supabase/compte.sql` (suppression du compte), `supabase/notifications.sql` (tables + tâche `notifier` tous les jours à 7 h 05 UTC, soit 8 h 05 à Paris en hiver et 9 h 05 en été).
- Déployés : fonction `notifier` (sans JWT, protégée par l'en-tête x-cle-cron ; secrets VAPID_PUBLIC, VAPID_PRIVATE, CLE_CRON_NOTIFIER, BREVO_API_KEY, BREVO_SENDER, APP_URL ; clé aussi dans le coffre sous `cle_cron_notifier`) et `envoyer-gmail` v5 (vérifie maintenant `est_editeur`).
- Vérifié : appel sans clé refusé (401) ; appel de la tâche planifiée OK (200, rien envoyé : aucun abonné, ni 1er ni 5) ; `tests/test31.js` (vraie base, comptes de test) 10/10 : le lecteur voit mais ne peut ni ajouter, ni modifier, ni envoyer, ni changer son rôle ; après "Peut modifier" il peut ; préférences de notification privées. `tests/test9.js` OK (rendu utilisable sans proxy).
- ⚠️ Incident : la première version de test31 a appelé `envoyer_mail` avec l'adresse fictive personne@exemple.fr pendant que la fonction n'était pas encore corrigée : un e-mail de test (objet "x") est réellement parti via Brevo à cette adresse. Aucun locataire concerné. Le test utilise maintenant une liste vide (aucun envoi possible). Une fonction inutile `envoyer_mail_garde` créée par erreur a été supprimée.
- Pas vérifié : une vraie notification reçue sur un téléphone (il faut activer les alertes dans Réglages › Notifications sur l'appli installée, puis "M'envoyer un essai").

### 12/11/2026 (soir) — grande passe "facilité d'utilisation" (demande de Théo : tout sauf GoCardless et Yousign)
En ligne (https://gestion-locative-sci.pages.dev), testé en 390 × 844 clair et sombre : `test5` OK, `test29` OK, `test30` 49/49 OK (dont lecture OCR d'une vraie photo de facture).
- Accueil : "À faire" en premier, guide de démarrage sur une ligne, 30 prochains jours repliés, cartes plus compactes, plus de raccourcis (le + les remplace).
- Bouton "Annuler" dans le message après chaque action (A payé, C'est fait, chaque formulaire validé).
- Bouton + adapté à la page (fiche locataire, fiche logement, compta) ; recherche élargie (dépenses, documents, travaux, candidats, nouvelles actions).
- Lexique "C'est quoi ?" (bulles ? sur les mots du métier + "Petit lexique" dans l'aide) ; "Pourquoi ?" sur chaque tâche (règle, risque, gain) ; couleurs : vert payé, orange attendu/étalé, rouge retard ; relances avec 3 tons (gentil, ferme, officiel).
- Fiche locataire : 12 prochains mois (montant et pourquoi), parcours d'arrivée (dossier, diagnostics, bail, dépôt, assurance, EDL, compteurs) et de départ (préavis, annonce, EDL sortie, comparaison et retenues, dernier loyer, dépôt) ; comparaison entrée/sortie + courrier de restitution du dépôt ; champ Visale.
- Compta : régularisation des charges guidée (provisions vs charges réelles, report sur un prochain loyer via "extras", courrier, ajustement de provision par avenant) ; aide à la 2072 ; fichier FEC pour le comptable.
- Fiche logement : "Relouer" (annonce avec mentions obligatoires, encadrement des loyers, candidats notés avec taux d'effort, "Choisir" crée le locataire), "Travaux" (devis, artisan, facture → dépense, garantie).
- Rappels légaux : PNO, détecteur de fumée, entretien chauffage, encadrement des loyers.
- Imports : Excel/Numbers/CSV (modèle téléchargeable), bail PDF ou photo (remplit le formulaire), photo de facture (remplit la dépense).
- Branchements : indice IRL lu tout seul sur le site de l'INSEE (1 fois par jour), agenda (.ics pour iPhone/Android/Google), SMS et WhatsApp depuis son propre téléphone (texte prêt), lien Visale.
- Prêt à vendre : mentions légales et confidentialité (#legal), suppression du compte, sauvegarde ; Android/iOS : raccourcis d'appli, écrans de démarrage iPhone/iPad, manifeste complété.

En attente d'une autorisation (bloqué par le garde-fou de Claude Code, action sur la base en production) — fichiers prêts dans `supabase/` :
- `lecteurs.sql` : rôle "lecture seule" (associé, comptable). L'appli est déjà prête (invitation avec rôle, bascule par le propriétaire, bandeau, boutons masqués).
- `compte.sql` : fonction de suppression du compte.
- `notifications.sql` + fonction `supabase/functions/notifier` : alertes sur le téléphone (virement reçu, loyer pas arrivé à J+3, point du 1er et du 5) et résumé par e-mail (à activer par chacun). Clés VAPID dans `.env`. À déployer : la fonction, ses secrets (VAPID_PUBLIC, VAPID_PRIVATE, CLE_CRON_NOTIFIER, BREVO_API_KEY, BREVO_SENDER, APP_URL) et le secret `cle_cron_notifier` dans le coffre.

Pas faits (il faut un compte ou une info du propriétaire) : banque sans Pennylane (Bridge ou Powens), Google Drive (3 infos Google), offre payante (Stripe), publication dans les stores (comptes Apple et Google), nom de l'éditeur dans les mentions légales (constante `EDITEUR`).

### 12/11/2026 (fin de journée) — vraies données GTP INVEST mises à jour (accord de Théo)
- Steve : les 20 € saisis à la main le 9/11 supprimés (aucun virement en face, la banque n'a que 200 € le 5/11). Manque de novembre 310 € étalé : 50 €/mois à partir de décembre, donc 560 € en décembre, 571,67 € de janvier à mai (avec les ordures), 531,67 € en juin 2027 (10 € étalés). Contrôlé : novembre en "Étalé", "il suit l'accord", plus de relance proposée.
- Ordures ménagères 2026 marquées reçues le 12/11 : Steve 140 €, Margottet 133 € (date réelle de réception inconnue).
- Avenant n° 1 enregistré pour les deux, à partir du loyer de janvier 2027 : charges 0 → 11,67 €/mois (Steve, 140 ÷ 12) et 0 → 11,09 €/mois (Margottet, 133 ÷ 12). Rien n'a été envoyé : les avenants sont à ouvrir depuis la fiche (Révisions et avenants › Avenant), à imprimer ou envoyer, puis à faire signer.
- Vérifié en chargeant les vraies données dans une copie locale de l'appli (téléphone 390 × 844) : calculs et avenant OK. Pas vérifié depuis l'appli connectée.
- Margottet n'a toujours pas payé novembre (dû le 10) : toujours en retard, rien changé.

### 12/11/2026 (après-midi) — paiement partiel étalé, ordures ménagères, avenants
Fait (en ligne sur https://gestion-locative-sci.pages.dev, `node tests/test5.js` et `node tests/test29.js` OK en 390 × 844 clair et sombre) :
- **Paiement partiel → étaler le reste** : dans "Il a versé…" et "Autre montant", si la somme ne couvre pas tout, un encart propose "On s'est mis d'accord pour étaler le reste" (X € en plus par mois, à partir de tel loyer), avec le calcul affiché (nombre de mois, dernier versement, mois de fin). Le mois concerné passe en statut "Étalé" (plus "En retard"), pas de relance proposée tant que l'accord est suivi ; s'il décroche, tâche urgente "Étalement pas suivi". Carte de l'accueil : "A payé 220 € sur 510 € · il manque" avec boutons "Il a versé…" / "Étaler le reste". Compteur "étalé" sur l'accueil. La banque (Pennylane) répartit déjà : loyer du mois d'abord, le surplus rattrape l'étalé.
- **Ordures ménagères** : bouton "Que faire ?" (accueil, À faire, Faire le point) avec tous les cas : la demander (courrier + e-mail après accord), déjà payée (avec date), ne pas la demander cette année ; et, en plus, "les années suivantes, la mettre dans ses charges chaque mois" → ouvre l'avenant pré-rempli (1er janvier suivant, taxe ÷ 12). Une fois mensualisée, plus de tâche annuelle pour ce locataire.
- **Avenant au bail** (bouton "✍️ Avenant" sur la fiche locataire, pour tout le monde) : ce qui change (ordures mensualisées, charges, loyer convenu, jour de paiement, autre), à partir de quel loyer, total avant/après ; document "Avenant n° X" à signer (lu et approuvé), envoi seulement après aperçu + "Oui, envoyer". Ne change jamais les loyers passés. Un avenant ne bloque pas la révision IRL annuelle.
- Robustesse : les fenêtres touchées relisent la fiche au moment de valider (la synchro en direct remplace les fiches pendant qu'une fenêtre est ouverte, ce qui faisait perdre l'enregistrement).

Pas fait / pas vérifié :
- Aucune donnée réelle de GTP INVEST modifiée. Steve : l'appli voit 220 € reçus en novembre (200 € par la banque le 5/11 + **20 € saisis à la main le 9/11**, à vérifier : erreur de saisie ?).
- Changer le jour de paiement par avenant modifie aussi la date des mois passés non payés (petit décalage du nombre de jours de retard).
- Pas testé avec un vrai compte connecté (seulement en mode local + tests).

### 12/11/2026 — reprise sur le Mac de Théo (Claude Code, application de bureau)
- Fait : dépôt récupéré dans `~/Desktop/GestionSCI` (branche `ccr-6df8be48-11wmro`, à jour), `.env` créé à la racine (ignoré par Git).
- Accès vérifiés : Supabase (requête SQL OK, 121 lignes dans `docs`), Cloudflare (jeton actif), Brevo (OK), Pennylane (OK), appli en ligne (répond).
- Tests : Playwright installé en local (`npm install --no-save playwright@1.48.2` + `npx playwright install chromium`), `node_modules/` ajouté au `.gitignore`. `sh tests/prepare.sh` puis `node tests/test5.js` : aucune erreur, aucun débordement (39 captures, téléphone 390 × 844 clair/sombre et ordinateur).
- Aucune modification de l'appli, donc pas de `./deploy.sh` lancé (la mise en ligne n'a pas été testée depuis ce Mac).
- Reste : la liste « À faire » ci-dessus, inchangée.

### 12/11/2026 — session du compte principal
État de l'appli à cette date (tout est en ligne sur https://gestion-locative-sci.pages.dev) :
- Comptes par e-mail (code à 6 chiffres via Brevo), espaces séparés, invitations, synchro en direct.
- Locataires, loyers, quittances, relances, révisions IRL, plan de rattrapage avec « point au locataire ».
- Aucun envoi sans aperçu + confirmation ; envoi depuis le Gmail de chaque utilisateur (mot de passe d'application).
- Banque : Pennylane (synchro serveur chaque heure) ou relevé CSV ; dépenses classées d'avance, validées par l'utilisateur.
- Biens : fiche détaillée, documents en tuiles par type (79 documents GTP rattachés depuis le Drive), états des lieux avec photos.
- Taxes foncières 2026 saisies (voir « À faire »).
- Guide de démarrage, page « Comment ça marche ? », bouton « ? » de signalement (reçu par e-mail avec capture).
- `REPRISE.md` et `tests/` ajoutés pour reprendre depuis une autre session.

## Idées en réserve (proposées le 14/11/2026 par la session du compte principal, rien de codé)

Par ordre de priorité conseillé :
1. **Signature au doigt sur le téléphone** (état des lieux, bail, avenant, plan d'apurement) : zone de signature (canvas) pour le bailleur et le locataire, sur place ; la signature est ajoutée au PDF (jsPDF addImage), avec date, heure et nom, puis le PDF signé est rangé dans les documents du bien. Gratuit, sans compte, fin du papier pour l'état des lieux. ~1 session.
2. **Surveillance + anti-mise en veille** : une GitHub Action planifiée chaque jour (gratuite) qui ouvre l'appli en ligne, appelle Supabase (une requête légère) et échoue si quelque chose ne répond pas → GitHub envoie un e-mail à Théo. Évite aussi la mise en pause de la base gratuite après 7 jours sans activité. ~½ session.
3. **Trésorerie des 12 prochains mois** (Compta) : loyers attendus − échéances de prêts − taxe foncière − assurances − autres dépenses récurrentes, solde prévu mois par mois à partir du solde Pennylane ; alerte dans À faire si le compte passe sous un seuil choisi. ~1 session.
4. **Activité entre associés** : « Gabriel a marqué le loyer d'Emma payé · il y a 2 h », « Pierre a envoyé la quittance de novembre » (colonne `maj_par` + `envois` déjà là) ; évite les doublons (deux associés qui relancent le même locataire). ~1 session.
5. **Vue « tous mes espaces »** pour qui a une SCI et des biens en nom propre : total des loyers, retards et à faire de tous ses espaces sur un seul écran. ~1 session.
6. **Découper `index.html`** (plus de 5 000 lignes) en plusieurs fichiers (calculs, documents, banque, écrans) : moins de conflits quand deux sessions travaillent l'une après l'autre, corrections plus sûres. ~1 session, à faire quand aucune autre session ne travaille.
7. **Assistant « Pose ta question »** (API Claude) : réponses sur la loi et brouillons de courriers à partir des données de l'espace. Demande une clé API Anthropic (payant à l'usage, quelques centimes par question).
8. **DossierFacile** (dossier locataire vérifié par l'État) pour les candidats : à étudier, demande une convention de partenariat avec le service.
