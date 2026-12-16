# Compta et fiscalité (mémoire de l'expert `compta-fiscal`)

## VERDICT (14/12/2026) : l'appli peut-elle faire seule la compta de GTP INVEST (SCI à l'IS) sans expert-comptable ?
**Pas encore pour 2026, probablement oui pour 2027**, à 3 conditions : bilan 2025 repris et vérifié, comparaison case par case avec la liasse 2026 du comptable (mai 2027), et la contribution sur les revenus locatifs (CRL) traitée.
- Sur les 12 travaux annuels du comptable : **8 faits par l'appli** (classement des opérations de banque, écritures de fin d'année, amortissements, impôt et acomptes, compte de résultat, bilan avec contrôle, liasse 2033-A/B/C case par case, FEC conforme + clôture figée + archive 10 ans), **3 en partie** (2033-D/E/F et 2065 page 1 données en clair ; PV d'AG préparé mais à signer ; dépôt : à recopier sur impots.gouv), **1 absent** (CRL, voir plus bas).
- Fait tout seul : loyers encaissés, dus et payés d'avance ; dépenses classées depuis la banque ; intérêts d'après les tableaux de prêt ; dotations ; IS 15 %/25 % et déficits ; acomptes et solde avec rappels ; charges payées d'avance et charges à payer proposées ("C'est bon") ; bilan qui doit s'équilibrer ; liasse ; FEC ; clôture définitive ; archive .zip ; rappels AG, registre, bénéficiaires effectifs, CFE.
- Reste à Théo (gestes) : 1) Compta › Comptable › "Repartir du bilan du comptable" › "📄 Lire le PDF du comptable" avec la liasse 2025, vérifier, Enregistrer (refusé si actif ≠ passif) ; 2) carte Amortissements › "Repartir du tableau du comptable" ; 3) saisir le prêt 01 (montant) ; 4) classer les opérations de banque qui restent et fusionner les doublons ; 5) en janvier 2027 : "🧾 Fin d'année 2026" › C'est bon ; 6) avril-mai 2027 : comparer la liasse de l'appli avec celle du comptable, AG avant la date des statuts (bouton "Date de mes statuts"), PV signé dans le registre ; 7) "Bénéficiaires effectifs : C'est fait" s'ils sont déclarés.
- Manque encore dans l'appli : **CRL** (contribution annuelle sur les revenus locatifs, CGI art. 234 nonies à 234 quindecies, due par les sociétés à l'IS pour les locaux achevés depuis 15 ans au moins, exonération si loyers ≤ 1 830 € par local : lu dans la notice 2033-NOT-SD 2026 ; taux et formulaire pas encore vérifiés ; Agon et Beauchamps sont sans doute concernés) ; annexes 2033-D à G complètes ; cases de la 2065 page 1 ; envoi automatique (EDI : seulement via un partenaire, payant) ; option frais d'achat en charges ; prorata du plafond de 15 % si l'exercice n'a pas 12 mois ; report en arrière des déficits ; plus-value en cas de vente ; rapport de gestion. Lecture IA d'un bilan scanné : prête mais pas en ligne. Blocage serveur des exercices clôturés : prêt, pas appliqué.
- Risques : le gérant signe et répond de la déclaration ; une erreur = rectification, intérêts de retard et majorations (montants non revérifiés ici). Sans comptable, personne ne relit : l'appli calcule mais ne connaît que ce qui est saisi (une facture oubliée, un prêt mal saisi = mauvais chiffres). Le contrôle actif = passif attrape les oublis d'argent, pas une mauvaise catégorie.
- Recommandation : garder le comptable pour 2026 (déjà payé), faire 2026 en parallèle et comparer case par case en mai 2027 ; régler la CRL dans l'appli avant ; si tout concorde (écart < 10 € par case), arrêter le comptable pour l'exercice 2027 (économie annoncée : 1 200 € TTC par an) en gardant éventuellement une relecture ponctuelle.


Tout est dans `index.html` (chercher les noms avec grep). Tests : test117 (amortissements), test119 (comptes annuels IS), test123 (FEC et clôture d'exercice), test125 (bilan de départ lu dans le PDF, fin d'année, archive, rappels), test127 (bilan trouvé et lu tout seul dans le Drive), test42 (prêts), test111 (2044/2072), test116 (PV d'AG), test29 / test53 / test72 (compta générale).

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
- Pas géré : rapport de gestion.

## Bilan de départ lu dans le PDF — `ouvertureComptes(lu)`, `lireBilanComptable`, `lignesPdf`, `lireBilanLignes`, `champsDepuisCases`, `equilibreOuverture`, `defautsOuverture`
- Texte du PDF (pdf.js, lignes reconstituées par hauteur) : numéro de case puis montant (liasse 2033-A), sinon libellé puis montants (bilan des comptes annuels ; actif : brut, amortissements, net si brut − amort. = net ; passif : colonne N). Montants entre parenthèses = négatifs. Année : "clos le JJ/MM/AAAA".
- IA en dernier recours (scan) : action "bilan" de `supabase/functions/ia` (schéma `S_BILAN`, une propriété cXXX par case) — **préparée, PAS déployée** ; l'appli ne l'appelle que si le serveur répond `lit_bilan: true` (nouvelle version), sinon "recopie à la main". Sans ce garde-fou, l'ancienne fonction aurait pris l'action inconnue pour une analyse du Drive (crédit consommé).
- Cases (2033-A-SD 2026, impots.gouv 2033-sd_5394.pdf, relu le 14/12) : 028/030 immobilisations corporelles brut/amort., 068 clients, 072 autres créances, 092 charges constatées d'avance, 084 disponibilités, 110/112 totaux actif ; 120 capital, 124 à 140 réserves et assimilés, 134 report, 136 résultat, 142 total I, 154 provisions, 156 emprunts, 164 avances reçues, 166 fournisseurs, 169 dettes fiscales et sociales, 172 comptes courants d'associés, 173 autres dettes, 175 produits constatés d'avance, 180 total. ? Total III : 174 sur l'extraction 2026, 176 sur le 2025 (l'appli affiche 176) : à revoir sur le PDF lui-même.
- Dépôts de garantie : retirés de la case 173 (ou 156) où le comptable les a mis, parce que l'appli les compte d'après les baux (165).
- Écran de vérification : cases lues surlignées ; "Équilibré : actif = passif" en direct ; **Enregistrer refusé si l'écart ≥ 1 €**. Sans PDF, biens/amortissements/loyers dus/payés d'avance sont proposés d'après l'appli (et suivent l'année tapée). Nouveaux champs gardés : immoBrut, immoAmort, clients, chargesAvance (092), fournisseurs (166), pca, luPdf.

### Bilan trouvé tout seul dans le Drive — 16/12/2026 (test127, fait par l'expert banque)
- `bilansVus()` : PDF vus par l'appli (documents rangés + Drive lu, `papiersVus`) dont le nom dit "comptes annuels", "bilan", "liasse", "2065" ou "2033" (ou dont le texte déjà lu dit COMPTES ANNUELS / 2033 A SD / BILAN SIMPLIFIE / BILAN ACTIF), pas un DPE ; année = la plus grande du nom avant l'année en cours ; un nom qui n'a que des années ≥ l'année en cours est écarté. Tri : année, puis comptes annuels / liasse avant "bilan".
- `lireBilanComptable()` : d'abord ces fichiers (3 au plus), téléchargés et lus (`lireBilanBlob`), puis l'écran de vérification s'ouvre rempli ("N montants lus dans "nom du fichier"", bouton "Pas le bon ? Choisir le PDF"). Sinon : formulaire + message "Pas de bilan du comptable dans ton Drive : choisis le PDF" [📄 Choisir le PDF] (`lireBilanComptable(1)`, le sélecteur ne s'ouvre qu'au geste). `ouvertureComptes()` sans bilan de départ saisi lance cette lecture toute seule si un bilan est vu. Tâche "📋 Bilan AAAA trouvé dans ton Drive" [Lire] (`bilanATrouver` : IS, propriétaire, pas de bilan de départ, rien de clôturé). **Rien n'est enregistré sans "Enregistrer"** (contrôle actif = passif inchangé).
- `lireBilanBlob` : 40 pages, d'abord les lignes à numéros de cases seules (`lireBilanLignes(L, true)` : la liasse est souvent vers la page 18 des comptes annuels), sinon la lecture au libellé des 6 premières pages. Dans les comptes annuels de GTP (BRET'ALLIANCE), les pages 5-6 du bilan ont des chiffres dessinés sans texte (pdf.js rend des morceaux vides) : seule la liasse (page 18) se lit. Avant, "Lire le PDF du comptable" ne lisait que 6 pages : rien n'était trouvé dans ce PDF.
- **Numéros des dettes selon le millésime** : la 2033-A-SD 2026 de ce PDF (TELEDEC) numérote 169 "dont TVA" / 172 dettes fiscales et sociales, 173 comptes courants d'associés, 175 autres dettes, 174 produits constatés d'avance (ce n'est pas la numérotation notée plus haut pour 2033-sd_5394). `lireBilanLignes` range désormais ces lignes d'après leur LIBELLÉ (dettes fiscales → champ 169, comptes courants → 172, autres dettes → 173, constatés d'avance → 175, valeur du dernier numéro de la ligne). À revoir par l'expert compta sur le formulaire officiel (la liasse 2026 que l'appli produit utilise peut-être encore l'ancienne numérotation).
- GTP (lecture seule, 16/12, vrai PDF "Comptes annuels 2025_signed.pdf" lu avec pdf.js sur une copie des données) : tâche "📋 Bilan 2025 trouvé dans ton Drive" ; écran rempli : 2025, biens 260 843 (028 260 828 + financières 040 15), amortissements 17 677, banque 7 247, capital 30, report −15 249, résultat −10 505, emprunts 257 657 (258 667 − 1 010 de dépôts de garantie d'après les baux), comptes courants 17 470, déficits 25 754 ; "Équilibré : actif = passif = 250 413 €". Impôt 2025 : 0. Rien enregistré.

## Fin d'année : charges payées d'avance et charges à payer — `propositionsRegul`, `regulAnnee`, `regulAVoir`, `regulFinAnnee`, `ajouterRegul`, `dateDansLibelle`
- Règle : BOI-BIC-CHG-10-30-10 (bofip, lu le 14/12) § 60 (charge engagée non payée à la clôture : retranchée du résultat, compte de tiers) et § 130 (charges payées d'avance : déduites de l'exercice qu'elles concernent) ; § 80 : une charge à payer oubliée ne se déduit pas l'année suivante.
- Proposé tout seul : assurance PNO / loyers impayés payée une fois par an (aucun autre paiement de la même sorte à moins de 300 jours), couverture 12 mois à partir du paiement, si au moins un quart déborde sur N+1 (seuil = choix de l'appli, pas une règle) → 486, prorata en jours ; paiement de janvier à juin N+1 dont le libellé donne une date de N (ex. "FACTURE 28/12/2026", "DECEMBRE 2026", "T4 2026") → 408. "+ Une autre dépense" : à la main (date de fin de couverture, ou "concerne N").
- Compté seulement après "C'est bon" (`S.sci.regul[N] = { ok, le, lignes, exclus, ajouts, sig }`) ; une nouvelle proposition après coup → "à vérifier" ; clôture de l'exercice refusée tant que c'est à vérifier. Repris au 1er janvier N+1 (extourne). Année du bilan du comptable : 092 et 166 de son bilan repris au 1er janvier (compte 658).
- Résultat (cases 242/244 selon la catégorie), bilan (092 actif, 166 passif), liasse, FEC (CCA/CAP au 31/12, EXC au 01/01, à-nouveaux 486/408), figé avec la clôture (`cr.regul`). Pas fait : intérêts courus entre la dernière échéance et le 31/12.
- Intérêts des tableaux de prêt : seulement pour les années après `anDepartComptes()` (bilan du comptable, sinon tableau d'amortissements repris, sinon l'année avant le 1er loyer noté) : l'année du comptable n'est pas refaite. Déblocage de prêt pas classé : il faut "DEBLOC" dans le libellé ou le montant d'un prêt saisi (un reliquat de 168,69 € n'en est plus un).

## Archive annuelle — `archiveExercice`, `fecPourExport`, `htmlDocument`
- À la clôture : .zip "Comptes-AAAA/" = FEC figé (relu dans le document rangé), description du FEC, liasse, bilan, compte de résultat, amortissements (HTML), PV signé rangé (sinon projet à signer), liste des pièces (CSV : dépenses et justificatif, loyers), LISEZ-MOI (date, auteur, empreinte, conservation). Rangé dans les Documents (`compta/`, `exercices[AAAA].archiveId`), bouton "⬇️ Télécharger", et dans le menu de la carte Comptes.
- Conservation : livres, pièces justificatives et comptes annuels 10 ans à partir de la clôture (service-public F10029, C. com. art. L123-22). Les factures restent dans l'appli (pas copiées dans l'archive).
- `packComptable` prend le FEC par `fecPourExport` (figé si clôturé) : seul changement dans la zone de l'expert banque.

## Blocage serveur des exercices clôturés — `supabase/exercices_figes.sql` (PAS appliqué)
- Trigger `a_docs_exercice_fige` + `cloturer()` modifiée : paiements/dépenses d'une année figée ignorés ; immos (ajout daté ≤ dernière année figée, modif d'une ligne datée d'une année figée) ignorés ; meta/main : les exercices figés gardent leur contenu (nouvelles clés comme archiveId et "vu" acceptées), bilan de départ figé ; FEC et archive (fichiers) intouchables ; impossible de rouvrir un mois d'une année figée. Essayé sur un PostgreSQL 16 local avec un schéma réduit (tous les cas ci-dessus) ; pas sur Supabase.
- Risque : écriture ignorée sans message (comme les mois clôturés) ; correction possible seulement par une opération de l'année ouverte ou `set app.cloture_off = '1'` en SQL.

## Rappels — dans `taches()`
- AG à la date des statuts : `S.sci.agAvant` ("MM-JJ", 30/06 par défaut), bouton "Date de mes statuts" (C. civ. art. 1856).
- Registre : après l'AG, "mettre le PV signé dans le registre" (registre spécial coté et paraphé ou électronique avec signature avancée : décret 78-704 art. 45, legifrance ; service-public F31216).
- Bénéficiaires effectifs : "déclarés ?" puis, si les associés ou le gérant changent (`sigAssocies`, empreinte sans nom), "dans les 30 jours, 35,36 €" (service-public F36703), boutons "C'est fait" / guichet unique.
- CFE : seulement si un bail meublé (ou local pro/commercial à 100 000 € de loyers et plus) ; location nue de logements : pas concernée ; paiement au 15 décembre (service-public F23547) ; boutons espace pro / "Pas concernée" (`S.sci.cfe`).
- IS sans bilan de départ : "Acompte … à vérifier" aux 4 dates, bouton "Lire le bilan du comptable".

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
- À FAIRE joindre `descriptifFEC` au pack comptable (A47 A-1 XI ; il est dans l'archive annuelle) ; PieceDate = date de l'opération, pas celle de la facture.

Inaltérabilité (PCG au 1/1/2026, ANC : art. 1031-3 caractère définitif, art. 1031-4 procédure de clôture)
- CORRIGÉ clôture définitive de l'exercice (avant : un mois clôturé pouvait toujours être rouvert par le propriétaire). Figé : comptes, liasse, FEC, empreinte, date et auteur.
- OK mois clôturés vérifiés aussi par le serveur (`cloturer`). PRÊT (pas appliqué) côté serveur : `supabase/exercices_figes.sql` (refus de rouvrir un mois d'un exercice figé, `S.sci.exercices` et le bilan de départ protégés, écritures d'une année figée ignorées).
- OK traçabilité : historique des modifications (qui, quand, "🤖 L'appli").
- FAIT archive annuelle à la clôture (.zip rangé + téléchargement) ; conservation 10 ans à partir de la clôture (service-public F10029, lu le 14/12). Garantie de durée du stockage : pas écrite.

Règles comptables et fiscales
- OK engagement des loyers (à recevoir / payés d'avance) ; FAIT charges à payer et charges constatées d'avance (BOI-BIC-CHG-10-30-10 § 60, § 130, lu le 14/12), proposées puis validées ; ? article du PCG non relu.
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
- OK 2065 (2e jour ouvré après le 1er mai + 15 jours en ligne : 20/05), acomptes et solde, taxe foncière, CORRIGÉ CFE (location nue de logements jamais concernée, meublé oui : F23547), déclaration d'occupation (GMBI, avant le 1er juillet). OK pas de 2072 à l'IS. À FAIRE CRL (contribution sur les revenus locatifs, sociétés à l'IS, locaux de plus de 15 ans) : pas gérée.
- FAIT rappels bénéficiaires effectifs (F36703 : 30 jours après un changement) et registre des décisions (décret 78-704 art. 45) ; AG à la date des statuts.

Point TEOM (SCI à l'IR, nom propre)
- OK la 2044 / 2072 retirent toute la TEOM, même jamais demandée au locataire : c'est un impôt "incombant normalement à l'occupant", non déductible (BOI-RFPI-BASE-20-50 § 100, CGI art. 31 I 1° c). Seuls les frais de gestion de l'avis sont déductibles (même §) : à vérifier dans `declaration2044`. À l'IS, la TEOM non refacturée reste une charge (taxe foncière entière en 63512).

## Règles
- Toujours vérifier un taux, un seuil ou un numéro de case sur une source officielle (impots.gouv, service-public, BOFiP) avant de le coder, et le noter ici.
- Un calcul nouveau = un test avec des chiffres refaits à la main.
