# Compta et fiscalité (mémoire de l'expert `compta-fiscal`)

Tout est dans `index.html` (chercher les noms avec grep). Tests : test117 (amortissements), test119 (comptes annuels IS), test123 (FEC et clôture d'exercice), test42 (prêts), test111 (2044/2072), test116 (PV d'AG), test29 / test53 / test72 (compta générale).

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
- Impôt : déficits imputés (1 M€ + 50 %), 15 % jusqu'à 42 500 € si `S.sci.tauxReduitIS !== false`, 25 % au-delà ; acomptes = 4 × 25 % de l'impôt de l'an dernier s'il dépasse 3 000 € (total de l'année). Rappels (`taches`) : 1er acompte (15/03) = quart de l'impôt de l'avant-dernier exercice, 2e = moitié de l'impôt de l'an dernier − 1er, 3e et 4e = quart (BOI-IS-DECLA-20-10-10 § 120).
- Bilan : contrôle d'équilibre (`ecart`). Banque au 31/12 : `soldeBanqueAu` (banque branchée) ou `S.sci.dispoFin[y]`. Dividendes votés : `S.sci.dividendes[y]`.
- Cases vérifiées sur le formulaire officiel 2033-SD millésime 2026 (impots.gouv) : 2033-A 028/030/068/072/084/110, 120/132/134/136/142/156/169/172/173/175/180 ; 2033-B 218/232/242/244/254/264/270/294/306/310, 312/314/352/354/360/370/372, déficits 982/983/860/870 ; 2033-C immobilisations 420…496, amortissements 520…576.
- Cases revérifiées le 11/12/2026 sur le 2033-SD 2025 (impots.gouv, 2033-sd_5015.pdf) : passif 169 dettes fiscales et sociales, 172 comptes courants, 173 autres dettes, 175 produits constatés d'avance, 176 total III, 180 total ; renvoi 182 (immobilisations acquises dans l'année). Ajoutés à la liasse : 176 et 182. Bilan de départ : champ 169 (`o.dettesFisc`) ajouté.
- Dépôt : espace professionnel impots.gouv, saisie en ligne (EFI) : ouvert aux déclarations de résultat IS "à condition de relever du régime simplifié" (fiche impots.gouv "téléprocédures des professionnels"). Plafond du régime simplifié pour la location (services) : 286 000 € de recettes (BOI-BAREME-000044 du 19/08/2026 ; 254 000 € avant). L'ancien texte "236 000 €" était faux.
- Pas gérés : charges à payer / charges constatées d'avance (dépenses comptées à la date de paiement), rapport de gestion.

## Clôture définitive d'un exercice (IS) — `peutCloturerExo`, `cloturerExercice`, `exoFige`, `resultatRecalcule`
- `S.sci.exercices[y] = { le, par, cr, imp, bl, soldes, fecNom, ecritures, empreinte, fichierId | fec }` : comptes et liasse figés, soldes de fin (à-nouveaux de l'année suivante), empreinte SHA-256. Le FEC figé est rangé comme document (`S.fichiers`, dossier `compta/` du stockage) et `exportFEC` le relit ; sans serveur (mode local) il reste dans `fec`. `compteResultat`, `impotIS`, `bilanIS`, `contenuFEC` rendent ces chiffres figés ; l'année suivante en repart (loyers à recevoir, déficits, bilan, à-nouveaux = soldes du FEC figé).
- Année ouverte après un exercice figé : `bilanIS` repart des chiffres figés + mouvements datés de l'année (biens mis en service, dotations, dépôts reçus/rendus, variation des prêts). Une donnée passée changée après coup ne déséquilibre donc jamais l'année ouverte (plus d'impasse) ; `changesApresCloture` la signale (bandeau, "C'est noté"). On n'écrit pas de correction automatique : le PCG (art. 122-6, règlement ANC 2018-01) passe une correction d'erreur dans le résultat de l'année où on la constate, mais fiscalement elle se rattache à l'année de l'erreur ; c'est au propriétaire de saisir l'opération datée de l'année ouverte.
- Lignes d'amortissement datées d'un exercice figé : plus modifiables (`editImmo` propose "+ Correction en N+1"), pas de nouvelle ligne datée avant.
- Prêts : comptés au bilan seulement à partir du déblocage (`deblocagePret` : un mois avant la 1re échéance si pas noté). FEC : `deblocagesBanque` reconnaît les entrées de banque de déblocage (classées, ou pas classées avec un libellé "DEBLOC…" ou le montant d'un prêt saisi à 60 jours près) → 512 / 164 ; à l'IS, un prêt saisi sans entrée en face = versé directement pour l'achat (213 / 164), jamais les deux. Alerte "Banque négative" aussi sans bilan de départ (bouton vers le bilan du comptable). Carte Comptes : "Prêt pas encore saisi" ou "Banque négative" avec bouton.
- Conditions : année finie, année d'avant figée (ou = bilan du comptable), mois clôturés jusqu'à décembre, bilan équilibré, propriétaire. Ensuite : mois de l'exercice impossibles à rouvrir, bilan de départ verrouillé. Une donnée changée après coup : bandeau "ont changé après la clôture", l'écart se corrige sur l'année ouverte (PCG art. 1031-4 : opération enregistrée au 1er jour de la période non clôturée).
- Tâche "Clôturer l'exercice" à partir du 1er juin (clé `exo-AAAA`).

## À l'IR
- `aideDeclaration` (2072), `declaration2044`, `resultatAnnee` (simple : encaissé − dépenses − intérêts ; à l'IS il enlève aussi les travaux d'amélioration et déduit les amortissements).

## Fichier pour un comptable
- `contenuFEC` (figé si exercice clôturé) → `construireFEC` ; `aNouveaux` / `anDepuisFEC` ; `descriptifFEC` (description exigée par A47 A-1 XI, pas encore mise dans le pack) ; `exportFEC` (alerte sans SIREN) ; `packComptable` (zip : FEC + factures + CSV, zone de l'expert banque).
- Journaux AN / BQ / OD. Comptes : 512 banque, 706 loyers, 708 charges refacturées et ordures ménagères, 165 dépôts de garantie (reçus à l'entrée, rendus au départ), 455 apports et dépenses avancées par un associé, 164 emprunts (+ déblocage classé), 4181 loyers à recevoir, 487 loyers payés d'avance, 6811/28xx amortissements, 6611 intérêts (écart avec les tableaux de prêt contre 164), 695/444 impôt, 120/129/110/119/457 affectation du résultat, 213 → 21xx mise en service des biens, 471 écart du bilan d'ouverture.
- À l'IS le résultat du FEC = case 310 (vérifié par test123). À l'IR : mêmes règles de format, sans écritures d'inventaire.

## Check-list de conformité (audit du 11/12/2026)
Légende : OK = conforme ; CORRIGÉ = faux avant, corrigé le 11/12 (test123) ; À FAIRE = pas encore ; ? = pas vérifié sur une source officielle.

FEC (LPF art. L47 A, A47 A-1 lu sur Légifrance ; BOI-CF-IOR-60-40-20 lu sur bofip)
- OK 18 zones dans l'ordre, 1re ligne = noms des zones (A47 A-1 VII 1° et 4°).
- OK tabulation, CR LF (VI 1°) ; UTF-8 autorisé (XII 1°) ; dates AAAAMMJJ, virgule décimale, pas de séparateur de milliers (XII 2° et 4°).
- CORRIGÉ nom `SirenFECAAAAMMJJ` (IX) : l'ancien code gardait tout le texte du champ SIREN (sur GTP : le SIREN suivi de "(RCS …)") ; maintenant 9 chiffres seulement, sinon 000000000 + alerte.
- CORRIGÉ numérotation continue dans l'ordre chronologique (VII 1°) : avant, numéros donnés avant le tri par date.
- CORRIGÉ écritures de reprise des soldes en premiers numéros (VII 3°) : ajoutées (IS avec bilan de départ).
- CORRIGÉ FEC "après opérations d'inventaire" (VII 1°) : loyers à recevoir / payés d'avance, impôt, intérêts des tableaux, mise en service des biens, affectation du résultat ; le FEC donne le résultat de la liasse. Pas d'écriture de solde des comptes 6/7 (exclue).
- CORRIGÉ dépenses avancées par un associé (455, pas 512), remboursements, apports, déblocages de prêt, dépôts de garantie (165), loyers lus dans la banque sans paiement noté (manquaient).
- OK ValidDate = date de comptabilisation (pas de mode brouillard : BOI-CF-IOR-60-40-20 § 250). OK lettrage, auxiliaires, devises à blanc (autorisé).
- À FAIRE joindre `descriptifFEC` au pack comptable (A47 A-1 XI) ; PieceDate = date de l'opération, pas celle de la facture.

Inaltérabilité (PCG au 1/1/2026, ANC : art. 1031-3 caractère définitif, art. 1031-4 procédure de clôture)
- CORRIGÉ clôture définitive de l'exercice (avant : un mois clôturé pouvait toujours être rouvert par le propriétaire). Figé : comptes, liasse, FEC, empreinte, date et auteur.
- OK mois clôturés vérifiés aussi par le serveur (`cloturer`). À FAIRE côté serveur : refuser de rouvrir un mois d'un exercice figé et refuser de modifier `S.sci.exercices` (aujourd'hui seule l'appli à jour bloque).
- OK traçabilité : historique des modifications (qui, quand, "🤖 L'appli").
- À FAIRE ? conservation 10 ans des pièces et livres (C. com. art. L123-22) et 6 ans pour le fiscal (LPF art. L102 B) : les données restent dans l'appli, mais pas d'archive figée exportée chaque année (FEC + liasse + pièces) ni de garantie de durée écrite. Non revérifié en ligne.

Règles comptables et fiscales
- OK engagement des loyers (à recevoir / payés d'avance) ; À FAIRE charges à payer et charges constatées d'avance (dépenses à la date de paiement) ; ? article du PCG non relu.
- OK amortissement par composants, terrain jamais amorti, prorata la 1re année. ? frais d'acquisition : l'appli les amortit (50 ans) ; l'option "en charges" n'est pas proposée (À FAIRE, texte non relu).
- OK taux IS 15 % jusqu'à 42 500 € et conditions (CA ≤ 10 M€, capital entièrement libéré, détenu à 75 % au moins par des personnes physiques) : service-public F23575 (lu le 11/12). À FAIRE prorata du plafond si l'exercice n'a pas 12 mois.
- OK déficits : report en avant, 1 M€ + 50 % du bénéfice au-delà (CGI art. 209 I, non relu en ligne cette fois). Report en arrière (carry-back) : pas géré.
- CORRIGÉ montants des rappels d'acomptes (1er sur l'avant-dernier exercice, régularisé au 2e : BOI-IS-DECLA-20-10-10 § 120). OK seuil 3 000 €, pas d'acompte le 1er exercice, dates 15/03, 15/06, 15/09, 15/12, solde au 15/05 (service-public F23575).
- OK dépôts de garantie au passif (165), pas en recette. OK TEOM refacturée en produit (708).
- OK comptes courants d'associés (455), capital, report à nouveau, dividendes votés.

Liasse 2065 + 2033 (2033-SD 2025 lu sur impots.gouv)
- OK cases 2033-A/B/C listées plus haut ; CORRIGÉ ajout 176 et 182 ; À FAIRE 2033-D (déficits détaillés : en partie dans 2033-B), 2033-E (valeur ajoutée : sans objet sous le seuil de CVAE ?), 2033-F (associés : présent, sans adresse ni n° SIREN), 2033-G (filiales : sans objet), cases de la 2065 page 1 (montants donnés en clair) ; 195 (dettes à plus d'un an).
- Télétransmission : EFI (saisie en ligne gratuite sur l'espace professionnel) possible pour une SCI à l'IS au régime simplifié (fiche impots.gouv "téléprocédures des professionnels") : c'est la voie à garder, l'appli donne chaque case. EDI-TDFC (envoi du fichier) : seulement par un partenaire EDI déclaré auprès de la DGFiP ; pour que l'appli envoie elle-même, il faudrait devenir partenaire EDI (cahier des charges EDI-TDFC, tests) ou passer par un partenaire existant (payant, prix non vérifiés).

Obligations de la SCI sans comptable (rappels dans À faire)
- OK comptes annuels obligatoires pour une SCI à l'IS (service-public F31214). Dépôt au greffe : pas d'obligation pour une SCI (la page ne la cite pas parmi les sociétés tenues de déposer, sauf clause des statuts) ; ? à confirmer avec les statuts de GTP.
- CORRIGÉ assemblée : "au moins une fois par an" (C. civ. art. 1856, repris par service-public F31214), à la date des statuts (l'appli rappelle le 30/06) ; avant, le texte disait "obligatoire dans les 6 mois" (règle des SARL). PV d'AG : `pvAG`.
- OK 2065 (2e jour ouvré après le 1er mai + 15 jours en ligne : 20/05), acomptes et solde, taxe foncière, CFE (location nue en général non concernée), déclaration d'occupation (GMBI, avant le 1er juillet). OK pas de 2072 à l'IS.
- À FAIRE rappel des bénéficiaires effectifs (à la création et à chaque changement, pas chaque année) et du registre des décisions ; ? textes non relus.

Point TEOM (SCI à l'IR, nom propre)
- OK la 2044 / 2072 retirent toute la TEOM, même jamais demandée au locataire : c'est un impôt "incombant normalement à l'occupant", non déductible (BOI-RFPI-BASE-20-50 § 100, CGI art. 31 I 1° c). Seuls les frais de gestion de l'avis sont déductibles (même §) : à vérifier dans `declaration2044`. À l'IS, la TEOM non refacturée reste une charge (taxe foncière entière en 63512).

## Règles
- Toujours vérifier un taux, un seuil ou un numéro de case sur une source officielle (impots.gouv, service-public, BOFiP) avant de le coder, et le noter ici.
- Un calcul nouveau = un test avec des chiffres refaits à la main.
