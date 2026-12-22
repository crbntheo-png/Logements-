-- Retour arrière de supabase/exercices_figes.sql : remet la base comme avant (état en ligne au 22/12/2026).
--   python3 tests/sql.py supabase/exercices_figes_retour.sql
-- Ne touche à aucune donnée : enlève seulement les déclencheurs et fonctions ajoutés, remet cloturer() et la règle
-- documents_supprimer d'avant.
begin;
drop trigger if exists a_docs_exercice_fige on public.docs;
drop trigger if exists a_espaces_cloture_garde on public.espaces;
drop policy if exists documents_supprimer on storage.objects;
create policy documents_supprimer on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.est_editeur(public.photo_espace(name)));
drop function if exists public.docs_exercice_fige();
drop function if exists public.espaces_cloture_garde();
drop function if exists public.chemin_fige(text);
drop function if exists public.fichiers_figes(uuid);
drop function if exists public.annee_op(jsonb);
-- cloturer() d'avant (supabase/cloture.sql), puis annees_figees qu'elle n'utilise plus
create or replace function public.cloturer(p_espace uuid, p_mois text) returns text
language plpgsql security definer set search_path = public as $$
declare v_avant text;
begin
  if not exists (select 1 from public.membres m where m.espace_id = p_espace and m.user_id = auth.uid() and m.role = 'proprietaire') then
    raise exception 'Seul le propriétaire de l''espace peut clôturer ou rouvrir un mois';
  end if;
  if p_mois is not null and p_mois !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Mois invalide'; end if;
  if p_mois is not null and p_mois >= to_char(now() at time zone 'Europe/Paris', 'YYYY-MM') then
    raise exception 'On ne peut clôturer que des mois terminés';
  end if;
  select cloture_jusqua into v_avant from public.espaces where id = p_espace;
  update public.espaces set cloture_jusqua = p_mois, cloture_par = auth.uid(), cloture_le = now() where id = p_espace;
  insert into public.clotures_journal (espace_id, avant, apres, par) values (p_espace, v_avant, p_mois, auth.uid());
  return p_mois;
end $$;
revoke all on function public.cloturer(uuid, text) from public, anon;
grant execute on function public.cloturer(uuid, text) to authenticated;
drop function if exists public.annees_figees(uuid);
commit;
