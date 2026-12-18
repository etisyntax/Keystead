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

-- 10. AGENTS AND LISTING MANAGEMENT
-- Safe to run more than once.

-- Agent applications: anyone signed in can apply; an admin approves or rejects.
create table if not exists public.agent_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  agency text not null check (char_length(agency) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 20),
  licence_number text check (licence_number is null or char_length(licence_number) <= 60),
  city text not null,
  about text not null default '' check (char_length(about) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.agent_applications enable row level security;

drop policy if exists "Read own application" on public.agent_applications;
create policy "Read own application" on public.agent_applications
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Apply for yourself" on public.agent_applications;
create policy "Apply for yourself" on public.agent_applications
  for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');

-- A rejected applicant may update their details and apply again (back to pending).
drop policy if exists "Reapply after rejection" on public.agent_applications;
create policy "Reapply after rejection" on public.agent_applications
  for update to authenticated
  using (user_id = (select auth.uid()) and status = 'rejected')
  with check (user_id = (select auth.uid()) and status = 'pending');

-- Agents get contact details for the WhatsApp button.
alter table public.agents add column if not exists phone text;

-- Listings: review state, availability, description and a view counter.
alter table public.listings add column if not exists review_status text not null default 'approved';
alter table public.listings drop constraint if exists listings_review_status_check;
alter table public.listings add constraint listings_review_status_check
  check (review_status in ('draft', 'pending', 'approved', 'rejected'));
alter table public.listings add column if not exists review_note text;
alter table public.listings add column if not exists availability text not null default 'available';
alter table public.listings drop constraint if exists listings_availability_check;
alter table public.listings add constraint listings_availability_check
  check (availability in ('available', 'sold', 'let'));
alter table public.listings add column if not exists description text not null default '';
alter table public.listings add column if not exists views int not null default 0;
alter table public.listings add column if not exists updated_at timestamptz not null default now();

-- Enquiries gain a "viewing booked" status.
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check
  check (status in ('new', 'replied', 'viewing_booked', 'closed'));

-- The signed-in agent's id, or null. Used by the rules below.
create or replace function public.my_agent_id()
returns text
language sql
stable
security definer set search_path = ''
as $$
  select id from public.agents where user_id = (select auth.uid());
$$;

-- Agents can add and edit their own listings, but never publish them:
-- this trigger keeps "published" and "approved" in the admin's hands.
create or replace function public.guard_listing_changes()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  -- The view counter below sets this flag; it may only ever add views.
  if tg_op = 'UPDATE' and current_setting('keystead.counting_view', true) = 'on' then
    return new;
  end if;

  if public.is_admin() then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.published := false;
    new.views := 0;
    new.review_status := case when new.review_status = 'draft' then 'draft' else 'pending' end;
  else
    new.agent_id := old.agent_id;
    new.published := old.published;
    new.views := old.views;
    if new.review_status not in ('draft', 'pending') then
      new.review_status := old.review_status;
    end if;
    new.review_note := old.review_note;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists guard_listing_changes on public.listings;
create trigger guard_listing_changes
  before insert or update on public.listings
  for each row execute function public.guard_listing_changes();

drop policy if exists "Agents add own listings" on public.listings;
create policy "Agents add own listings" on public.listings
  for insert to authenticated with check (agent_id = public.my_agent_id());

drop policy if exists "Agents edit own listings" on public.listings;
create policy "Agents edit own listings" on public.listings
  for update to authenticated
  using (agent_id = public.my_agent_id() or public.is_admin())
  with check (agent_id = public.my_agent_id() or public.is_admin());

drop policy if exists "Agents delete own listings" on public.listings;
create policy "Agents delete own listings" on public.listings
  for delete to authenticated using (agent_id = public.my_agent_id() or public.is_admin());

-- Photos: agents manage photos of their own listings.
drop policy if exists "Agents add photos" on public.listing_images;
create policy "Agents add photos" on public.listing_images
  for insert to authenticated
  with check (listing_id in (select l.id from public.listings l where l.agent_id = public.my_agent_id()));

drop policy if exists "Agents edit photos" on public.listing_images;
create policy "Agents edit photos" on public.listing_images
  for update to authenticated
  using (listing_id in (select l.id from public.listings l where l.agent_id = public.my_agent_id()));

drop policy if exists "Agents remove photos" on public.listing_images;
create policy "Agents remove photos" on public.listing_images
  for delete to authenticated
  using (listing_id in (select l.id from public.listings l where l.agent_id = public.my_agent_id()) or public.is_admin());

-- Admin approves an application: creates the agent and switches the role.
create or replace function public.approve_agent_application(application_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  app public.agent_applications;
  new_id text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can approve agents';
  end if;

  select * into app from public.agent_applications where id = application_id for update;
  if app.id is null then
    raise exception 'Application not found';
  end if;

  new_id := trim(both '-' from regexp_replace(lower(app.full_name), '[^a-z0-9]+', '-', 'g'))
    || '-' || substr(replace(app.user_id::text, '-', ''), 1, 6);

  insert into public.agents (id, user_id, name, agency, phone, verified)
  values (new_id, app.user_id, app.full_name, app.agency, app.phone, true)
  on conflict (user_id) do update set name = excluded.name, agency = excluded.agency, phone = excluded.phone, verified = true;

  update public.profiles set role = 'agent' where id = app.user_id and role = 'user';
  update public.agent_applications set status = 'approved', reviewed_at = now(), review_note = null where id = application_id;
end;
$$;

create or replace function public.reject_agent_application(application_id uuid, note text default null)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can reject agents';
  end if;
  update public.agent_applications set status = 'rejected', reviewed_at = now(), review_note = note where id = application_id;
end;
$$;

-- Admin decides on a listing: approve (goes live) or reject with a note.
create or replace function public.review_listing(listing_id text, approve boolean, note text default null)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can review listings';
  end if;
  update public.listings
  set review_status = case when approve then 'approved' else 'rejected' end,
      published = approve,
      review_note = case when approve then null else note end
  where id = listing_id;
end;
$$;

-- Counts a page view. Anyone can call it; it only ever adds one to a live listing.
create or replace function public.record_listing_view(listing_id text)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  perform set_config('keystead.counting_view', 'on', true);
  update public.listings set views = views + 1 where id = record_listing_view.listing_id and published;
  perform set_config('keystead.counting_view', 'off', true);
end;
$$;

-- Saves per listing, for the signed-in agent's own listings only.
create or replace function public.my_listing_saves()
returns table (listing_id text, saves bigint)
language sql
stable
security definer set search_path = ''
as $$
  select s.listing_id, count(*) from public.saved_listings s
  join public.listings l on l.id = s.listing_id
  where l.agent_id = public.my_agent_id()
  group by s.listing_id;
$$;

grant select, insert, update on public.agent_applications to authenticated;
grant insert, update, delete on public.listings to authenticated;
grant insert, update, delete on public.listing_images to authenticated;
grant execute on function public.my_agent_id(), public.my_listing_saves() to authenticated;
grant execute on function public.approve_agent_application(uuid), public.reject_agent_application(uuid, text),
  public.review_listing(text, boolean, text) to authenticated;
grant execute on function public.record_listing_view(text) to anon, authenticated;

-- 11. PHOTO STORAGE: a public bucket; agents upload into a folder named after their listing.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Agents upload listing photos" on storage.objects;
create policy "Agents upload listing photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] in (select l.id from public.listings l where l.agent_id = public.my_agent_id())
  );

drop policy if exists "Agents delete listing photos" on storage.objects;
create policy "Agents delete listing photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and (
      (storage.foldername(name))[1] in (select l.id from public.listings l where l.agent_id = public.my_agent_id())
      or public.is_admin()
    )
  );

-- 12. AGENT INVITES: agents join by invitation only.
-- The admin adds an email; whoever signs up with that email becomes an agent.
-- Safe to run more than once.
create table if not exists public.agent_invites (
  email text primary key check (email = lower(email) and email like '%_@_%._%'),
  full_name text not null check (char_length(full_name) between 2 and 120),
  agency text not null check (char_length(agency) between 2 and 120),
  phone text check (phone is null or char_length(phone) between 7 and 20),
  invited_at timestamptz not null default now(),
  joined_at timestamptz,
  agent_id text references public.agents (id) on delete set null
);

alter table public.agent_invites enable row level security;

drop policy if exists "Admins read invites" on public.agent_invites;
create policy "Admins read invites" on public.agent_invites
  for select to authenticated using (public.is_admin());

-- Turns an invite into an agent account. Only called from inside the database.
create or replace function public.claim_agent_invite(p_user uuid, p_email text)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  inv public.agent_invites;
  agent text;
begin
  select * into inv from public.agent_invites
  where email = lower(trim(p_email)) and joined_at is null
  for update;
  if inv.email is null then
    return false;
  end if;

  select id into agent from public.agents where user_id = p_user;
  if agent is null then
    agent := trim(both '-' from regexp_replace(lower(inv.full_name), '[^a-z0-9]+', '-', 'g'))
      || '-' || substr(replace(p_user::text, '-', ''), 1, 6);
    insert into public.agents (id, user_id, name, agency, phone, verified)
    values (agent, p_user, inv.full_name, inv.agency, inv.phone, true)
    on conflict (id) do update
      set user_id = excluded.user_id, name = excluded.name, agency = excluded.agency,
          phone = excluded.phone, verified = true;
  else
    update public.agents
    set name = inv.full_name, agency = inv.agency, phone = coalesce(inv.phone, phone), verified = true
    where id = agent;
  end if;

  update public.profiles set role = 'agent' where id = p_user and role = 'user';
  update public.agent_invites set joined_at = now(), agent_id = agent where email = inv.email;
  return true;
end;
$$;

revoke execute on function public.claim_agent_invite(uuid, text) from public, anon, authenticated;

-- Sign up now also checks for an invite.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  perform public.claim_agent_invite(new.id, new.email);
  return new;
end;
$$;

-- Admin invites an agent. If that email already has an account, they become an agent at once.
-- Returns 'invited', 'joined' (account existed, now an agent) or 'already' (already an agent).
create or replace function public.invite_agent(p_email text, p_full_name text, p_agency text, p_phone text default null)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  clean_email text := lower(trim(p_email));
  existing_user uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can invite agents';
  end if;

  insert into public.agent_invites (email, full_name, agency, phone)
  values (clean_email, trim(p_full_name), trim(p_agency), nullif(trim(coalesce(p_phone, '')), ''))
  on conflict (email) do update
    set full_name = excluded.full_name, agency = excluded.agency, phone = excluded.phone, invited_at = now()
    where public.agent_invites.joined_at is null;

  if exists (select 1 from public.agent_invites where email = clean_email and joined_at is not null) then
    return 'already';
  end if;

  select id into existing_user from auth.users where lower(email) = clean_email;
  if existing_user is not null and public.claim_agent_invite(existing_user, clean_email) then
    return 'joined';
  end if;
  return 'invited';
end;
$$;

-- Admin cancels an invite that hasn't been used yet.
create or replace function public.cancel_agent_invite(p_email text)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can cancel invites';
  end if;
  delete from public.agent_invites where email = lower(trim(p_email)) and joined_at is null;
end;
$$;

-- Admin removes an agent: back to a buyer account, listings taken off the site
-- (kept as drafts, so nothing is lost if they are invited back).
create or replace function public.remove_agent(p_agent_id text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  account uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can remove agents';
  end if;

  select user_id into account from public.agents where id = p_agent_id;
  update public.listings set published = false, review_status = 'draft' where agent_id = p_agent_id;
  update public.agents set user_id = null, verified = false where id = p_agent_id;
  if account is not null then
    update public.profiles set role = 'user' where id = account and role = 'agent';
  end if;
  delete from public.agent_invites where agent_id = p_agent_id;
end;
$$;

grant select on public.agent_invites to authenticated;
grant execute on function public.invite_agent(text, text, text, text), public.cancel_agent_invite(text),
  public.remove_agent(text) to authenticated;

-- 13. SPAM AND FAKE-VIEW LIMITS. Safe to run more than once.

-- Enquiries: at most 5 an hour from one email, one per home every 10 minutes,
-- and 20 an hour on any one home, so a script can't flood an agent's inbox.
create index if not exists enquiries_email_idx on public.enquiries (lower(email), created_at desc);

create or replace function public.limit_enquiries()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select count(*) from public.enquiries
      where lower(email) = lower(new.email) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'enquiry_rate_limited' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.enquiries
      where lower(email) = lower(new.email) and listing_id = new.listing_id
        and created_at > now() - interval '10 minutes') then
    raise exception 'enquiry_duplicate' using errcode = 'P0001';
  end if;
  if (select count(*) from public.enquiries
      where listing_id = new.listing_id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'enquiry_rate_limited' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists limit_enquiries on public.enquiries;
create trigger limit_enquiries
  before insert on public.enquiries
  for each row execute function public.limit_enquiries();

-- Views: one per visitor per home per hour. Visitors are told apart by a
-- one-way hash of their network address; the address itself is never stored.
create table if not exists public.listing_view_hits (
  listing_id text not null references public.listings (id) on delete cascade,
  visitor text not null,
  hour timestamptz not null,
  primary key (listing_id, visitor, hour)
);

alter table public.listing_view_hits enable row level security;
-- No policies: only the function below touches this table.

create or replace function public.record_listing_view(listing_id text)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  address text := coalesce(
    split_part(headers ->> 'x-forwarded-for', ',', 1),
    headers ->> 'cf-connecting-ip',
    headers ->> 'x-real-ip',
    'unknown'
  );
  fresh int;
begin
  insert into public.listing_view_hits (listing_id, visitor, hour)
  select record_listing_view.listing_id, md5(trim(address) || ':keystead'), date_trunc('hour', now())
  where exists (select 1 from public.listings l where l.id = record_listing_view.listing_id and l.published)
  on conflict do nothing;
  get diagnostics fresh = row_count;

  if fresh > 0 then
    perform set_config('keystead.counting_view', 'on', true);
    update public.listings set views = views + 1 where id = record_listing_view.listing_id and published;
    perform set_config('keystead.counting_view', 'off', true);
  end if;

  -- Keep the table small: hits older than two days are no longer needed.
  delete from public.listing_view_hits where hour < now() - interval '2 days';
end;
$$;

grant execute on function public.record_listing_view(text) to anon, authenticated;

-- 14. ADMIN DASHBOARD: site figures and the people list. Admins only.
-- Safe to run more than once.

-- Headline figures for the admin overview, in one call.
create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see this';
  end if;
  return json_build_object(
    'live_listings', (select count(*) from public.listings where published and availability = 'available'),
    'pending_reviews', (select count(*) from public.listings where review_status = 'pending'),
    'agents', (select count(*) from public.agents where user_id is not null),
    'invites_waiting', (select count(*) from public.agent_invites where joined_at is null),
    'buyers', (select count(*) from public.profiles where role = 'user'),
    'new_buyers_week', (select count(*) from public.profiles where role = 'user' and created_at > now() - interval '7 days'),
    'enquiries_week', (select count(*) from public.enquiries where created_at > now() - interval '7 days'),
    'enquiries_unanswered', (select count(*) from public.enquiries where status = 'new'),
    'views_total', (select coalesce(sum(views), 0) from public.listings),
    'saves_total', (select count(*) from public.saved_listings)
  );
end;
$$;

-- Everyone with an account, with the email and last sign-in that only
-- the auth system holds. Newest first.
create or replace function public.admin_people()
returns table (
  id uuid,
  email text,
  full_name text,
  role text,
  agency text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  enquiries bigint,
  saves bigint
)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can see this';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, a.agency, p.created_at, u.last_sign_in_at,
      (select count(*) from public.enquiries e where e.user_id = p.id),
      (select count(*) from public.saved_listings s where s.user_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    left join public.agents a on a.user_id = p.id
    order by p.created_at desc;
end;
$$;

revoke execute on function public.admin_overview(), public.admin_people() from public, anon;
grant execute on function public.admin_overview(), public.admin_people() to authenticated;

-- 15. PHOTOS FOR THE SAMPLE HOMES: free Unsplash photos (unsplash.com/license).
-- Each sample home gets an outside shot that suits its type, then three
-- inside shots (land gets two land shots). Homes that already have photos,
-- and every agent's own listing, are left alone. Safe to run more than once.
do $$
declare
  u text := 'https://images.unsplash.com/photo-';
  q text := '?auto=format&fit=crop&w=1600&q=75';
  houses text[] := array[
    '1600596542815-ffad4c1539a9', '1758448756207-54505680d130', '1580587771525-78b9dba3b914',
    '1787088988806-7ec503692b85', '1479839672679-a46483c0e7c8', '1523217582562-09d0def993a6',
    '1766603636700-e9d80473f40f', '1721815693498-cc28507c0ba2', '1511452885600-a3d2c9148a31',
    '1512917774080-9991f1c4c750'];
  blocks text[] := array[
    '1597047084897-51e81819a499', '1776090974926-0ffca9a8177e', '1778062374932-136eec7b04f9',
    '1782025419568-7855be5f17d0', '1771909712755-bfd271c1d75c', '1507579827759-e45b4f9a9a27'];
  rooms text[] := array[
    '1522708323590-d24dbb6b0267', '1757524503555-b62633f47670', '1502672260266-1c1ef2d93688',
    '1773578978637-c9771e7a9913', '1560448204-e02f11c3d0e2', '1583847268964-b28dc8f51f92',
    '1759691555393-60cd5355d840', '1763827513396-5917fc6c84f3', '1564078516393-cf04bd966897',
    '1774311237295-a65a4c1ff38a', '1484154218962-a197022b5858', '1628592102751-ba83b0314276',
    '1512918728675-ed5a9ecdebfd', '1774199679021-db3b421867c3', '1605774337664-7a846e9cdf17',
    '1618221195710-dd6b41faaea6', '1774199496664-a9690967be5a'];
  land text[] := array[
    '1747854805840-9be7d5e360e6', '1637555754372-54538a035312', '1586859821397-c81e4971ca82',
    '1600270074098-f51a52d71a37', '1653663786108-21ca52a24171'];
  home record;
  n int := 0;
  k int;
begin
  for home in
    select l.id, l.type, l.title from public.listings l
    where l.agent_id in ('amara-okafor', 'tunde-bello', 'halima-yusuf', 'chidi-eze', 'ifeoma-nwosu')
      and not exists (select 1 from public.listing_images i where i.listing_id = l.id)
    order by l.id
  loop
    if home.type = 'land' then
      insert into public.listing_images (listing_id, path, alt, position) values
        (home.id, u || land[1 + n % 5] || q, home.title, 0),
        (home.id, u || land[1 + (n + 2) % 5] || q, home.title || ', the site', 1);
    else
      insert into public.listing_images (listing_id, path, alt, position) values
        (home.id, u || (case when home.type in ('apartment', 'penthouse') then blocks[1 + n % 6] else houses[1 + n % 10] end) || q,
         home.title || ', outside', 0);
      for k in 1..3 loop
        insert into public.listing_images (listing_id, path, alt, position)
        values (home.id, u || rooms[1 + (n * 3 + k) % 17] || q, home.title || ', inside', k);
      end loop;
    end if;
    n := n + 1;
  end loop;
  raise notice 'Added photos to % sample homes', n;
end;
$$;
