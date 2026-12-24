-- Synchro sans perte, côté serveur — PRÉPARÉ, PAS APPLIQUÉ (24/12/2026).
--
-- Aujourd'hui (index.html, ecrireSupabase) : avant d'écrire, l'appli relit la fiche sur le serveur ; si elle a changé depuis la
-- version sur laquelle la modif a été faite, elle fusionne champ par champ, puis écrit (upsert). Il reste une toute petite fenêtre
-- (quelques dixièmes de seconde) entre cette relecture et l'écriture : si un autre appareil écrit la même fiche exactement à ce
-- moment-là, son changement peut encore être écrasé. Et "le plus récent gagne" se fie à l'heure du téléphone (maj_le envoyé par l'appli).
--
-- Ce fichier ferme la fenêtre : une écriture "seulement si la fiche n'a pas bougé" (comparer-puis-écrire, dans une transaction,
-- ligne verrouillée), avec maj_le = heure du serveur. Ce qui a bougé n'est pas écrit et revient dans "conflits" (version actuelle
-- du serveur) : l'appli refusionne et renvoie. Rien n'est jamais écrasé ni supprimé sans que la version vue soit la bonne.
--
-- Les règles existantes restent : RLS (security invoker), mois clôturés et exercices figés (déclencheurs a_docs_cloture,
-- a_docs_exercice_fige : une ligne refusée ne revient pas dans "ecrits", comme aujourd'hui), auteur, historique, x-auto (même requête).
--
-- Pour brancher côté appli (pas fait) : garder le maj_le de chaque fiche lue (chargement, temps réel, réponse d'écriture) à côté de
-- `synced`, l'envoyer comme "vu" dans la file, appeler rpc("docs_ecrire_si", { p_espace, p_lignes }) au lieu de upsert/delete,
-- et pour chaque conflit : fusion3(base, mien, conflit.data) puis renvoi avec vu = conflit.maj_le (2 ou 3 essais au plus).
--
-- Appliquer : python3 tests/sql.py supabase/sync_20261224.sql   (puis tester avec tests/test154.js)

create or replace function public.docs_ecrire_si(p_espace uuid, p_lignes jsonb)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  l jsonb; v_coll text; v_doc text; v_vu timestamptz; v_cur record; v_trouve boolean; v_ret record;
  ecrits jsonb := '[]'::jsonb; conflits jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) > 500 then raise exception 'lignes invalides'; end if;
  for l in select value from jsonb_array_elements(p_lignes) loop
    v_coll := l->>'coll'; v_doc := l->>'doc_id'; v_vu := nullif(l->>'vu', '')::timestamptz;
    select d.data, d.maj_le into v_cur from public.docs d where d.espace_id = p_espace and d.coll = v_coll and d.doc_id = v_doc for update;
    v_trouve := found;
    -- la fiche a bougé depuis la version vue (ou a été créée ailleurs) : on n'écrit pas, on renvoie ce que le serveur a
    if (v_trouve and (v_vu is null or v_cur.maj_le <> v_vu)) or (not v_trouve and v_vu is not null and coalesce((l->>'suppr')::boolean, false)) then
      conflits := conflits || jsonb_build_object('coll', v_coll, 'doc_id', v_doc, 'data', case when v_trouve then v_cur.data end, 'maj_le', case when v_trouve then v_cur.maj_le end);
      continue;
    end if;
    if coalesce((l->>'suppr')::boolean, false) then
      delete from public.docs d where d.espace_id = p_espace and d.coll = v_coll and d.doc_id = v_doc returning d.coll, d.doc_id into v_ret;
      if found then ecrits := ecrits || jsonb_build_object('coll', v_coll, 'doc_id', v_doc, 'suppr', true); end if;
    elsif v_trouve then
      update public.docs d set data = l->'data', maj_le = now() where d.espace_id = p_espace and d.coll = v_coll and d.doc_id = v_doc
        returning d.data, d.maj_le into v_ret;
      if found then ecrits := ecrits || jsonb_build_object('coll', v_coll, 'doc_id', v_doc, 'data', v_ret.data, 'maj_le', v_ret.maj_le); end if;
    else
      -- fiche nouvelle : si quelqu'un l'a créée en même temps, rien n'est écrasé (elle revient en conflit à l'essai suivant)
      insert into public.docs (espace_id, coll, doc_id, data, maj_le) values (p_espace, v_coll, v_doc, l->'data', now())
        on conflict (espace_id, coll, doc_id) do nothing returning data, maj_le into v_ret;
      if found then ecrits := ecrits || jsonb_build_object('coll', v_coll, 'doc_id', v_doc, 'data', v_ret.data, 'maj_le', v_ret.maj_le);
      else
        select d.data, d.maj_le into v_cur from public.docs d where d.espace_id = p_espace and d.coll = v_coll and d.doc_id = v_doc;
        if found then conflits := conflits || jsonb_build_object('coll', v_coll, 'doc_id', v_doc, 'data', v_cur.data, 'maj_le', v_cur.maj_le); end if;
      end if;
    end if;
  end loop;
  return jsonb_build_object('ecrits', ecrits, 'conflits', conflits);
end $$;

revoke all on function public.docs_ecrire_si(uuid, jsonb) from public, anon;
grant execute on function public.docs_ecrire_si(uuid, jsonb) to authenticated;
