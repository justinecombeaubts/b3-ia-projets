-- Compte facultatif « Être accompagné·e » (étape 2, pas dans le prototype de démo).
-- Projet Supabase en région UE. Connexion : supabase.auth.signInWithOtp({ email }) (lien magique, sans mot de passe).
-- On n'enregistre JAMAIS le CV : seulement le Pass coché par la personne.
create table public.passes (
  user_id uuid primary key references auth.users(id) on delete cascade,  -- supprimer le compte efface le Pass
  competences jsonb not null default '[]',      -- [{ "id": "DEV-FRONT", "preuve": "..." }]
  accord_compte_le timestamptz not null,        -- accord 1 : création du compte
  accord_contact_le timestamptz,                -- accord 2 (facultatif) : être contacté·e par un·e conseiller·e
  mis_a_jour_le timestamptz not null default now()
);
alter table public.passes enable row level security;

-- Chaque personne ne voit et ne modifie que son propre Pass.
create policy "lire son pass" on public.passes for select using (auth.uid() = user_id);
create policy "creer son pass" on public.passes for insert with check (auth.uid() = user_id);
create policy "modifier son pass" on public.passes for update using (auth.uid() = user_id);
create policy "supprimer son pass" on public.passes for delete using (auth.uid() = user_id);

-- Les conseiller·es (rôle « conseiller » dans app_metadata) ne voient que les personnes qui ont accepté d'être contactées.
create policy "conseillers : personnes ayant accepte le contact" on public.passes for select
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'conseiller' and accord_contact_le is not null);

-- Durée de conservation : supprimer les comptes inactifs depuis 12 mois (à planifier avec pg_cron).
-- delete from auth.users where last_sign_in_at < now() - interval '12 months';
