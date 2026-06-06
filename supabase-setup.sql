-- ============================================================
-- MARCUS VANCE — Setup complet Supabase
-- Exécuter dans l'éditeur SQL de Supabase
-- ============================================================

-- ─── TABLES ─────────────────────────────────────────────────

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  phone text,
  country text,
  address text,
  avatar_url text,
  plan text default 'member',
  license_key text,
  node_id text,
  contribution_score integer default 0,
  created_at timestamptz default now()
);

create table if not exists license_keys (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  max_activations integer default 1,
  activations_count integer default 0,
  created_at timestamptz default now()
);

create table if not exists license_activations (
  id uuid primary key default gen_random_uuid(),
  license_key_id uuid references license_keys(id),
  user_id uuid references auth.users(id),
  node_id text,
  created_at timestamptz default now()
);

create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  excerpt text,
  category text,
  min_contribution integer default 0,
  created_at timestamptz default now()
);

create table if not exists course_sections (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references courses(id) on delete cascade,
  title text not null,
  sort_order integer default 0,
  created_at timestamptz default now()
);

create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  section_id uuid references course_sections(id) on delete cascade,
  title text not null,
  content text,
  video_url text,
  duration_min integer,
  sort_order integer default 0,
  created_at timestamptz default now()
);

create table if not exists lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  lesson_id uuid references lessons(id) on delete cascade,
  completed_at timestamptz default now(),
  unique(user_id, lesson_id)
);

create table if not exists podcasts (
  id uuid primary key default gen_random_uuid(),
  series_title text not null,
  episode_title text not null,
  episode_number integer default 1,
  audio_url text not null,
  duration_sec integer,
  description text,
  category text,
  min_contribution integer default 0,
  created_at timestamptz default now()
);

create table if not exists favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  item_id uuid not null,
  item_type text not null,
  created_at timestamptz default now(),
  unique(user_id, item_id, item_type)
);

create table if not exists app_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  device_model text,
  device_os text,
  device_os_version text,
  app_version text,
  opened_at timestamptz default now()
);

create table if not exists user_locations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  city text,
  country text,
  ip text,
  updated_at timestamptz default now()
);

create table if not exists device_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  token text unique not null,
  platform text,
  device_model text,
  app_version text,
  active boolean default true,
  last_seen_at timestamptz default now(),
  registered_at timestamptz default now(),
  uninstalled_at timestamptz
);

create table if not exists download_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  item_id uuid not null,
  item_type text not null,
  downloaded_at timestamptz default now()
);

create table if not exists content_views (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  item_id uuid not null,
  item_type text not null,
  viewed_at timestamptz default now()
);

-- ─── TRIGGER: Auto-créer profil à l'inscription ──────────────

create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ─── RLS: Sécurité par utilisateur ───────────────────────────

alter table profiles enable row level security;
create policy "Users manage own profile" on profiles
  for all using (auth.uid() = id);

alter table lesson_progress enable row level security;
create policy "Users manage own progress" on lesson_progress
  for all using (auth.uid() = user_id);

alter table favorites enable row level security;
create policy "Users manage own favorites" on favorites
  for all using (auth.uid() = user_id);

alter table courses enable row level security;
create policy "Anyone can read courses" on courses for select using (true);

alter table course_sections enable row level security;
create policy "Anyone can read sections" on course_sections for select using (true);

alter table lessons enable row level security;
create policy "Anyone can read lessons" on lessons for select using (true);

alter table podcasts enable row level security;
create policy "Anyone can read podcasts" on podcasts for select using (true);

alter table license_keys enable row level security;
create policy "Anyone can read license keys" on license_keys for select using (true);

-- ─── CONTENU DE DÉMONSTRATION ────────────────────────────────

-- Clés de licence de test
insert into license_keys (key, max_activations) values
  ('MV-TEST-0001', 10),
  ('MV-TEST-0002', 10),
  ('MV-TEST-0003', 5)
on conflict do nothing;

-- Cours
insert into courses (slug, title, excerpt, category, min_contribution) values
  ('marketing-digital-fondamentaux', 'Marketing Digital — Les Fondamentaux', 'Maîtrisez les bases du marketing digital pour développer votre audience en ligne.', 'Marketing', 0),
  ('funnels-conversion', 'Funnels de Conversion — De 0 à 100K', 'Construisez des tunnels de vente qui convertissent et génèrent des revenus prévisibles.', 'Funnels', 0),
  ('business-en-ligne', 'Lancer son Business en Ligne', 'Du concept à la première vente : le guide complet pour entrepreneur débutant.', 'Business', 0),
  ('content-marketing-avance', 'Content Marketing Avancé', 'Créez du contenu qui attire, engage et convertit votre audience cible.', 'Content', 25),
  ('mindset-entrepreneur', 'Mindset de l''Entrepreneur Performant', 'Développez la psychologie des grands entrepreneurs pour dépasser vos limites.', 'Mindset', 25),
  ('email-marketing-automation', 'Email Marketing & Automation', 'Construisez des séquences email automatisées qui vendent pendant que vous dormez.', 'Marketing', 50),
  ('reseaux-sociaux-croissance', 'Réseaux Sociaux — Croissance Organique', 'Passez de 0 à 10 000 abonnés engagés avec des stratégies éprouvées.', 'Content', 50)
on conflict (slug) do nothing;

-- Sections de cours (pour "Marketing Digital — Les Fondamentaux")
with course as (select id from courses where slug = 'marketing-digital-fondamentaux')
insert into course_sections (course_id, title, sort_order)
select id, s.title, s.ord from course, (values
  ('Introduction au Marketing Digital', 1),
  ('Les Piliers du Marketing Online', 2),
  ('Stratégie et Mise en Œuvre', 3),
  ('Analytics et Optimisation', 4)
) as s(title, ord)
on conflict do nothing;

-- Leçons (section 1 du cours Marketing)
with section as (
  select cs.id from course_sections cs
  join courses c on c.id = cs.course_id
  where c.slug = 'marketing-digital-fondamentaux'
  and cs.title = 'Introduction au Marketing Digital'
)
insert into lessons (section_id, title, content, duration_min, sort_order)
select id, l.title, l.content, l.dur, l.ord from section, (values
  ('Qu''est-ce que le Marketing Digital ?', '# Qu''est-ce que le Marketing Digital ?

Le marketing digital englobe toutes les actions marketing réalisées sur des supports numériques.

## Les canaux principaux

- **SEO** — Référencement naturel sur les moteurs de recherche
- **SEA** — Publicité payante (Google Ads, Meta Ads)
- **Social Media** — Présence sur les réseaux sociaux
- **Email Marketing** — Communication directe avec vos prospects
- **Content Marketing** — Création de contenu à valeur ajoutée

## Pourquoi le marketing digital ?

L''avantage principal : **la mesurabilité**. Contrairement au marketing traditionnel, chaque action est trackable et optimisable en temps réel.

> *"Le marketing digital n''est pas une option, c''est une nécessité."* — Marcus Vance', 8, 1),
  ('L''Écosystème Digital en 2024', '# L''Écosystème Digital en 2024

## Les chiffres clés

- 5,4 milliards d''utilisateurs internet dans le monde
- 4,9 milliards d''utilisateurs des réseaux sociaux
- 65% des achats commencent par une recherche en ligne

## Les plateformes qui dominent

**Pour le B2C :**
- Instagram, TikTok, YouTube
- Google (SEO + Ads)
- Facebook

**Pour le B2B :**
- LinkedIn
- Google Search
- Email

## Votre priorité

Choisissez **2 canaux maximum** au départ. La dispersion est l''ennemi de la croissance.', 12, 2),
  ('Définir Votre Audience Cible', '# Définir Votre Audience Cible

## Le Buyer Persona

Un buyer persona est une représentation semi-fictive de votre client idéal.

### Questions essentielles :
1. Qui est-il ? (âge, profession, revenus)
2. Quels sont ses problèmes ?
3. Quels sont ses objectifs ?
4. Où consomme-t-il son information ?
5. Qu''est-ce qui le motive à acheter ?

## L''erreur classique

Trop de entrepreneurs veulent cibler "tout le monde". Résultat : ils ne touchent personne.

**Plus votre niche est précise, plus votre message est fort.**

## Exercice pratique

Décrivez votre client idéal en 5 phrases. Donnez-lui un prénom. Cette personne doit être réelle dans votre esprit.', 15, 3)
) as l(title, content, dur, ord)
on conflict do nothing;

-- Podcasts
insert into podcasts (series_title, episode_title, episode_number, audio_url, duration_sec, description, category, min_contribution) values
  ('Marcus Intelligence', 'Comment j''ai généré 100K€ en 90 jours', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 2700, 'Dans cet épisode, Marcus décrypte les stratégies exactes qui lui ont permis d''atteindre 100 000€ de revenus en seulement 3 mois. Méthodes, outils, mindset — tout est révélé.', 'Business', 0),
  ('Marcus Intelligence', 'Le Secret des Entrepreneurs qui Réussissent', 2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', 2100, 'Après avoir interviewé 50 entrepreneurs à 7 chiffres, Marcus partage le dénominateur commun de leur succès. Ce n''est pas ce que vous pensez.', 'Mindset', 0),
  ('Marcus Intelligence', 'Funnels qui Convertissent à 30%', 3, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', 3300, 'Analyse détaillée d''un funnel qui convertit 3 visiteurs sur 10 en clients payants. Marcus décompose chaque étape et explique le pourquoi de chaque élément.', 'Funnels', 0),
  ('Business Hacks', 'Automatiser son Business en 7 Étapes', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', 1800, 'Comment construire un système qui tourne sans vous 80% du temps. Les 7 automatisations indispensables pour tout entrepreneur sérieux.', 'Business', 0),
  ('Business Hacks', 'Email Marketing : de 0 à 50K Abonnés', 2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', 2400, 'La stratégie complète pour construire une liste email qualifiée et monétisable. Marcus partage ses templates et séquences qui ont généré des millions.', 'Marketing', 0),
  ('Marketing Mastery', 'Instagram : Algorithme Décrypté 2024', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', 2900, 'Comment l''algorithme Instagram fonctionne vraiment et comment en tirer profit. Les tactiques que les créateurs à 100K+ abonnés utilisent.', 'Marketing', 25),
  ('Marketing Mastery', 'Content Strategy pour Entrepreneurs', 2, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3', 3100, 'Créer du contenu qui convertit sans passer 8h par jour sur les réseaux. Le système de Marcus pour produire en masse tout en maintenant la qualité.', 'Content', 25),
  ('Mindset Premium', 'Vaincre le Syndrome de l''Imposteur', 1, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', 2200, 'Episode exclusif sur la psychologie du succès. Comment les meilleurs entrepreneurs surmontent la peur du jugement et agissent malgré tout.', 'Mindset', 50)
on conflict do nothing;

-- ─── STORAGE: Bucket avatars ─────────────────────────────────
insert into storage.buckets (id, name, public)
values ('profiles', 'profiles', true)
on conflict do nothing;

create policy "Users can upload own avatar" on storage.objects
  for insert with check (bucket_id = 'profiles' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Public avatar read" on storage.objects
  for select using (bucket_id = 'profiles');

create policy "Users can update own avatar" on storage.objects
  for update using (bucket_id = 'profiles' and auth.uid()::text = (storage.foldername(name))[1]);

-- ─── FIN ────────────────────────────────────────────────────
-- Vérification : sélectionner le contenu créé
select 'Cours créés:' as info, count(*) as nb from courses
union all
select 'Podcasts créés:', count(*) from podcasts
union all
select 'Clés de licence:', count(*) from license_keys;
