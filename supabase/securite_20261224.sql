-- Audit de sécurité du 24/12/2026 — corrections de la base (PAS ENCORE APPLIQUÉ en production).
-- À appliquer avec : python3 tests/sql.py supabase/securite_20261224.sql  (après relecture)
-- Rien ici ne change ce que fait l'appli : elle ne fait aucune de ces actions directement.

-- 1. Un "lecteur" pouvait modifier l'espace (nom, cree_par…) : la règle disait "membre de l'espace".
--    L'appli ne modifie jamais la table espaces directement (la clôture passe par cloturer()).
drop policy if exists espaces_renommer on public.espaces;
create policy espaces_renommer on public.espaces for update to authenticated
  using (public.est_editeur(id)) with check (public.est_editeur(id));
revoke update on public.espaces from anon, authenticated;
grant update (nom) on public.espaces to authenticated;

-- 2. Un "lecteur" pouvait annuler les invitations : réservé à ceux qui peuvent inviter (ou à la personne invitée).
drop policy if exists invitations_annuler on public.invitations;
create policy invitations_annuler on public.invitations for delete to authenticated
  using (public.est_editeur(espace_id) or lower(email) = lower(auth.jwt() ->> 'email'));

-- 3. (Choix du propriétaire, laissé en commentaire) un associé "membre" peut inviter quelqu'un qui aura les mêmes droits
--    que lui. Pour réserver les invitations au propriétaire, décommenter :
-- drop policy if exists invitations_creer on public.invitations;
-- create policy invitations_creer on public.invitations for insert to authenticated with check (public.est_proprietaire(espace_id));

-- 4. TRUNCATE (vider une table) ne respecte pas les règles RLS : personne d'autre que le serveur n'en a besoin.
do $$ declare t record; begin
  for t in select c.relname from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') loop
    execute format('revoke truncate on public.%I from anon, authenticated', t.relname);
  end loop;
end $$;
alter default privileges in schema public revoke truncate on tables from anon, authenticated;

-- 5. Les files d'envoi HTTP du serveur (pg_net) gardent un moment les en-têtes envoyés (clé Brevo, clé des tâches planifiées)
--    et les réponses : lisibles en SQL par anon/authenticated. Pas exposé par l'API aujourd'hui (schéma net non publié),
--    mais rien ne doit dépendre de ce réglage. Les fonctions du serveur (SECURITY DEFINER, propriétaire postgres) gardent l'accès.
revoke all on all tables in schema net from anon, authenticated;
revoke execute on all functions in schema net from anon, authenticated;
revoke usage on schema net from anon, authenticated;
-- Même chose pour les appels web "http" (extension pgsql-http) : seul banque_brancher (SECURITY DEFINER) s'en sert.
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig from pg_proc p where p.pronamespace = 'extensions'::regnamespace and p.proname like 'http%' loop
    execute format('revoke execute on function %s from anon, authenticated, public', f.sig);
  end loop;
end $$;

-- 6. Document à signer : un membre ne doit pouvoir que le ranger ou l'annuler ; "signé" vient seulement de l'espace locataire (serveur).
drop policy if exists sigd_modifier on public.signatures_distance;
create policy sigd_modifier on public.signatures_distance for update to authenticated
  using (public.est_editeur(espace_id))
  with check (public.est_editeur(espace_id) and statut = any (array['range', 'annule']));

-- Vérification après application :
-- select policyname, cmd, qual, with_check from pg_policies where tablename in ('espaces','invitations','signatures_distance');
-- select has_table_privilege('authenticated','net._http_response','select'), has_table_privilege('anon','public.docs','truncate');
