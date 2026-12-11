# Banque (mémoire de l'expert `banque`)

Tests : test23 (relier les virements), test72, test53, test118 (virements CAF et UDAF), test115 (factures), test120 (dépenses en double banque/Pennylane, mode local), test42 (ventilation des prêts).
`node tests/avant_apres.js` copie aussi les opérations de la table `banque` (lecture seule) et remplit `BANQUE` comme l'appli (banque en direct = référence).

## Sources
- Banque en direct : Enable Banking (fonction serveur `banque-directe`, mode "restricted production" : seuls les comptes reliés par Théo marchent ; un contrat est nécessaire pour les clients).
- Pennylane : **lecture seule**, jamais aucune écriture (GET sur /me, /bank_accounts, /transactions).
- Relevé importé (PDF / CSV) : `importerReleve`.
- Données en mémoire : `BANQUE = { lien, comptes, ops }`, `chargerBanque`.

## Relier les virements aux loyers — `rapprocherBanque`
- Ordre : virement de la CAF (`bailCAFduVirement` : libellé CAF/APL + n° d'allocataire, nom, ou seul locataire concerné → `imputerCAF`), sinon `bailDuVirement` (mots de `b.motsBanque`, sinon nom du locataire, plus 1er mot de l'organisme de tutelle).
- Déjà saisi à la main (même montant, 12 jours près) : on relie, on ne recompte pas. Sinon imputation sur les mois les plus anciens.
- Écritures automatiques : `saveAuto()` (marquées "🤖 L'appli"), jamais `save()`. Jamais de suppression automatique de paiement : doublons signalés (`doublonsPaiements`), l'utilisateur choisit.

## Classer les opérations
- Sorties : `REGLES_BANQUE` (libellé → catégorie de dépense), `classerSortie`, `sortiesAClasser`, règles apprises par libellé.
- Entrées : `classerEntree` (loyer, apport d'associé, déblocage de prêt, dépôt de garantie, CAF…), `S.banqueVus`, `validerEntrees`.
- Compteur "il reste N opérations à classer" : `etatClassement`.
- Échéances de prêt "à ventiler" : `ventilerEcheances` (intérêts / capital / assurance d'après les tableaux de prêt).

## Dépenses en double (banque en direct + Pennylane) — 11/12/2026
- `BANQUE.ops` = seulement la source de référence (banque en direct si elle existe) ; `BANQUE.opsTous` = les deux sources, chaque op porte `source` ("enablebanking" / "pennylane"). Pas d'info de compte dans la table `banque`.
- Cause : chaque source donne son propre `tx_id`. Des dépenses rangées depuis Pennylane, puis les mêmes revues depuis la banque en direct, ont été rangées une 2e fois.
- Même opération = sources différentes, même montant au centime, dates à 1 jour près, libellés compatibles (`procheLib` : au moins un mot commun significatif ; deux références presque pareilles mais différentes, ex. `…173449UI`/`…173450UI` ou `…58853203`/`…58853204`, ou un petit numéro différent après le même mot, ex. `588532 03`/`04` = deux opérations). Appariement un à un, les libellés les plus proches d'abord (`apparierBq`). **Jamais deux opérations d'une même source.**
- Une dépense = un groupe par `banqueTx` (une échéance ventilée = ses morceaux `-i/-c/-a`, montant total). L'autre numéro est gardé dans `d.txAutre` (sur tous les morceaux ; la ventilation le recopie).
- `depensesParOp()` (mis en cache) : opération → dépense, par numéro ou par la jumelle de l'autre source. Utilisé par `sortiesAClasser`, `validerSorties` (ne recrée pas), `itemFacture`, `depenseDeItem`. `relierDepensesAutreSource()` (dans `rapprocherBanque`, donc `saveAuto`) écrit `txAutre`. Une dépense de l'autre source déjà en double avec une dépense de la référence n'est pas reliée à une autre opération.
- Doublons déjà là : `doublonsDepenses()` (sources connues et différentes, ou une seule connue ; rien si la banque n'est pas chargée). Carte `carteDoublonsDep()` en haut de Compta › Dépenses + tâche urgente "N dépenses comptées 2 fois" : "Tout fusionner (N)", "Fusionner", "Pas un doublon" (`S.sci.pasDoublonsDep`), avec Annuler, `save()`. On garde la plus complète (facture, ventilation/prêt, sans facture, commentaires, logement, vraie catégorie — "à ventiler" compte comme pas finie —, puis la source de référence) ; on y recopie facture / commentaires / logement / avancePar manquants. La ventilation est gardée entière, jamais un morceau seul.
- GTP au 11/12/2026 : 35 paires (122 332,68 €), dont 113 314 € d'achats/frais d'acquisition (96 000, 12 214, 5 000, 100), 4 622 € d'intérêts, 1 010 € de frais bancaires, 1 239 € de conciergerie, 855 € de comptable… Les 253,43 € du 06/11 et les 480 € du 21/10 sont bien deux vraies opérations (prêts 03 et 04) : chacune est appariée avec sa propre jumelle. Les 2 × 24,69 € du 03/12 (même source) ne sont pas touchés.
- Limite : on ne sait pas de quel compte vient une opération ; si Pennylane lisait un compte que la banque en direct ne lit pas, une vraie opération identique sur l'autre compte (même jour, même montant, même libellé) serait prise pour la même. D'où "Pas un doublon".
