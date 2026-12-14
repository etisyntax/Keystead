-- Keystead database setup
-- Paste this whole file into Supabase: SQL Editor > New query > Run.
-- Safe to run more than once: it skips anything that already exists.

-- 1. PROFILES: one row per signed-up user, created automatically on sign up.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'user' check (role in ('user', 'agent', 'admin')),
  created_at timestamptz not null default now()
);

-- Creates a profile whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- True when the signed-in user is an admin. Used by the security rules below.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- The signed-in user's current role. Lets the profile rule below stop
-- people promoting themselves, without the rule reading its own table.
create or replace function public.my_role()
returns text
language sql
stable
security definer set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

-- 2. AGENTS: the people who list homes. user_id links an agent to a login later.
create table if not exists public.agents (
  id text primary key,
  user_id uuid unique references public.profiles (id) on delete set null,
  name text not null,
  agency text not null,
  verified boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. LISTINGS: the homes. Columns match the fields the site already shows.
create table if not exists public.listings (
  id text primary key,
  title text not null,
  city text not null,
  area text not null,
  street text not null,
  mode text not null check (mode in ('buy', 'rent')),
  status text not null check (status in ('For sale', 'For rent', 'Off plan')),
  type text not null check (type in ('detached-duplex', 'semi-detached-duplex', 'terrace', 'penthouse', 'apartment', 'bungalow', 'land')),
  bedrooms int not null default 0 check (bedrooms >= 0),
  bathrooms int not null default 0 check (bathrooms >= 0),
  size_sqm int not null check (size_sqm > 0),
  price bigint not null check (price > 0),
  features text[] not null default '{}',
  agent_id text not null references public.agents (id),
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists listings_city_idx on public.listings (city);
create index if not exists listings_mode_price_idx on public.listings (mode, price);
create index if not exists listings_created_idx on public.listings (created_at desc);

-- 4. LISTING IMAGES: photo paths in Supabase Storage, in display order.
create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  path text not null,
  alt text not null default '',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists listing_images_listing_idx on public.listing_images (listing_id, position);

-- 5. SAVED LISTINGS: the heart button, one row per user per home.
create table if not exists public.saved_listings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id text not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- 6. ENQUIRIES: messages from the "Book a viewing" form.
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (phone is null or char_length(phone) <= 30),
  message text not null check (char_length(message) between 5 and 2000),
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists enquiries_listing_idx on public.enquiries (listing_id, created_at desc);

-- 7. SECURITY RULES (Row Level Security).
-- With RLS on, nobody can read or write a table unless a policy below allows it.
alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.saved_listings enable row level security;
alter table public.enquiries enable row level security;

-- Profiles: you can read and edit only your own.
drop policy if exists "Read own profile" on public.profiles;
create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id or public.is_admin());

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and role = public.my_role());

-- Agents: everyone can see who the agents are.
drop policy if exists "Agents are public" on public.agents;
create policy "Agents are public" on public.agents
  for select to anon, authenticated using (true);

-- Listings: everyone sees published homes; agents also see their own drafts.
drop policy if exists "Published listings are public" on public.listings;
create policy "Published listings are public" on public.listings
  for select to anon, authenticated
  using (
    published
    or public.is_admin()
    or agent_id in (select a.id from public.agents a where a.user_id = (select auth.uid()))
  );

-- Listing images: visible when the listing is.
drop policy if exists "Images of visible listings are public" on public.listing_images;
create policy "Images of visible listings are public" on public.listing_images
  for select to anon, authenticated
  using (listing_id in (select l.id from public.listings l));

-- Saved listings: private to each user.
drop policy if exists "Read own saved" on public.saved_listings;
create policy "Read own saved" on public.saved_listings
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Save for yourself" on public.saved_listings;
create policy "Save for yourself" on public.saved_listings
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Unsave your own" on public.saved_listings;
create policy "Unsave your own" on public.saved_listings
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Enquiries: anyone can send one about a published home,
-- but only the listing's agent, the sender and admins can read it.
drop policy if exists "Anyone can send an enquiry" on public.enquiries;
create policy "Anyone can send an enquiry" on public.enquiries
  for insert to anon, authenticated
  with check (
    status = 'new'
    and (user_id is null or user_id = (select auth.uid()))
    and listing_id in (select l.id from public.listings l where l.published)
  );

drop policy if exists "Agent, sender and admin can read enquiries" on public.enquiries;
create policy "Agent, sender and admin can read enquiries" on public.enquiries
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_admin()
    or listing_id in (
      select l.id from public.listings l
      join public.agents a on a.id = l.agent_id
      where a.user_id = (select auth.uid())
    )
  );

drop policy if exists "Agent can update enquiry status" on public.enquiries;
create policy "Agent can update enquiry status" on public.enquiries
  for update to authenticated
  using (
    public.is_admin()
    or listing_id in (
      select l.id from public.listings l
      join public.agents a on a.id = l.agent_id
      where a.user_id = (select auth.uid())
    )
  );

-- 7b. TABLE ACCESS for the website's API roles.
-- Newer Supabase projects no longer open new tables to the API automatically.
-- These grants let the API reach the tables; the RLS rules above still
-- decide exactly which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on public.agents, public.listings, public.listing_images to anon, authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update on public.enquiries to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.saved_listings to authenticated;
grant execute on function public.is_admin(), public.my_role() to anon, authenticated;

-- 8. SAMPLE DATA: 5 agents and 40 homes, the same ones the site shows now.
insert into public.agents (id, name, agency) values
  ('amara-okafor', 'Amara Okafor', 'Northgate Realty'),
  ('tunde-bello', 'Tunde Bello', 'Cedar and Stone Homes'),
  ('halima-yusuf', 'Halima Yusuf', 'Crestline Properties'),
  ('chidi-eze', 'Chidi Eze', 'Meridian Estates'),
  ('ifeoma-nwosu', 'Ifeoma Nwosu', 'Arbor Homes')
on conflict (id) do nothing;

insert into public.listings
  (id, title, city, area, street, mode, status, type, bedrooms, bathrooms, size_sqm, price, features, agent_id, created_at)
values
  ('maitama-house', 'The Maitama House', 'Abuja', 'Maitama', 'Gana Street', 'buy', 'For sale', 'detached-duplex', 5, 6, 620, 1200000000, array['Swimming pool', 'Two room BQ', 'Garden', 'Parking for four cars'], 'amara-okafor', now() - interval '0 hours'),
  ('asokoro-garden-terrace', 'Garden terrace on Yakubu Gowon Crescent', 'Abuja', 'Asokoro', 'Yakubu Gowon Crescent', 'buy', 'For sale', 'terrace', 4, 5, 340, 420000000, array['Private garden', 'One room BQ', 'Fitted kitchen'], 'tunde-bello', now() - interval '1 hours'),
  ('wuse-2-penthouse', 'Serviced penthouse with city views', 'Abuja', 'Wuse 2', 'Aminu Kano Crescent', 'rent', 'For rent', 'penthouse', 3, 4, 210, 18000000, array['Fully serviced', 'Gym and pool', '24 hour power', 'Lift access'], 'halima-yusuf', now() - interval '2 hours'),
  ('guzape-hillside-villas', 'Hillside villas, completing next year', 'Abuja', 'Guzape', 'Guzape Hills', 'buy', 'Off plan', 'detached-duplex', 5, 6, 480, 550000000, array['Payment plan available', 'City views', 'Gated community'], 'chidi-eze', now() - interval '3 hours'),
  ('maitama-usuma-duplex', 'Detached duplex with pool and BQ', 'Abuja', 'Maitama', 'Usuma Street', 'buy', 'For sale', 'detached-duplex', 6, 7, 700, 1650000000, array['Swimming pool', 'Cinema room', 'Two room BQ', 'Smart home system'], 'ifeoma-nwosu', now() - interval '4 hours'),
  ('asokoro-lobito-home', 'Five bedroom home near the diplomatic zone', 'Abuja', 'Asokoro', 'Lobito Crescent', 'buy', 'For sale', 'detached-duplex', 5, 6, 560, 950000000, array['Gatehouse', 'Garden', 'Study', 'Parking for five cars'], 'amara-okafor', now() - interval '5 hours'),
  ('katampe-semi-detached', 'New semi detached duplex with study', 'Abuja', 'Katampe Extension', 'Diplomatic Drive', 'buy', 'For sale', 'semi-detached-duplex', 4, 5, 320, 280000000, array['Study', 'One room BQ', 'Newly built'], 'tunde-bello', now() - interval '6 hours'),
  ('jabi-lake-apartment', 'Two bedroom apartment by Jabi Lake', 'Abuja', 'Jabi', 'Jabi Lake Road', 'rent', 'For rent', 'apartment', 2, 2, 120, 7500000, array['Lake views', 'Shared pool', '24 hour security'], 'halima-yusuf', now() - interval '7 hours'),
  ('gwarinpa-bungalow', 'Three bedroom bungalow on a quiet close', 'Abuja', 'Gwarinpa', '6th Avenue', 'buy', 'For sale', 'bungalow', 3, 3, 180, 95000000, array['Large compound', 'Boys quarters', 'Borehole'], 'chidi-eze', now() - interval '8 hours'),
  ('maitama-serviced-apartment', 'Three bedroom serviced apartment', 'Abuja', 'Maitama', 'Aguiyi Ironsi Street', 'rent', 'For rent', 'apartment', 3, 3, 190, 22000000, array['Fully serviced', '24 hour power', 'Gym'], 'ifeoma-nwosu', now() - interval '9 hours'),
  ('guzape-plot', '1,200 m² residential plot with C of O', 'Abuja', 'Guzape', 'Guzape District', 'buy', 'For sale', 'land', 0, 0, 1200, 250000000, array['Certificate of Occupancy', 'Fenced', 'Road access'], 'amara-okafor', now() - interval '10 hours'),
  ('katampe-offplan-terraces', 'Off plan terraces, phase two', 'Abuja', 'Katampe Extension', 'Katampe Hill', 'buy', 'Off plan', 'terrace', 4, 4, 240, 165000000, array['Payment plan available', 'Estate gym', 'Children''s play area'], 'tunde-bello', now() - interval '11 hours'),
  ('life-camp-duplex', 'Detached duplex with BQ', 'Abuja', 'Life Camp', 'Life Camp Road', 'rent', 'For rent', 'detached-duplex', 5, 5, 380, 15000000, array['Two room BQ', 'Garden', 'Parking for four cars'], 'halima-yusuf', now() - interval '12 hours'),
  ('asokoro-cinema-home', 'Six bedroom home with cinema room', 'Abuja', 'Asokoro', 'Jimmy Carter Street', 'rent', 'For rent', 'detached-duplex', 6, 7, 750, 45000000, array['Cinema room', 'Swimming pool', 'Three room BQ'], 'chidi-eze', now() - interval '13 hours'),
  ('wuye-gym-apartment', 'Two bedroom apartment with gym access', 'Abuja', 'Wuye', 'Wuye District', 'rent', 'For rent', 'apartment', 2, 2, 110, 4500000, array['Gym access', '24 hour power', 'Parking'], 'ifeoma-nwosu', now() - interval '14 hours'),
  ('lokogoma-estate-duplex', 'Four bedroom duplex in a gated estate', 'Abuja', 'Lokogoma', 'Lokogoma District', 'buy', 'For sale', 'detached-duplex', 4, 5, 300, 140000000, array['Gated estate', 'One room BQ', 'Borehole'], 'amara-okafor', now() - interval '15 hours'),
  ('banana-island-waterfront', 'Waterfront mansion on Banana Island', 'Lagos', 'Banana Island', 'Ocean Parade', 'buy', 'For sale', 'detached-duplex', 6, 7, 1100, 3500000000, array['Private jetty', 'Swimming pool', 'Lift', 'Staff quarters'], 'tunde-bello', now() - interval '16 hours'),
  ('ikoyi-bourdillon-apartment', 'Three bedroom apartment off Bourdillon Road', 'Lagos', 'Ikoyi', 'Bourdillon Road', 'buy', 'For sale', 'apartment', 3, 4, 240, 650000000, array['Pool and gym', '24 hour power', 'Underground parking'], 'halima-yusuf', now() - interval '17 hours'),
  ('ikoyi-parkview-rent', 'Four bedroom terrace in Parkview Estate', 'Lagos', 'Ikoyi', 'Parkview Estate', 'rent', 'For rent', 'terrace', 4, 5, 320, 40000000, array['Estate security', 'BQ', 'Fitted kitchen'], 'chidi-eze', now() - interval '18 hours'),
  ('victoria-island-penthouse', 'Penthouse with lagoon views', 'Lagos', 'Victoria Island', 'Adeola Odeku Street', 'rent', 'For rent', 'penthouse', 4, 5, 380, 55000000, array['Lagoon views', 'Private terrace', 'Concierge', 'Fully serviced'], 'ifeoma-nwosu', now() - interval '19 hours'),
  ('eko-atlantic-residences', 'Ocean view residences, completing 2028', 'Lagos', 'Eko Atlantic', 'Eko Boulevard', 'buy', 'Off plan', 'apartment', 3, 4, 260, 900000000, array['Payment plan available', 'Ocean views', 'Smart home system'], 'amara-okafor', now() - interval '20 hours'),
  ('lekki-phase-1-duplex', 'Detached duplex in Lekki Phase 1', 'Lagos', 'Lekki', 'Admiralty Way', 'buy', 'For sale', 'detached-duplex', 5, 6, 450, 450000000, array['Swimming pool', 'BQ', 'Estate security'], 'tunde-bello', now() - interval '21 hours'),
  ('lekki-chevron-terrace', 'Four bedroom terrace near Chevron', 'Lagos', 'Lekki', 'Chevron Drive', 'rent', 'For rent', 'terrace', 4, 5, 260, 12000000, array['Gated estate', 'BQ', '24 hour power'], 'halima-yusuf', now() - interval '22 hours'),
  ('lekki-plot', '650 m² plot in a gated Lekki estate', 'Lagos', 'Lekki', 'Lekki Peninsula', 'buy', 'For sale', 'land', 0, 0, 650, 150000000, array['Governor''s Consent', 'Gated estate', 'Dry land'], 'chidi-eze', now() - interval '23 hours'),
  ('ikeja-gra-home', 'Five bedroom home in Ikeja GRA', 'Lagos', 'Ikeja GRA', 'Isaac John Street', 'buy', 'For sale', 'detached-duplex', 5, 6, 520, 600000000, array['Large garden', 'Two room BQ', 'Gatehouse'], 'ifeoma-nwosu', now() - interval '24 hours'),
  ('magodo-terrace', 'Four bedroom terrace in Magodo Phase 2', 'Lagos', 'Magodo', 'Shangisha', 'buy', 'For sale', 'terrace', 4, 4, 280, 180000000, array['Estate security', 'Fitted kitchen', 'Parking'], 'amara-okafor', now() - interval '25 hours'),
  ('ajah-semi-detached', 'Semi detached duplex off Lekki Ajah expressway', 'Lagos', 'Ajah', 'Abraham Adesanya', 'buy', 'For sale', 'semi-detached-duplex', 4, 5, 300, 120000000, array['Newly built', 'BQ', 'Gated estate'], 'tunde-bello', now() - interval '26 hours'),
  ('yaba-apartment', 'Two bedroom apartment near the tech hub', 'Lagos', 'Yaba', 'Herbert Macaulay Way', 'rent', 'For rent', 'apartment', 2, 2, 95, 3500000, array['Walk to offices', 'Prepaid meter', 'Parking'], 'halima-yusuf', now() - interval '27 hours'),
  ('old-gra-ph-duplex', 'Detached duplex in Old GRA', 'Port Harcourt', 'Old GRA', 'Forces Avenue', 'buy', 'For sale', 'detached-duplex', 5, 6, 480, 250000000, array['Large compound', 'BQ', 'Borehole'], 'chidi-eze', now() - interval '28 hours'),
  ('new-gra-ph-rent', 'Four bedroom duplex in New GRA', 'Port Harcourt', 'New GRA', 'Tombia Street', 'rent', 'For rent', 'detached-duplex', 4, 5, 350, 8000000, array['BQ', 'Gated street', 'Parking for three cars'], 'ifeoma-nwosu', now() - interval '29 hours'),
  ('peter-odili-terrace', 'Four bedroom terrace on Peter Odili Road', 'Port Harcourt', 'Trans Amadi', 'Peter Odili Road', 'buy', 'For sale', 'terrace', 4, 4, 260, 120000000, array['Estate security', 'Fitted kitchen', 'Borehole'], 'amara-okafor', now() - interval '30 hours'),
  ('trans-amadi-apartment', 'Three bedroom flat in Trans Amadi', 'Port Harcourt', 'Trans Amadi', 'Trans Amadi Layout', 'rent', 'For rent', 'apartment', 3, 3, 140, 3000000, array['Prepaid meter', 'Parking', 'Estate security'], 'tunde-bello', now() - interval '31 hours'),
  ('rumuibekwe-estate-duplex', 'Semi detached duplex in Rumuibekwe estate', 'Port Harcourt', 'Rumuibekwe', 'Shell Location Road', 'buy', 'For sale', 'semi-detached-duplex', 4, 4, 250, 95000000, array['Gated estate', 'BQ', 'Borehole'], 'halima-yusuf', now() - interval '32 hours'),
  ('eliozu-offplan', 'Off plan terraces in Eliozu', 'Port Harcourt', 'Eliozu', 'Eliozu Road', 'buy', 'Off plan', 'terrace', 3, 4, 200, 65000000, array['Payment plan available', 'Gated estate', 'Children''s play area'], 'chidi-eze', now() - interval '33 hours'),
  ('bodija-detached', 'Detached house in Bodija', 'Ibadan', 'Bodija', 'Awolowo Avenue', 'buy', 'For sale', 'detached-duplex', 5, 5, 420, 110000000, array['Large compound', 'BQ', 'Borehole'], 'ifeoma-nwosu', now() - interval '34 hours'),
  ('jericho-bungalow', 'Three bedroom bungalow in Jericho GRA', 'Ibadan', 'Jericho', 'Jericho GRA', 'rent', 'For rent', 'bungalow', 3, 3, 200, 2500000, array['Quiet street', 'Garden', 'Parking'], 'amara-okafor', now() - interval '35 hours'),
  ('akobo-plot', '900 m² plot in Akobo', 'Ibadan', 'Akobo', 'Akobo Road', 'buy', 'For sale', 'land', 0, 0, 900, 18000000, array['Survey plan', 'Fenced', 'Road access'], 'tunde-bello', now() - interval '36 hours'),
  ('independence-layout-duplex', 'Detached duplex in Independence Layout', 'Enugu', 'Independence Layout', 'Nike Lake Road', 'buy', 'For sale', 'detached-duplex', 5, 6, 450, 180000000, array['Swimming pool', 'BQ', 'Gatehouse'], 'halima-yusuf', now() - interval '37 hours'),
  ('gra-enugu-apartment', 'Two bedroom apartment in GRA Enugu', 'Enugu', 'GRA', 'Ogui Road', 'rent', 'For rent', 'apartment', 2, 2, 110, 2200000, array['Prepaid meter', 'Parking', 'Estate security'], 'chidi-eze', now() - interval '38 hours'),
  ('trans-ekulu-terrace', 'Four bedroom terrace in Trans Ekulu', 'Enugu', 'Trans Ekulu', 'Trans Ekulu Estate', 'buy', 'For sale', 'terrace', 4, 4, 240, 75000000, array['Gated estate', 'Fitted kitchen', 'Borehole'], 'ifeoma-nwosu', now() - interval '39 hours')
on conflict (id) do nothing;

-- 9. SAVED SEARCHES: "3+ bed homes to rent in Lekki", remembered per person.
-- last_seen_at lets the account page count homes added since their last look.
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 160),
  query text not null check (char_length(query) <= 500),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, query)
);

alter table public.saved_searches enable row level security;

drop policy if exists "Read own searches" on public.saved_searches;
create policy "Read own searches" on public.saved_searches
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Save own searches" on public.saved_searches;
create policy "Save own searches" on public.saved_searches
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update own searches" on public.saved_searches;
create policy "Update own searches" on public.saved_searches
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Delete own searches" on public.saved_searches;
create policy "Delete own searches" on public.saved_searches
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.saved_searches to authenticated;
