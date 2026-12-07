# GTP INVEST (mémoire du canal SCI · GTP Invest)

Les données personnelles (noms complets, e-mails, numéros CAF, SIREN, associés) ne sont pas recopiées ici : elles sont dans l'appli (espace GTP INVEST) et s'y lisent avec le connecteur Claude "Gestion locative" ou `python3 tests/sql.py`.

## L'espace
- Espace "GTP INVEST" dans l'appli (le vrai). Une "Copie GTP compta" existe aussi depuis le 30/11 : ne pas la confondre.
- SCI à l'impôt sur les sociétés. Gérant : Théo.
- Expert-comptable actuel : Jean-Christophe. Sa mission : logiciel collaboratif, comptabilité, liasse fiscale, PV d'assemblée générale. Pas compris : biens sur impots.gouv ("Gérer mes biens immobiliers"), paiement de la taxe foncière et de la CFE.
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
- 01/12/2026 : rien modifié dans les données. Brouillon Gmail de réponse à l'UDAF (loyer 612 € + justificatifs, demande du justificatif de l'APL de novembre), à relire et envoyer par Théo.
- 30/11/2026 : Beauchamps · 41 paramétré (tutelle, CAF directe dès décembre, novembre versé à la tutelle) et n° de tiers CAF de la SCI (par SQL, historique de l'appli gardé).

## À faire (GTP)
- [ ] **Bilan 2025 et amortissements** : demander à Jean-Christophe le bilan 2025, la liasse 2025 et le tableau des amortissements, puis dans l'appli : Compta › Comptable › "Repartir du bilan du comptable" et carte Amortissements › "Repartir du tableau du comptable". Regarder le délai de fin dans la lettre de mission.
- [ ] **Prêts** : saisir les prêts (Compta › Emprunts › + Prêt, ou importer le tableau de la banque), puis "Voir et ventiler" les 8 échéances (environ 1 540 €).
- [ ] **CAF Beauchamps · 41** : noter le montant de l'aide dès qu'il est connu (fiche › "Nouveau montant") ; vérifier en janvier que le virement de la CAF se relie tout seul à décembre ; prévenir la CAF du changement de propriétaire si ce n'est pas fait ; loyer de novembre (dû par la tutelle) pas reçu au 30/11.
- [ ] **Factures** : Compta › Dépenses › "📎 Ajouter les factures", puis "📦 Pack pour le comptable" ; dire si la copie dans le Drive marche.
- [ ] **Avenants n° 1** (Beauchamps 41 et 43 : ordures ménagères dans les charges dès janvier 2027 ; 41 : 623,09 €/mois, 43 : 526,67 €/mois) : textes des mails rédigés le 07/12, Théo les envoie depuis l'appli (UDAF en copie pour le 41). Reste : récupérer les avenants signés et les ranger dans l'appli.
- [ ] **Taxe foncière Agon 2026** : récupérer la page "détail par local" de l'avis (impots.gouv › Espace professionnel › Consulter › Avis d'imposition) et remplacer la répartition à parts égales.
- [ ] **Ordures ménagères Beauchamps 2026** : montants lus sur un scan peu lisible (133 € et 140 €), à confirmer.
- [ ] **Anciens locataires** à créer dans l'historique du bon logement (fiche logement › + Ancien locataire).
- [ ] **Dossier Drive "02 - GTP Invest"** : le partager avec le compte de lecture de l'appli (étapes dans JOURNAL.md, Historique du 18/11), puis Docs › + Ajouter un dossier.
