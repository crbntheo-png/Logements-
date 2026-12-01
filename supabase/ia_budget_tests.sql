-- Budget IA : les comptes de test (…@gestion-test.fr) ont leur propre compteur, à part des vrais utilisateurs.
-- Vrais utilisateurs : tout le budget (IA_BUDGET_MOIS, 3 $). Comptes de test : 2/3 de ce budget (2 $), sans jamais bloquer les vrais.
-- Astuce : pour un compte de test, 'global_cout' = dépense des tests × 1,5 (donc bloqué à 2/3 du budget) ; rien à changer dans la fonction serveur.
create or replace function public.ia_test(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select lower(email) like '%@gestion-test.fr' from auth.users where id = u), false);
$$;
create or replace function public.ia_etat(u uuid) returns json
language sql security definer set search_path = public as $$
  with t as (select public.ia_test(u) as test)
  select json_build_object(
    'jour', coalesce((select nb from ia_usage where user_id = u and jour = current_date), 0),
    'mois', coalesce((select sum(nb) from ia_usage where user_id = u and date_trunc('month', jour) = date_trunc('month', current_date)), 0),
    'jour_doc', coalesce((select nb_doc from ia_usage where user_id = u and jour = current_date), 0),
    'mois_doc', coalesce((select sum(nb_doc) from ia_usage where user_id = u and date_trunc('month', jour) = date_trunc('month', current_date)), 0),
    'jour_q', coalesce((select nb_q from ia_usage where user_id = u and jour = current_date), 0),
    'mois_q', coalesce((select sum(nb_q) from ia_usage where user_id = u and date_trunc('month', jour) = date_trunc('month', current_date)), 0),
    'global_cout', (select case when t.test then 3 * s / 2 else s end from (
       select coalesce(sum(i.cout), 0)::bigint s from ia_usage i
       where date_trunc('month', i.jour) = date_trunc('month', current_date) and public.ia_test(i.user_id) = t.test) x),
    'test', t.test)
  from t;
$$;
revoke all on function public.ia_test(uuid), public.ia_etat(uuid) from public, anon, authenticated;
grant execute on function public.ia_test(uuid), public.ia_etat(uuid) to service_role;
