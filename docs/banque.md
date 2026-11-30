# Banque (mémoire de l'expert `banque`)

Tests : test23 (relier les virements), test72, test53, test118 (virements CAF et UDAF), test115 (factures).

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
