# Loyers et locataires (mémoire de l'expert `loyers`)

Tests : test118 (CAF et tutelle), test29, test38, test53, test58, test15, test17, test22, test25, test55, test70, test71 (loyers, étalement, quittances, relances), test111.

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
