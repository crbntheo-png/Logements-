-- PAS ENCORE APPLIQUÉ EN BASE (préparé le 14/12/2026, relu et corrigé le 22/12/2026 par l'expert compta-fiscal).
-- Procédure (avant / après / retour arrière) : docs/compta.md, partie "Blocage serveur des exercices clôturés".
--   python3 tests/sql.py supabase/exercices_figes.sql          (retour arrière : supabase/exercices_figes_retour.sql)
--
-- Exercices clôturés pour de bon (SCI à l'IS) : le serveur refuse ce que seule l'appli à jour refusait jusqu'ici.
-- Règle : une écriture validée ne se modifie ni ne se supprime ; une opération qui tombe dans une période figée s'enregistre
-- au 1er jour de la période non clôturée, avec sa vraie date en mention (PCG art. 1031-3 et 1031-4, numérotation du
-- règlement ANC 2022-06, anciens art. 921-3 et 921-4 ; BOFiP BOI-BIC-DECLA-30-10-20-40 § 80 à 130).
-- Un exercice figé = une clé "AAAA" dans docs(meta/main).data->'sci'->'exercices' (écrite par cloturerExercice).
--
-- Ce que ça fait :
--  0. espaces : les colonnes de clôture des mois (cloture_jusqua, cloture_par, cloture_le) ne changent plus que par cloturer().
--     (Trou trouvé le 22/12 : la règle "espaces_renommer" laisse tout membre, même lecteur, les modifier directement.)
--  1. paiements et dépenses dont la date (ou le mois du loyer) tombe dans une année figée : ajout, modification, suppression ignorés
--     (même méthode que a_docs_cloture : l'écriture est ignorée sans erreur, le reste du lot passe, l'appli à jour le voit
--     car la ligne ne revient pas dans la réponse, et l'affiche).
--  2. lignes d'amortissement (immos) : ajouter, modifier ou supprimer une ligne mise en service pendant ou avant la dernière
--     année figée est ignoré (même règle que l'appli : editImmo, "+ Correction en N+1").
--  3. meta/main : les exercices figés ne peuvent ni disparaître ni changer (un vieux téléphone ou une vieille sauvegarde qui
--     renvoie des réglages sans eux ne les efface pas) : le serveur remet l'ancien contenu de chaque année figée et garde ce
--     qui est NOUVEAU (ex. archiveId ajouté après la clôture) et "vu". Le bilan de départ (sci.ouverture) ne change plus dès
--     qu'un exercice est figé. Le reste des réglages s'enregistre normalement. Supprimer meta/main : ignoré.
--  4. cloturer() : impossible de rouvrir un mois d'une année figée (ni de tout rouvrir).
--  5. fichiers : le FEC figé et l'archive annuelle (fichierId, archiveId) ne peuvent être ni modifiés ni supprimés,
--     ni leur contenu effacé du stockage (règle documents_supprimer).
-- Correction technique explicite (session SQL) : set app.cloture_off = '1' (comme pour les mois clôturés).
--
-- Risques :
--  - Écritures ignorées sans erreur : un téléphone pas à jour (ou le connecteur avant sa mise à jour) croit avoir enregistré ;
--    au rechargement la donnée revient comme avant (même comportement que pour les mois clôturés, déjà en ligne).
--    On n'utilise PAS d'erreur (raise) : une erreur ferait échouer tout le lot de 200 lignes, qui resterait dans la file
--    d'attente du téléphone et repartirait en boucle à chaque ouverture.
--  - Une vraie erreur sur une année figée ne se corrige plus que par une opération datée de l'année ouverte (c'est la règle
--    voulue) ou par une session SQL avec app.cloture_off.
--  - Coût : une lecture de la ligne meta/main par écriture de paiement, dépense, ligne d'amortissement ou fichier (clé primaire).
--  - Si la structure de S.sci.exercices change dans l'appli, ce fichier doit suivre.

begin;

-- 0. colonnes de clôture des mois : seulement par cloturer() (security definer : current_user = propriétaire de la fonction)
create or replace function public.espaces_cloture_garde() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.cloture_jusqua, new.cloture_par, new.cloture_le) is distinct from (old.cloture_jusqua, old.cloture_par, old.cloture_le) then
    raise exception 'La clôture des mois se change seulement avec cloturer()';
  end if;
  return new;
end $$;
drop trigger if exists a_espaces_cloture_garde on public.espaces;
create trigger a_espaces_cloture_garde before update on public.espaces for each row execute function public.espaces_cloture_garde();

create or replace function public.annees_figees(p_espace uuid) returns int[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(k::int), '{}')
  from public.docs d, jsonb_object_keys(coalesce(d.data->'sci'->'exercices', '{}'::jsonb)) k
  where d.espace_id = p_espace and d.coll = 'meta' and d.doc_id = 'main'
    and jsonb_typeof(d.data->'sci'->'exercices') = 'object' and k ~ '^\d{4}$'
$$;
revoke all on function public.annees_figees(uuid) from public, anon, authenticated; -- appelée seulement par les déclencheurs et cloturer() (security definer)

-- année d'une opération : sa date, à défaut le mois du loyer ; illisible = null (on ne bloque pas)
create or replace function public.annee_op(d jsonb) returns int language sql immutable as $$
  select case when x ~ '^\d{4}' then left(x, 4)::int end
  from (select coalesce(nullif(d->>'date', ''), d->>'mois', '') x) s
$$;

-- identifiants des fichiers figés (FEC et archive) d'un espace
create or replace function public.fichiers_figes(p_espace uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(v), '{}') from (
    select e.value->>'fichierId' v from public.docs d, jsonb_each(d.data->'sci'->'exercices') e
    where d.espace_id = p_espace and d.coll = 'meta' and d.doc_id = 'main' and jsonb_typeof(d.data->'sci'->'exercices') = 'object' and jsonb_typeof(e.value) = 'object'
    union
    select e.value->>'archiveId' from public.docs d, jsonb_each(d.data->'sci'->'exercices') e
    where d.espace_id = p_espace and d.coll = 'meta' and d.doc_id = 'main' and jsonb_typeof(d.data->'sci'->'exercices') = 'object' and jsonb_typeof(e.value) = 'object'
  ) s where v is not null and v <> ''
$$;
revoke all on function public.fichiers_figes(uuid) from public, anon, authenticated;

create or replace function public.docs_exercice_fige() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_esp uuid; v_coll text; v_figes int[]; v_max int; v_av int; v_ap int;
  o_ex jsonb; n_ex jsonb; k text;
begin
  if coalesce(current_setting('app.cloture_off', true), '') = '1' then return case when tg_op = 'DELETE' then old else new end; end if;
  v_coll := case when tg_op = 'DELETE' then old.coll else new.coll end;
  if v_coll not in ('paiements', 'depenses', 'immos', 'meta', 'fichiers') then return case when tg_op = 'DELETE' then old else new end; end if;
  v_esp := case when tg_op = 'DELETE' then old.espace_id else new.espace_id end;
  -- espace en cours de suppression (cascade) : on laisse faire
  if not exists (select 1 from public.espaces e where e.id = v_esp) then return case when tg_op = 'DELETE' then old else new end; end if;

  -- 3. réglages : les exercices figés et le bilan de départ ne bougent plus
  if v_coll = 'meta' then
    if tg_op = 'INSERT' then return new; end if;
    if old.doc_id <> 'main' then return case when tg_op = 'DELETE' then old else new end; end if;
    o_ex := old.data->'sci'->'exercices';
    if o_ex is null or jsonb_typeof(o_ex) <> 'object' or o_ex = '{}'::jsonb then return case when tg_op = 'DELETE' then old else new end; end if;
    if tg_op = 'DELETE' then return null; end if;
    n_ex := coalesce(new.data->'sci'->'exercices', '{}'::jsonb);
    if jsonb_typeof(n_ex) <> 'object' then n_ex := '{}'::jsonb; end if;
    for k in select jsonb_object_keys(o_ex) loop
      if jsonb_typeof(o_ex->k) = 'object' then
        -- ce qui existait reste tel quel ; ce qui est nouveau (archiveId…) et "vu" viennent de la nouvelle version
        n_ex := jsonb_set(n_ex, array[k], (case when jsonb_typeof(n_ex->k) = 'object' then n_ex->k else '{}'::jsonb end) || ((o_ex->k) - 'vu'));
      else
        n_ex := jsonb_set(n_ex, array[k], o_ex->k);
      end if;
    end loop;
    if jsonb_typeof(new.data) <> 'object' then new.data := old.data; end if;
    if new.data->'sci' is null or jsonb_typeof(new.data->'sci') <> 'object' then new.data := jsonb_set(new.data, '{sci}', coalesce(old.data->'sci', '{}'::jsonb)); end if;
    new.data := jsonb_set(new.data, '{sci,exercices}', n_ex);
    if old.data->'sci' ? 'ouverture' then new.data := jsonb_set(new.data, '{sci,ouverture}', old.data->'sci'->'ouverture'); end if;
    return new;
  end if;

  -- 5. FEC figé et archive annuelle : intouchables (un nouveau fichier s'ajoute librement)
  if v_coll = 'fichiers' then
    if tg_op = 'INSERT' then return new; end if;
    if old.doc_id = any(public.fichiers_figes(v_esp)) then
      if tg_op = 'DELETE' then return null; end if;
      if new.data is distinct from old.data then return null; end if;
    end if;
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  v_figes := public.annees_figees(v_esp);
  if coalesce(array_length(v_figes, 1), 0) = 0 then return case when tg_op = 'DELETE' then old else new end; end if;
  select max(x) into v_max from unnest(v_figes) x;
  if tg_op <> 'INSERT' then v_av := public.annee_op(old.data); end if;
  if tg_op <> 'DELETE' then v_ap := public.annee_op(new.data); end if;
  if tg_op = 'UPDATE' and new.data is not distinct from old.data then return new; end if;

  -- 2. lignes d'amortissement : date de mise en service pendant ou avant la dernière année figée
  if v_coll = 'immos' then
    if (v_av is not null and v_av <= v_max) or (v_ap is not null and v_ap <= v_max) then return null; end if;
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  -- 1. paiements et dépenses d'une année figée
  if (v_av is not null and v_av = any(v_figes)) or (v_ap is not null and v_ap = any(v_figes)) then
    return null;  -- année figée : l'écriture est ignorée, rien ne change
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists a_docs_exercice_fige on public.docs;
-- "a_docs_e…" : passe juste après a_docs_cloture et avant docs_auteur, docs_historiser, docs_suppression (rien n'est noté si c'est refusé)
create trigger a_docs_exercice_fige before insert or update or delete on public.docs for each row execute function public.docs_exercice_fige();

-- 5 bis. stockage : le contenu du FEC figé et de l'archive ne s'efface pas (même règle qu'en ligne aujourd'hui, + ce test)
create or replace function public.chemin_fige(p_nom text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.docs f
    where f.espace_id = public.photo_espace(p_nom) and f.coll = 'fichiers' and f.data->>'chemin' = p_nom
      and f.doc_id = any(public.fichiers_figes(f.espace_id)))
$$;
revoke all on function public.chemin_fige(text) from public, anon;
grant execute on function public.chemin_fige(text) to authenticated;
drop policy if exists documents_supprimer on storage.objects;
create policy documents_supprimer on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.est_editeur(public.photo_espace(name)) and not public.chemin_fige(name));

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
  if v_max is not null and (p_mois is null or p_mois < (v_max::text || '-12')) then
    raise exception 'L''exercice % est clôturé pour de bon : ses mois ne peuvent plus être rouverts', v_max;
  end if;
  select cloture_jusqua into v_avant from public.espaces where id = p_espace;
  update public.espaces set cloture_jusqua = p_mois, cloture_par = auth.uid(), cloture_le = now() where id = p_espace;
  insert into public.clotures_journal (espace_id, avant, apres, par) values (p_espace, v_avant, p_mois, auth.uid());
  return p_mois;
end $$;
revoke all on function public.cloturer(uuid, text) from public, anon;
grant execute on function public.cloturer(uuid, text) to authenticated;

commit;
