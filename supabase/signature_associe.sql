-- PV d'assemblée signé à distance par un associé (lien privé #signer=JETON, sans compte) : une ligne de signatures_distance
-- par associé, bail_id = 'ag-AAAA' (année des comptes). Le jeton n'est jamais gardé en clair : seule son empreinte SHA-256.
-- La fonction "locataire" (actions voir_sig / signer_sig) retrouve la ligne par cette empreinte.
alter table public.signatures_distance add column if not exists jeton_hash text check (jeton_hash is null or length(jeton_hash) = 64);
create unique index if not exists signatures_distance_jeton on public.signatures_distance (jeton_hash) where jeton_hash is not null;
