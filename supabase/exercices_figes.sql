-- PAS ENCORE APPLIQUÉ EN BASE (préparé le 14/12/2026 par l'expert compta-fiscal). À relire par le relecteur avant de l'appliquer :
--   python3 tests/sql.py supabase/exercices_figes.sql
--
-- Exercices clôturés pour de bon (SCI à l'IS) : le serveur refuse ce que seule l'appli à jour refusait jusqu'ici
-- (PCG art. 1031-3 caractère définitif, art. 1031-4 procédure de clôture).
-- Un exercice figé = une clé "AAAA" dans docs(meta/main).data->'sci'->'exercices' (écrite par cloturerExercice).
--
-- Ce que ça fait :
--  1. paiements et dépenses dont la date (ou le mois du loyer) tombe dans une année figée : ajout, modification, suppression ignorés
--     (même méthode que a_docs_cloture : l'écriture est ignorée, rien n'est cassé, le reste du lot passe).
--     En pratique déjà couvert par les mois clôturés, SAUF si le propriétaire rouvre les mois : d'où le point 4.
--  2. lignes d'amortissement (immos) : modifier ou supprimer une ligne datée d'une année figée, ou en ajouter une datée
--     d'une année figée ou d'avant, est ignoré (comme l'appli : "+ Correction en N+1").
--  3. meta/main : les exercices figés ne peuvent ni disparaître ni changer (un vieux téléphone qui renvoie des réglages
--     sans eux, ou avec d'autres chiffres, ne les efface pas) : le serveur remet l'ancien contenu de chaque année figée et
--     garde ce qui est NOUVEAU (ex. archiveId ajouté après la clôture) et "vu" (bandeau "C'est noté"). Le bilan de départ
--     (sci.ouverture) ne change plus dès qu'un exercice est figé. Le reste des réglages s'enregistre normalement.
--  4. cloturer() : impossible de rouvrir un mois d'une année figée (ni de tout rouvrir).
--  5. fichiers : le FEC figé et l'archive annuelle (fichierId, archiveId) ne peuvent être ni modifiés ni supprimés.
-- Correction technique explicite (session SQL) : set app.cloture_off = '1' (comme pour les mois clôturés).
--
-- Risques :
--  - Écritures ignorées sans erreur : un téléphone pas à jour croit avoir enregistré ; au rechargement la donnée revient
--    comme avant (même comportement que pour les mois clôturés, déjà en ligne).
--  - Une vraie erreur sur une année figée ne se corrige plus que par une opération datée de l'année ouverte (c'est la règle
--    voulue) ou par une session SQL avec app.cloture_off.
--  - Coût : une lecture de la ligne meta/main par écriture de paiement, dépense, ligne d'amortissement ou fichier (clé primaire).
--  - Si la structure de S.sci.exercices change dans l'appli, ce fichier doit suivre.

create or replace function public.annees_figees(p_espace uuid) returns int[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(k::int), '{}')
  from public.docs d, jsonb_object_keys(coalesce(d.data->'sci'->'exercices', '{}'::jsonb)) k
  where d.espace_id = p_espace and d.coll = 'meta' and d.doc_id = 'main'
    and jsonb_typeof(d.data->'sci'->'exercices') = 'object' and k ~ '^\d{4}$'
$$;
revoke all on function public.annees_figees(uuid) from public, anon, authenticated; -- appelée seulement par le déclencheur et cloturer() (security definer)

create or replace function public.docs_exercice_fige() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_esp uuid; v_coll text; v_figes int[]; v_max int; v_av int; v_ap int;
  o_ex jsonb; n_ex jsonb; k text; v_id text;
begin
  if coalesce(current_setting('app.cloture_off', true), '') = '1' then return case when tg_op = 'DELETE' then old else new end; end if;
  v_coll := case when tg_op = 'DELETE' then old.coll else new.coll end;
  if v_coll not in ('paiements', 'depenses', 'immos', 'meta', 'fichiers') then return case when tg_op = 'DELETE' then old else new end; end if;
  v_esp := case when tg_op = 'DELETE' then old.espace_id else new.espace_id end;
  -- espace en cours de suppression : on laisse faire
  if not exists (select 1 from public.espaces e where e.id = v_esp) then return case when tg_op = 'DELETE' then old else new end; end if;

  -- 3. réglages : les exercices figés et le bilan de départ ne bougent plus
  if v_coll = 'meta' then
    if tg_op = 'INSERT' or old.doc_id <> 'main' then return case when tg_op = 'DELETE' then old else new end; end if;
    o_ex := old.data->'sci'->'exercices';
    if o_ex is null or jsonb_typeof(o_ex) <> 'object' or o_ex = '{}'::jsonb then return case when tg_op = 'DELETE' then old else new end; end if;
    if tg_op = 'DELETE' then return null; end if;
    n_ex := coalesce(new.data->'sci'->'exercices', '{}'::jsonb);
    if jsonb_typeof(n_ex) <> 'object' then n_ex := '{}'::jsonb; end if;
    for k in select jsonb_object_keys(o_ex) loop
      -- ce qui existait reste tel quel ; ce qui est nouveau (archiveId…) et "vu" viennent de la nouvelle version
      n_ex := jsonb_set(n_ex, array[k], (case when jsonb_typeof(n_ex->k) = 'object' then n_ex->k else '{}'::jsonb end) || ((o_ex->k) - 'vu'));
    end loop;
    if new.data->'sci' is null or jsonb_typeof(new.data->'sci') <> 'object' then new.data := jsonb_set(new.data, '{sci}', coalesce(old.data->'sci', '{}'::jsonb)); end if;
    new.data := jsonb_set(new.data, '{sci,exercices}', n_ex);
    if old.data->'sci' ? 'ouverture' then new.data := jsonb_set(new.data, '{sci,ouverture}', old.data->'sci'->'ouverture'); end if;
    return new;
  end if;

  v_figes := public.annees_figees(v_esp);
  if coalesce(array_length(v_figes, 1), 0) = 0 then return case when tg_op = 'DELETE' then old else new end; end if;

  -- 5. FEC figé et archive annuelle : intouchables
  if v_coll = 'fichiers' then
    if tg_op = 'INSERT' then return new; end if;
    v_id := old.doc_id;
    if exists (select 1 from public.docs d, jsonb_each(d.data->'sci'->'exercices') e
               where d.espace_id = v_esp and d.coll = 'meta' and d.doc_id = 'main'
                 and (e.value->>'fichierId' = v_id or e.value->>'archiveId' = v_id)) then
      if tg_op = 'DELETE' then return null; end if;
      if new.data is distinct from old.data then return null; end if;
    end if;
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  -- 1 et 2. année de l'opération (date, ou mois du loyer) ; lignes d'amortissement : date de mise en service
  if tg_op <> 'INSERT' then v_av := nullif(left(coalesce(nullif(old.data->>'date', ''), old.data->>'mois', ''), 4), '')::int; end if;
  if tg_op <> 'DELETE' then v_ap := nullif(left(coalesce(nullif(new.data->>'date', ''), new.data->>'mois', ''), 4), '')::int; end if;
  select max(x) into v_max from unnest(v_figes) x;
  if v_coll = 'immos' and tg_op = 'INSERT' then
    if v_ap is not null and v_ap <= v_max then return null; end if;
    return new;
  end if;
  if (v_av is not null and v_av = any(v_figes)) or (v_ap is not null and v_ap = any(v_figes)) then
    if tg_op = 'UPDATE' and new.data is not distinct from old.data then return new; end if;
    return null;  -- année figée : l'écriture est ignorée, rien ne change
  end if;
  return case when tg_op = 'DELETE' then old else new end;
exception when invalid_text_representation then
  return case when tg_op = 'DELETE' then old else new end;  -- date illisible : on ne bloque pas
end $$;
drop trigger if exists a_docs_exercice_fige on public.docs;
create trigger a_docs_exercice_fige before insert or update or delete on public.docs for each row execute function public.docs_exercice_fige();

-- 4. cloturer() : même fonction qu'avant (supabase/cloture.sql) + refus de rouvrir un mois d'une année figée
create or replace function public.cloturer(p_espace uuid, p_mois text) returns text
language plpgsql security definer set search_path = public as $$
declare v_avant text; v_max int;
begin
  if not exists (select 1 from public.membres m where m.espace_id = p_espace and m.user_id = auth.uid() and m.role = 'proprietaire') then
    raise exception 'Seul le propriétaire de l''espace peut clôturer ou rouvrir un mois';
  end if;
  if p_mois is not null and p_mois !~ '^\d{4}-(0[1-9]|1[0-2])$' then raise exception 'Mois invalide'; end if;
  if p_mois is not null and p_mois >= to_char(now() at time zone 'Europe/Paris', 'YYYY-MM') then
    raise exception 'On ne peut clôturer que des mois terminés';
  end if;
  select max(x) into v_max from unnest(public.annees_figees(p_espace)) x;
  if v_max is not null and (p_mois is null or p_mois < v_max::text || '-12') then
    raise exception 'L''exercice % est clôturé pour de bon : ses mois ne peuvent plus être rouverts', v_max;
  end if;
  select cloture_jusqua into v_avant from public.espaces where id = p_espace;
  update public.espaces set cloture_jusqua = p_mois, cloture_par = auth.uid(), cloture_le = now() where id = p_espace;
  insert into public.clotures_journal (espace_id, avant, apres, par) values (p_espace, v_avant, p_mois, auth.uid());
  return p_mois;
end $$;
revoke all on function public.cloturer(uuid, text) from public, anon;
grant execute on function public.cloturer(uuid, text) to authenticated;
