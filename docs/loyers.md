# Loyers et locataires (mémoire de l'expert `loyers`)

Tests : test128 (papiers attendus du locataire, espace locataire), test129 (ramonage et VMC), test77 (dépôt réel), test121 (ordures ménagères jamais demandées, bail mobilité), test118 (CAF et tutelle), test29, test38, test53, test58, test15, test17, test22, test25, test55, test70, test71 (loyers, étalement, quittances, relances), test111.

## Le calcul central : `echeance(b, m)`
- Un bail `b`, un mois `m` ("AAAA-MM") → `{ du, paye, reste, statut, dueDate, retardJ, pays, … }`. Prorata d'entrée et de sortie, révisions et avenants (`loyerAt`), suppléments du mois (`b.extras`).
- `statut` : paye, partiel, retard, avenir, etale (manque compris dans un étalement). Libellés : `STATUT`, `pillStatut`, `sousTitreLoyer`.
- `echeancesBail(b, upTo)` (avec mémoire `MEMO`), `detteBail(b)` = retards + étalé.
- Suivi depuis `b.suiviDepuis` : les mois d'avant ne sont pas comptés (loyers d'avant lus dans la banque pour la compta).

## Étalement (plan d'apurement)
- `b.plan = { dette, mensualite, debut, jusqua }`, `planEtat(b)`, `poserPlan`, `editPlan`, `docPlan`, `verserSomme` (imputation : le mois en cours d'abord s'il y a un plan, sinon le plus ancien).
- Cas réel : Steve Godefroy (GTP), 315 € à 50 €/mois dès décembre 2026. Ne doit jamais bouger sans le vouloir : `tests/avant_apres.js` le vérifie.

## Aide CAF versée au bailleur et tutelle
- `b.caf = { direct, allocataire, debut, aides: [{ depuis, montant|null }], auPayeur: [mois] }`, `b.payeur = { type: "tutelle", organisme, email, contact }`, `S.sci.cafTiers`.
- Dans `echeance` (seulement si `aideCAF(b, m)`) : part CAF et part locataire, chacune son statut. `e.reste` / `e.statut` = part du locataire ; `e.caf = { attendu, paye, reste, statut: attente|retard|avenir|paye, inconnu, limite }`. Paiement de la CAF : `mode: "caf"`.
- La CAF paie le mois M au début de M+1 : "en attente CAF" (gris) jusqu'au 10 de M+1 (`limiteCAF`), puis "retard CAF" (orange).
- `solde(e)` : les deux parts payées → quittance possible (avec "dont aide au logement versée par la CAF").
- 2 mois de part locataire impayés → tâche "Signaler l'impayé à la CAF" (`signalerImpayeCAF`).
- Courriers à la tutelle : `emailDe(b)`. Cas réel : Margottet – Fravelle (UDAF de la Manche).

## Documents
- `docQuittance` / `quittance` (quittance seulement si `solde(e)`), `avis`, `relance` (3 niveaux, part du locataire), `docPointLocataire`, `regulCharges`, `revision`, avenants, congé, restitution du dépôt.
- Envoi : toujours aperçu puis confirmation (`envoyerQuittanceValidee` après validation ; quittance automatique seulement si le propriétaire l'a activée).

## Tâches
- `taches()` construit "À faire" (impayés, quittances, CAF, révisions, assurances, fiscal…). Chaque tâche : `key` stable, `prio` (urgent / soon / info), `acts` = boutons. Règle d'interface : jamais d'impasse, un bouton pour la suite.

## Ordures ménagères (TEOM)
- Taxe saisie par bien (`taxeFonciere`, `enregistrerTaxe`, `partsTeom` / `partsTeomBien`) : part de chaque bail au prorata des jours. Part : `{ bailId, montant, jours, demandeLe, payeLe, renonce }` ("renonce" = pas cette année ; gardé maintenant quand la taxe est ressaisie).
- `teomATraiter(tx, p)` décide de tout : tâche "teom-", Faire le point, accueil. Choix sur un écran : `teomChoix` (demander, déjà payée, pas cette année, jamais, chaque mois par avenant).
- **Jamais demandée** : `teomJamais(b)` = bail mobilité OU `b.sansTeom` (date du choix). Calculé à chaque fois depuis le bail, rien n'est écrit dans les parts : décocher fait revenir les parts non payées. Réglable : formulaire du bail (case cachée en mobilité), "Que faire ?" (choix "Je ne la demande jamais à …"), fiche du bail (bouton "Les lui demander à nouveau").
- Effets de `teomJamais` : pas de tâche ni d'étape, pas de "Que faire ?" en mobilité, pas de motif "ordures ménagères chaque mois" dans l'avenant, pas d'étape au départ (`teomDepart` → null), pas de ligne TEOM dans la régularisation (`calculRegul` ; une part "pas cette année" n'y va plus non plus). Saisie de la taxe : montant barré + "Bail mobilité : pas récupérable" / "Jamais demandée à ce locataire", ligne "À la charge de la SCI".
- Compta : seules les parts payées (`payeLe`) sont des recettes (708 / export) ; rien "à recevoir". `partSci` stocké = part du logement vide seulement (inchangé). Pas changé : l'aide 2072/2044 retire toute la TEOM de la taxe foncière (question pour `compta-fiscal` : une TEOM jamais demandée est-elle déductible ?).
- Règle légale : bail mobilité, charges forcément au forfait, sans complément ni régularisation (loi du 6 juillet 1989, art. 25-18, vérifié sur Légifrance LEGIARTI000037649100 et service-public.fr F34759, 11/12/2026).
- Cas réel GTP 2026 : Emma (bail mobilité) ne paie pas ; Sofiane (meublé) jamais par choix de Théo → case à cocher sur son bail (donnée, canal GTP) ; Antoine paie (98 €, reçu le 03/12 → "Il a payé").

## Papiers attendus du locataire (espace locataire)
- Une seule règle : `papiersAttendus(b)` → `[{ papier: "assurance"|"chauffage"|"ramonage"|"vmc", key, titre, fin }]`. Elle fait la tâche "Attestation d'assurance" (clé `ass-`) et le bouton de la tâche "entretien du chauffage" (`leg-chaud-<bien>-<année>`, septembre à décembre, chaudière gaz/fioul/bois), et elle est publiée dans la "photo" de l'espace (`donneesPortail(b).attendus`).
- Espace locataire : chaque papier attendu est la 1re carte de la page, gros bouton "📷 Envoyer mon attestation" (photo réduite ou PDF ≤ 6 Mo) → `envoyerPapierLocataire` → fonction serveur `locataire` action "deposer" (déjà en ligne). Après l'envoi : "✅ Envoyée… Merci !". Ancienne photo sans `attendus` : déduit de la date de fin d'assurance.
- Le chauffage passe par le type "autre" du serveur, reconnu par son nom ("Attestation d'entretien du chauffage (…)") : `papierDepot(d)`, `papierFichier(f)` (`f.depotPapier`). Pas besoin de changer la table ni la fonction `locataire`.
- Côté propriétaire : `rangerDepot(d)` range le papier sur le bail (catégorie "Locataire (pièces, garant…)", date d'envoi) ; tant qu'il n'est pas vu, la demande disparaît (de "À faire" et de l'espace) et devient "X a envoyé…" (reçue, à vérifier : Voir / C'est bon ; IA pour l'assurance). "C'est bon" chauffage = noté pour l'année ; assurance = date de fin à saisir.
- Bail mobilité : pas de demande d'assurance (comme avant). Aucun e-mail envoyé par l'appli : "📲 Lui demander" ouvre le partage du téléphone avec le message à relire.
- Règles vérifiées (16/12/2026) : loi du 6 juillet 1989, art. 7 g (Légifrance LEGIARTI000038834730) : attestation à la remise des clés puis chaque année à la demande du bailleur ; mise en demeure puis 1 mois → le bailleur peut assurer pour le compte du locataire. Chaudière 4 à 400 kW : entretien annuel (code de l'environnement, art. R224-41-4 et suivants, Légifrance LEGISCTA000020726540) ; attestation gardée 2 ans (ecologie.gouv.fr).
- Pas fait : l'assurance "pour compte du locataire" après mise en demeure ; détecteur de fumée non demandé.

## Ramonage et VMC (17/12/2026, demande de Théo)
- Fiche du logement : cases `bi.cheminee` ("Cheminée ou poêle (bois, granulés)") et `bi.vmc` ("VMC") ; `bi.vmcDepuis` = date où la case a été cochée (pour le 1er rappel). Rien n'est deviné ; seul `bi.chauffage` contenant "bois" compte aussi comme appareil à ramoner (`aRamoner(bi)`).
- Ramonage (`papier: "ramonage"`, clé `leg-ram-<bien>-<année>`, septembre à décembre comme le chauffage : avant l'hiver et pendant la période d'utilisation). S'il y a une chaudière gaz/fioul/bois, PAS de demande à part : la demande "chauffage" devient "Attestation d'entretien du chauffage et certificat de ramonage" (`ramonage: true`, bouton "📷 Envoyer mes attestations", plusieurs photos). Sinon carte "📷 Envoyer mon certificat de ramonage" → dépôt type "autre" nommé "Certificat de ramonage (…)" (`NOM_RAMONAGE`, reconnu par `papierDepot`) → tâche "🧹 X a envoyé le certificat de ramonage" (Voir / C'est bon) → "C'est bon" note `leg-ram-<bien>-<année>`.
- VMC (`papier: "vmc"`, `sansDoc`) : `vmcCycle(b, bi)` = rappel à chaque date anniversaire du bail (pas la 1re année), ou dès que la case est cochée si c'est plus tard ; clé `vmc-<bail>-<année de l'anniversaire>`. Carte "💨 Nettoyer les bouches de VMC" + "👍 C'est fait" → `faitLocataire('vmc')` → fonction `locataire`, action **`fait`** (nouvelle, à déployer) : une ligne `depots_locataire` sans fichier (`nom` "Bouches de VMC nettoyées", `chemin` vide), seulement sur le bail du jeton, pas de doublon sur 30 jours, pas de notification. Tant que le serveur n'est pas déployé, le bouton dit "Pas encore possible" (rien de faussement noté). Côté propriétaire, `rangerDepot` note la clé dans `S.faits` (aucun fichier), fiche du bail : "💨 Bouches de VMC nettoyées : noté le …" (dans le détail du bail). Tâche "info" seulement 30 jours après le début du rappel, avec "📲 Lui rappeler (son espace)" (message à relire dans le partage du téléphone, aucun e-mail).
- Bail mobilité : PAS exclu du ramonage (l'art. 7 de la loi de 1989, obligations du locataire, s'applique au bail mobilité : art. 25-12, Légifrance LEGIARTI000042120921). Pour la VMC, un bail mobilité (10 mois au plus) n'atteint jamais sa date anniversaire : pas de rappel.
- Règles vérifiées (17/12/2026) :
  - service-public.gouv.fr F32437 (vérifié le 13/05/2026) : ramonage obligatoire (cheminée à foyer ouvert ou fermé, poêle), par un ramoneur qualifié, au minimum 1 fois par an ; dans la majorité des départements 2 fois par an dont 1 en période d'utilisation (arrêté préfectoral / règlement sanitaire départemental) ; le ramoneur remet une attestation à conserver ; amende jusqu'à 450 €.
  - Base nationale : code de la santé publique R1331-14 et suivants, créés par le décret n° 2023-641 du 20 juillet 2023 (Légifrance JORFTEXT000047867286) et arrêté du 20 juillet 2023 (JORFTEXT000047873344). Le règlement sanitaire départemental type (art. 31) n'a pas été relu directement.
  - Charge du locataire : décret n° 87-712 du 26 août 1987, annexe (Légifrance LEGIARTI000006491868) : "Ramonage des conduits d'évacuation des fumées et des gaz et conduits de ventilation" = réparations locatives. C'est aussi la base du rappel VMC (pas d'attestation légale pour la VMC).
- Question ouverte : l'art. 7 (dont le g, assurance) s'applique aussi au bail mobilité (art. 25-12) ; l'appli ne demande pourtant pas l'assurance en mobilité (choix d'avant, pas changé ici).
- Cas réel GTP (16/12/2026) : Steve Godefroy et Margottet – Fravelle sans date de fin d'assurance → la demande s'affichera en haut de leur espace dès la mise en ligne. Avant : l'encadré existait plus bas, avec un petit champ fichier, que Théo n'a pas vu comme une demande.
