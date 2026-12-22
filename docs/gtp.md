# GTP INVEST (mémoire du canal SCI · GTP Invest)

Les données personnelles (noms complets, e-mails, numéros CAF, SIREN, associés) ne sont pas recopiées ici : elles sont dans l'appli (espace GTP INVEST) et s'y lisent avec le connecteur Claude "Gestion locative" ou `python3 tests/sql.py`.

## L'espace
- Espace "GTP INVEST" dans l'appli (le vrai). Une "Copie GTP compta" existe aussi depuis le 30/11 : ne pas la confondre.
- SCI à l'impôt sur les sociétés. Gérant : Théo.
- Expert-comptable actuel : Jean-Christophe. Sa mission : logiciel collaboratif, comptabilité, liasse fiscale, PV d'assemblée générale. Pas compris : biens sur impots.gouv ("Gérer mes biens immobiliers"), paiement de la taxe foncière et de la CFE.
- Prix du comptable : 2026 = 855,36 € TTC (712,80 € HT : 509,14 compta + 203,66 AG). 2027 = 1 200 € TTC annoncés dans son mail du 10/10/2026 (fil "Signature du 19/10.") : 1 000 € pour la compta + 200 € pour l'approbation des comptes, ramenés en TTC, sans forfait par bien en plus.
- Objectif : l'appli fait 2026 en parallèle, on compare case par case avec sa liasse, et on arrête le comptable en 2027 si c'est identique.

## Points d'attention sur les locataires
- Beauchamps · 41 : pas une tutelle. C'est une MJAGBF (mesure d'aide à la gestion du budget familial) suivie par une déléguée de l'UDAF de la Manche, qui ne gère que les prestations (dont l'APL). Aide CAF versée directement à la SCI à partir du loyer de décembre 2026 ; l'APL de novembre arrive à l'UDAF en décembre, qui la reversera à la SCI.
- Loyer du 41 : 612 €/mois hors charges. Preuves : compte du notaire (prorata 19-30/10/2026 = 244,80 € = 612 x 12/30) et bordereau CAF de janvier 2026 (612 € versés à l'ancien propriétaire ; 594 € en décembre 2025). Bail de 2015 : 500 € indexé (IRL T3 2014 = 125,24). Point faible : l'indexation IRL seule donnerait environ 580 € fin 2025 ; demander à l'ancien propriétaire s'il y a eu un avenant à 612 €.
- Les 2 bordereaux CAF du 41 sont rangés dans l'appli comme "Quittance décembre 2025 / janvier 2026" sur Beauchamps · 43 : mauvais logement et mauvais nom, à corriger.
- Beauchamps · 43 : étalement en cours (50 €/mois en plus du loyer dès décembre 2026).
- Agon · RDC gauche : départ prévu en juin 2027.
- Agon · 3e : e-mail du locataire inconnu.

## Règles de ce canal
- Ne jamais toucher au code de l'appli ni publier : un bug ou un besoin → `docs/demandes.md` + message au canal SCI · Appli.
- Toute écriture dans les données : aperçu à Théo et "OK" avant ; de préférence par l'appli (liens directs) ou le connecteur Claude "Gestion locative". En SQL seulement si rien d'autre ne marche, sur l'espace GTP uniquement, et noté ci-dessous.
- Aucun e-mail envoyé : brouillons Gmail seulement, Théo envoie.
- Messages rédigés pour Théo : ton oral, guillemets droits, pas de gras.

## Journal des changements faits dans les données
- 21/12/2026 ("go" de Théo, par SQL) : Beauchamps 41 et 43 : dateAchat 2026-10-19 et année de construction "avant 2011" (annee 2010, anneeSrc saisi ; contrat de prêt : "maison ancienne") pour la contribution sur les revenus locatifs. Brouillon Gmail au comptable (CRL 2025 déclarée ? acompte ~313 € du 15/12/2026 payé ?), pas envoyé. Agon : année de construction toujours vide (l'appli la cherchera peut-être via les numéros de DPE).
- 15/12/2026 ("Oui" de Théo, par SQL) : part d'ordures ménagères 2026 d'Antoine passée de 97 € à 98 € (montant réellement versé), part SCI 18,33 → 17,33 €. Ne jamais supprimer ni délier son paiement de 500 € de novembre/décembre relié au virement de 598 € (sinon double comptage).
- 15/12/2026 ("OK ordures" de Théo, par SQL, historique gardé) : bail de Sofiane `sansTeom` = 2026-12-15 (ordures ménagères jamais demandées) ; part 2026 d'Antoine (Agon RDC droite) payée le 03/12 (97 € calculés, 98 € versés). Emma : bail mobilité, exclue par l'appli. Paiement de 98 € d'Antoine rangé à tort en avance sur le loyer de janvier 2027 (doc tx1146457169380127-2027-01) retiré le 15/12 avec l'accord de Théo : les 98 € du virement du 03/12 sont la part d'ordures ménagères.
- 07/12/2026 (OK de Théo, par SQL, historique de l'appli gardé) : Agon : DPE sur les 3 fiches logement (3e : E, RDC droite : D, RDC gauche : E ; attestations 2026, valables jusqu'au 27/07/2035), surfaces 42 / 36 / 32,5 m², prix d'achat 190 000 € du 13/10/2023 réparti selon la surface (72 217,20 / 61 900,45 / 55 882,35), date d'achat ; Beauchamps 43 : prix 51 000 € (moitié de 102 000 €). 7 documents ajoutés (4 DPE, avis de taxe foncière sur les 3 lots). Taxe foncière Agon 2026 : 1 550 € dont 354 € d'ordures ménagères, répartie selon la surface (589,14 / 504,98 / 455,88 ; ordures 134,55 / 115,33 / 104,12), parts des locataires recalculées avec la même règle que l'appli (au prorata des jours).
- 01/12/2026 : rien modifié dans les données. Brouillon Gmail de réponse à l'UDAF (loyer 612 € + justificatifs, demande du justificatif de l'APL de novembre), à relire et envoyer par Théo.
- 30/11/2026 : Beauchamps · 41 paramétré (tutelle, CAF directe dès décembre, novembre versé à la tutelle) et n° de tiers CAF de la SCI (par SQL, historique de l'appli gardé).

## À faire (GTP)
- [ ] **Après la version b988bd2 (11/12)** : fusionner les 35 dépenses en double (Compta › Dépenses › "Tout fusionner") ; Sofiane : cocher "Ne jamais lui demander la taxe d'ordures ménagères" ; Antoine : ordures 2026 "Il a payé" au 03/12 (98 € versés, 97 € calculés) ; classer les entrées de 13 500 € et 6 000 € d'octobre ; créer le dossier Drive "Factures à trier", le partager avec l'appli (Docs › + Ajouter un dossier) et y mettre la facture annuelle SAUR, l'échéancier EDF et les avis d'assurance. Liasse 2026 : saisie gratuite possible sur l'espace professionnel impots.gouv, l'appli donne chaque case.
- [ ] **Bilan 2025 et amortissements** : demander à Jean-Christophe le bilan 2025, la liasse 2025 et le tableau des amortissements, puis dans l'appli : Compta › Comptable › "Repartir du bilan du comptable" et carte Amortissements › "Repartir du tableau du comptable". Regarder le délai de fin dans la lettre de mission.
- [ ] **Prêts** : saisir les prêts (Compta › Emprunts › + Prêt, ou importer le tableau de la banque), puis "Voir et ventiler" les 8 échéances (environ 1 540 €).
  - Prêts 03 et 04 (Beauchamps) : tableaux définitifs reçus le 15/12 (Drive "00 - À trier", à ranger dans Beauchamps › Banque). Identiques : 48 000 €, 3,70 %, reste dû 47 660,78 €, 319,78 €/mois assurance comprise (2,43 €) à partir du 05/01/2027. Reste à demander à Johan : pourquoi 253,43 € prélevés le 06/11 au lieu de 273,21 €.
- [ ] **CAF Beauchamps · 41** : noter le montant de l'aide dès qu'il est connu (fiche › "Nouveau montant") ; vérifier en janvier que le virement de la CAF se relie tout seul à décembre ; prévenir la CAF du changement de propriétaire si ce n'est pas fait ; loyer de novembre (dû par la tutelle) pas reçu au 30/11.
- [ ] **Factures** : Compta › Dépenses › "📎 Ajouter les factures", puis "📦 Pack pour le comptable" ; dire si la copie dans le Drive marche.
- [ ] **Avenants n° 1** (Beauchamps 41 et 43 : ordures ménagères dans les charges dès janvier 2027 ; 41 : 623,09 €/mois, 43 : 526,67 €/mois) : textes des mails rédigés le 07/12, Théo les envoie depuis l'appli (UDAF en copie pour le 41). Reste : récupérer les avenants signés et les ranger dans l'appli.
- [x] **Taxe foncière Agon 2026** : faite le 07/12. L'avis n'a qu'une ligne pour l'immeuble : il n'existe pas de détail par local, réparti selon la surface.
- Taxe sur les logements vacants Agon (2025 et 2026, 1 169 € en 2026) : contestée les deux années, ne pas la mettre dans l'appli tant que la réclamation n'est pas tranchée.
- [ ] **CAF Steve (43)** : attestation de loyer + demande de versement direct remplies le 10/12 (formulaires officiels caf.fr, PDF dans le Drive, dossier "43 rue Saint Georges"). Théo signe, joint le RIB et envoie. Ensuite : noter l'aide dans l'appli dès le 1er versement et recalculer ce que Steve paie. "À jour" coché non (315 € de novembre étalés).
- [ ] Date d'achat de Beauchamps 41 et 43 (19/10/2026) pas notée sur les fiches.
- [ ] **Ordures ménagères Beauchamps 2026** : montants lus sur un scan peu lisible (133 € et 140 €), à confirmer.
- [ ] **Anciens locataires** à créer dans l'historique du bon logement (fiche logement › + Ancien locataire).
- [ ] **Dossier Drive "02 - GTP Invest"** : le partager avec le compte de lecture de l'appli (étapes dans JOURNAL.md, Historique du 18/11), puis Docs › + Ajouter un dossier.
