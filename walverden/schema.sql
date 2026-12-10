-- Walverden Autos — Supabase schema (Postgres)
-- Already applied to the live project (walverden, ref sbgxfrekswckfzdtjttl).
-- Kept here as the source of truth / for rebuilding the project if needed.

create table if not exists cars (
  id uuid primary key default gen_random_uuid(),
  make text not null,
  model text not null,
  year int,
  price numeric(10,2) not null,
  mileage int,
  description text,
  image_url text,
  status text not null default 'available' check (status in ('available','reserved','sold')),
  created_at timestamptz not null default now()
);

create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  car_id uuid references cars(id) on delete set null,
  kind text not null default 'enquiry' check (kind in ('enquiry','buy_request')),
  name text not null,
  email text not null,
  phone text,
  message text,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);

create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  car_id uuid references cars(id) on delete set null,
  customer_name text not null,
  sale_price numeric(10,2) not null,
  sale_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  notes text,
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null,
  amount numeric(10,2) not null,
  category text,
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- Row-level security: cars are publicly readable; everything else requires a
-- logged-in staff account (any authenticated Supabase user, since this is a
-- single-garage app with no public sign-up).

alter table cars enable row level security;
alter table enquiries enable row level security;
alter table sales enable row level security;
alter table tasks enable row level security;
alter table expenses enable row level security;

create policy "cars are publicly readable" on cars
  for select using (true);

create policy "staff manage cars" on cars
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "anyone can submit an enquiry" on enquiries
  for insert with check (true);

create policy "staff read enquiries" on enquiries
  for select using (auth.role() = 'authenticated');

create policy "staff update enquiries" on enquiries
  for update using (auth.role() = 'authenticated');

create policy "staff manage sales" on sales
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "staff manage tasks" on tasks
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

create policy "staff manage expenses" on expenses
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Create staff logins in Supabase Auth (Authentication > Users > Add user) —
-- no public sign-up page is exposed, so this is the only way to create one.
