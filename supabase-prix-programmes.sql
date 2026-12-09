-- 09/12/2026 : PRIX PROGRAMMÉS (admin → onglet « Prix à venir »).
-- On prépare à l'avance un nouveau prix (prix de la fiche produit ou d'un conditionnement) avec sa date d'effet.
-- Chaque heure (à h05), la base applique les changements dont la date est arrivée (heure de Paris) :
-- le prix de la fiche / du conditionnement est remplacé, l'ancien prix est gardé pour l'historique.
-- Les promos en « prix promo » se recalculent toutes seules sur le nouveau prix (pricing.js).
-- À exécuter une fois dans Supabase → SQL Editor → New query → coller → Run.

create table if not exists prix_programmes (
  id uuid primary key default gen_random_uuid(),
  produit_id uuid not null references produits(id) on delete cascade,
  variante_id uuid references variantes_produit(id) on delete cascade, -- vide = prix de la fiche produit
  nouveau_prix numeric(10,2) not null check (nouveau_prix > 0),
  date_effet date not null,
  ancien_prix numeric(10,2),      -- rempli au moment de l'application
  applique_le timestamptz,        -- vide = pas encore appliqué
  created_at timestamptz not null default now()
);
-- Un seul changement en attente par prix et par date.
create unique index if not exists prix_programmes_unique
  on prix_programmes (produit_id, coalesce(variante_id, '00000000-0000-0000-0000-000000000000'::uuid), date_effet)
  where applique_le is null;

alter table prix_programmes enable row level security;
drop policy if exists "Prix programmés : admin" on prix_programmes;
create policy "Prix programmés : admin" on prix_programmes for all using (public.is_admin()) with check (public.is_admin());

-- Applique les changements arrivés à date. Appelée par la tâche planifiée (sans utilisateur) ou par un admin
-- (bouton « Appliquer maintenant »). Renvoie le nombre de prix modifiés.
create or replace function public.appliquer_prix_programmes()
returns integer language plpgsql security definer set search_path = public as $$
declare
  r record;
  n integer := 0;
  aujourdhui date := (now() at time zone 'Europe/Paris')::date;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Réservé aux administrateurs';
  end if;
  for r in
    select * from prix_programmes where applique_le is null and date_effet <= aujourdhui order by date_effet, created_at
  loop
    if r.variante_id is null then
      update prix_programmes set ancien_prix = (select prix_livraison from produits where id = r.produit_id) where id = r.id;
      update produits set prix_livraison = r.nouveau_prix where id = r.produit_id;
    else
      update prix_programmes set ancien_prix = (select prix_livraison from variantes_produit where id = r.variante_id) where id = r.id;
      update variantes_produit set prix_livraison = r.nouveau_prix where id = r.variante_id;
    end if;
    update prix_programmes set applique_le = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public.appliquer_prix_programmes() from public, anon;
grant execute on function public.appliquer_prix_programmes() to authenticated;

-- Tâche planifiée : toutes les heures à h05 (donc le 1er janvier vers 0 h 05, heure de Paris).
create extension if not exists pg_cron with schema extensions;
select cron.unschedule('appliquer-prix-programmes') where exists (select 1 from cron.job where jobname = 'appliquer-prix-programmes');
select cron.schedule('appliquer-prix-programmes', '5 * * * *', $$select public.appliquer_prix_programmes()$$);
