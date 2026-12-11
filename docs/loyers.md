# Loyers et locataires (mémoire de l'expert `loyers`)

Tests : test121 (ordures ménagères jamais demandées, bail mobilité), test118 (CAF et tutelle), test29, test38, test53, test58, test15, test17, test22, test25, test55, test70, test71 (loyers, étalement, quittances, relances), test111.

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
