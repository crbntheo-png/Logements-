# Règles du projet (lu automatiquement par Claude à chaque session)

## Le propriétaire
- Pas développeur : français uniquement, mots simples, réponses courtes, guillemets droits ".
- Toujours donner les liens directs pour voir ou tester. Ne dire "fait" ou "testé" que si c'est vérifié, et dire ce qui ne l'est pas.

## Organisation (lire `docs/equipe.md`)
- Deux canaux : **SCI · Appli** (code, tests, mise en ligne : le seul qui touche au code) et **SCI · GTP Invest** (gestion de GTP INVEST : données, papiers, comptable ; ne touche jamais au code). Chacun reste dans son rôle.
- Experts du canal Appli dans `.claude/agents/` : `compta-fiscal`, `loyers`, `banque`, `relecteur` (toujours avant une mise en ligne). Mémoire par domaine : `docs/compta.md`, `docs/loyers.md`, `docs/banque.md`, `docs/gtp.md`.
- Demandes de GTP vers l'Appli : `docs/demandes.md` + message entre sessions.
- La mémoire, ce sont les fichiers. Un grand sujet = une session ; un canal trop long → nouveau canal qui relit les fichiers.

## Avant de travailler
- Lire `REPRISE.md` (comment marche l'appli) puis le haut de `JOURNAL.md` ("À faire") ou `docs/gtp.md` (canal GTP).
- Pas de `.env` (nouveau canal) : normal. `python3 tests/sql.py` et `sh tests/deploy_fn.sh` marchent sans (jeton ajouté par l'environnement cloud) ; `./deploy.sh` aussi une fois le jeton Cloudflare enregistré dans l'environnement.
- Branche unique : `ccr-6df8be48-11wmro` (c'est l'appli en ligne). Pas de pull request.
- Regarder les erreurs remontées par les utilisateurs (sans données perso) : `python3 tests/sql.py "select cree_le, page, version, message from erreurs order by id desc limit 30"` ; les corriger en premier.
- `index.html` est gros (plus de 10 000 lignes) : chercher avec grep, lire seulement le morceau utile.

## Les gens ne lisent pas (règle d'interface, Théo, 19/11)
- Ils touchent le bouton sans lire le texte à côté : tout doit se comprendre au bouton lui-même (verbe clair, gros, à l'endroit où on regarde).
- Jamais d'impasse : après chaque action (même "rien trouvé"), proposer la suite en un geste (bouton qui ouvre la bonne fiche ou fait l'action), pas un texte qui explique quoi faire.
- Peu de texte, une phrase max ; l'explication va dans un "Pourquoi ?" replié.

## Règles qui ne bougent pas
- Pennylane : lecture seule, jamais aucune écriture (seulement des GET sur /me, /bank_accounts, /transactions).
- Aucun e-mail envoyé sans aperçu et confirmation du propriétaire.
- Jamais de suppression automatique de paiements ou d'opérations : proposer un choix à l'utilisateur.
- Ce que l'appli fait toute seule passe par `saveAuto()` (marqué "🤖 L'appli" dans l'historique), jamais par `save()`.
- Le connecteur Claude des utilisateurs ne doit rien révéler du code de l'appli.
- Les clés vont dans `.env` (ignoré par Git), jamais dans le code.

## Commandes
- Tester : `node tests/test5.js` au minimum, plus le test du sujet touché (tests/testNN.js), un par un (jamais en parallèle).
- Avant de publier : `node tests/avant_apres.js` (ancienne et nouvelle version comparées sur une copie des vraies données GTP, rien n'est écrit) et l'expert `relecteur`.
- Publier l'appli : `./deploy.sh`.
- Fonction serveur : `sh tests/deploy_fn.sh <nom>` (lit `.env` s'il existe).
- SQL sur Supabase : `python3 tests/sql.py fichier.sql` ou `python3 tests/sql.py "requête"`.
- Comptes de test : test-a@gestion-test.fr et test-b@gestion-test.fr.

## Canal "Quoi de neuf" (obligatoire)
- Après chaque mise en ligne d'une nouveauté visible : `python3 tests/nouveaute.py ID "émoji" "Titre court" "Une phrase simple, en tutoyant : ce que ça change." "#page" --annoncer`.
- Mots simples, pas de jargon, une seule phrase. Pas pour une simple correction invisible.
- `--annoncer` (notification sur le téléphone de TOUS les utilisateurs) : seulement pour une grosse nouveauté, au plus une fois par semaine (Théo : "ça va les saouler"). Sinon, sans `--annoncer` : la nouveauté est juste listée dans Réglages › Plus de réglages et dans la page "Ce que l'appli fait pour toi". Aucun bandeau de nouveautés sur l'accueil.

## En fin de session
- Ajouter une entrée en haut de l'Historique de `JOURNAL.md`, mettre à jour "À faire", commit et push.
