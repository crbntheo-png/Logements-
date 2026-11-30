-- 30/11/2026 : la liste des collections autorisées oubliait "prets" (ajoutée le 13/11 côté appli) : chaque prêt était refusé
-- par le serveur, et le lot entier d'enregistrements restait bloqué dans la file du téléphone. On ajoute aussi "immos" (amortissements).
alter table public.docs drop constraint if exists docs_coll_check;
alter table public.docs add constraint docs_coll_check check (coll = any (array['biens','baux','paiements','depenses','relances','rappels','taxes','meta','edl','fichiers','prets','immos']));

-- historique : les lignes d'amortissement aussi
CREATE OR REPLACE FUNCTION public.docs_historiser()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from public.espaces e where e.id = old.espace_id) then return coalesce(new, old); end if;
  if old.coll not in ('paiements', 'depenses', 'baux', 'biens', 'fichiers', 'taxes', 'relances', 'rappels', 'edl', 'prets', 'immos') then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' then
    if new.data is distinct from old.data then insert into public.docs_historique (espace_id, coll, doc_id, action, avant, apres, par, auto) values (old.espace_id, old.coll, old.doc_id, 'modif', old.data, new.data, auth.uid(), public.ecriture_auto()); end if;
    return new;
  end if;
  insert into public.docs_historique (espace_id, coll, doc_id, action, avant, par, auto) values (old.espace_id, old.coll, old.doc_id, 'suppr', old.data, auth.uid(), public.ecriture_auto());
  delete from public.docs_historique where le < now() - interval '60 days';
  return old;
end $function$

;
