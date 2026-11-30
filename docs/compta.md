# Compta et fiscalité (mémoire de l'expert `compta-fiscal`)

Tout est dans `index.html` (chercher les noms avec grep). Tests : test117 (amortissements), test119 (comptes annuels IS), test42 (prêts), test111 (2044/2072), test116 (PV d'AG), test29 / test53 / test72 (compta générale).

## Régimes
- `S.sci.regime` : "IR" (SCI à l'impôt sur le revenu : 2072, chaque associé déclare sa part sur sa 2044) ou "IS" (impôt sur les sociétés : 2065 + 2033). `estPerso()` : biens en nom propre (2044, LMNP). `estIS()` = SCI à l'IS.
- Nom propre meublé au réel : `calculLMNP` (amortissement simplifié, années pleines).

## Amortissements (SCI à l'IS) — `immos()`, `cumulImmo`, `dotImmo`, `dotationsAnnee`, `sectionAmort`
- Lignes `S.immos` (collection en ligne `immos`) : `{ bienId, nature, libelle, valeur, date (mise en service), duree, cumul?, cumulAu? }`. Natures et comptes : `NATURES_IMMO` (terrain jamais amorti).
- Linéaire, prorata la 1re année sur 360 jours (`j360`). Reprise du comptable : `S.sci.repriseAmort` = année du tableau ; chaque ligne garde le cumul au 31/12 de cette année, l'appli continue.
- Dépenses "Travaux d'amélioration" après la reprise → lignes automatiques (10 ans).

## Comptes annuels IS — `compteResultat`, `impotIS`, `bilanIS`, `liasseIS`, `sectionComptesIS`
- Départ : `S.sci.ouverture` (bilan du comptable au 31/12/an). Les années suivantes s'enchaînent (récursion).
- Produits = encaissé (`recettes`) + loyers dus non payés au 31/12 − payés d'avance (`creancesAu`), et l'inverse au 1er janvier.
- Charges par case 2033-B via le compte de la catégorie (`COMPTE_CAT`, `ligne2033`) : 63 → 244, 66 → 294, 64 → 252, le reste → 242. Exclues : `HORS_RESULTAT` + `HORS_IS` (IS, dividendes, remboursement de compte courant, travaux d'amélioration).
- Impôt : déficits imputés (1 M€ + 50 %), 15 % jusqu'à 42 500 € si `S.sci.tauxReduitIS !== false`, 25 % au-delà ; acomptes = 4 × 25 % de l'impôt de l'an dernier s'il dépasse 3 000 €.
- Bilan : contrôle d'équilibre (`ecart`). Banque au 31/12 : `soldeBanqueAu` (banque branchée) ou `S.sci.dispoFin[y]`. Dividendes votés : `S.sci.dividendes[y]`.
- Cases vérifiées sur le formulaire officiel 2033-SD millésime 2026 (impots.gouv) : 2033-A 028/030/068/072/084/110, 120/132/134/136/142/156/169/172/173/175/180 ; 2033-B 218/232/242/244/254/264/270/294/306/310, 312/314/352/354/360/370/372, déficits 982/983/860/870 ; 2033-C immobilisations 420…496, amortissements 520…576.
- Dépôt : espace professionnel impots.gouv, saisie en ligne (EFI), possible si recettes ≤ 236 000 €/an.
- Pas gérés : charges à payer / payées d'avance (comptées à la date de paiement), rapport de gestion.

## À l'IR
- `aideDeclaration` (2072), `declaration2044`, `resultatAnnee` (simple : encaissé − dépenses − intérêts ; à l'IS il enlève aussi les travaux d'amélioration et déduit les amortissements).

## Fichier pour un comptable
- `contenuFEC` / `exportFEC` (écritures à la date de paiement ; dotations au 31/12 pour l'IS), `packComptable` (zip : FEC + factures + CSV).

## Règles
- Toujours vérifier un taux, un seuil ou un numéro de case sur une source officielle (impots.gouv, service-public, BOFiP) avant de le coder, et le noter ici.
- Un calcul nouveau = un test avec des chiffres refaits à la main.
