# Organisation : qui fait quoi

L'appli devient un gros morceau de l'activité. Pour ne rien perdre et ne rien casser, le travail est découpé en **canaux** (sessions Claude séparées) et en **experts** (agents spécialisés appelés par le canal Appli).

## Les canaux (une session Claude chacun)

| Canal | Son travail | Ce qu'il ne fait jamais |
|---|---|---|
| **SCI · Appli** | Le code de l'appli, les tests, la mise en ligne, les fonctions serveur, la base. Seul canal qui modifie `index.html`, `supabase/`, `tests/` et publie. | Modifier les données d'un utilisateur réel sans l'accord écrit de Théo. |
| **SCI · GTP Invest** | La gestion de GTP INVEST au quotidien : saisir et vérifier les données (bilan du comptable, prêts, factures, locataires), mails (CAF, UDAF, notaire, Jean-Christophe), déclarations, documents. Mémoire : `docs/gtp.md`. | Toucher au code ou publier. Toucher un autre espace que GTP INVEST. |
| *Appli gestion SCI* (ancien canal) | Historique : l'appli a été construite de A à Z ici. On n'y travaille plus. | — |

Pour un nouveau grand sujet (lancement commercial, Stripe, CGV…), on ouvre un nouveau canal plutôt que d'alourdir un canal existant.

## Les experts (dans le canal Appli)

Définis dans `.claude/agents/`. Le canal Appli les appelle pour les changements de leur domaine, et **toujours** le relecteur avant une mise en ligne.

| Expert | Domaine | Mémoire |
|---|---|---|
| `compta-fiscal` | Amortissements, compte de résultat, bilan, impôt sur les sociétés, liasse 2065/2033, 2072, 2044, LMNP, FEC | `docs/compta.md` |
| `loyers` | Échéances, paiements, impayés, étalement, CAF et tutelle, quittances, relances, révisions, régularisation des charges | `docs/loyers.md` |
| `banque` | Banque branchée (Enable Banking, Pennylane en lecture seule), relier les virements aux loyers, classer entrées et sorties | `docs/banque.md` |
| `relecteur` | Relit le changement, lance les tests du domaine et la comparaison avant/après sur les données GTP. Ne modifie rien. | `REPRISE.md` (liste des tests) |

## Règles de coordination

1. **La mémoire, ce sont les fichiers**, pas les conversations : `CLAUDE.md` (règles), `docs/*.md` (par domaine), `JOURNAL.md` (historique et "À faire" de l'appli), `docs/gtp.md` (GTP). Ce qui n'est pas écrit est perdu.
2. **Un seul canal écrit le code et publie** : SCI · Appli. Avant de publier : `git fetch`, comparer `version.json` en ligne (une autre session a pu publier).
3. **GTP trouve un bug ou veut une fonction** : il l'ajoute dans `docs/demandes.md` (date, quoi, exemple réel, gêne) et prévient SCI · Appli (message entre sessions). SCI · Appli répond quand c'est en ligne, avec le lien.
4. **Avant chaque mise en ligne** : `node tests/test5.js`, les tests du domaine (liste dans `REPRISE.md`), et `node tests/avant_apres.js` (l'ancienne et la nouvelle version comparées sur une copie des vraies données GTP, sur ta machine, rien n'est écrit).
5. **Données réelles** : seulement l'espace concerné ; toute écriture avec aperçu et "OK" de Théo ; de préférence par l'appli elle-même ou le connecteur Claude "Gestion locative". Jamais les données de Max ou d'un autre utilisateur sans son accord.
6. **Un grand sujet = une session.** Quand un canal devient long, on en ouvre un nouveau : il relit les fichiers et repart proprement.
7. **En fin de session** : mettre à jour `JOURNAL.md` (Appli) ou `docs/gtp.md` (GTP), commit, push sur `ccr-6df8be48-11wmro`.

## Clés et accès d'un nouveau canal

- Les canaux tournent dans l'environnement cloud "Logements-" : la base Supabase est accessible sans `.env` (le jeton d'administration est ajouté tout seul par l'environnement). `python3 tests/sql.py "…"` et `sh tests/deploy_fn.sh <nom>` marchent tels quels.
- Mise en ligne (`./deploy.sh`) : besoin du jeton Cloudflare, enregistré comme secret réseau de l'environnement pour api.cloudflare.com (à saisir une fois par Théo).
- Les autres clés (IA, banque, Google, Brevo) sont déjà rangées comme secrets des fonctions serveur Supabase : pas besoin localement.
- Jamais de clé dans Git ni dans un message.

## Identifiants des canaux

(remplis à la création, pour les messages entre sessions)
- SCI · Appli : `session_0155eTxaF3qbRpFUPwZbCifB` — https://claude.ai/code/session_0155eTxaF3qbRpFUPwZbCifB
- SCI · GTP Invest : `session_0155eTxaaZr3Ksx7TagSUtCf` — https://claude.ai/code/session_0155eTxaaZr3Ksx7TagSUtCf
- Ancien canal (historique) : `session_0155eTxYBuGwQ9qGA7AWBDez`
