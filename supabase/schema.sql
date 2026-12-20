-- Steam And Beans POS
-- Schema untuk project Supabase hosted

create extension if not exists "pgcrypto";

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null unique,
  price integer not null check (price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  daily_allowance integer not null default 0 check (daily_allowance >= 0),
  commission_rate numeric(6,4) not null default 0.35,
  bonus_rate numeric(6,4) not null default 0,
  bonus_base text not null default 'none' check (bonus_base in ('none', 'mobil', 'all')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('uang_harian', 'operasional', 'lain')),
  employee_id uuid references public.employees(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  receipt_no text not null unique,
  transacted_on date not null,
  plate text not null default '',
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  category_name text not null,
  amount integer not null check (amount >= 0),
  payment_method text not null check (payment_method in ('Cash', 'QRIS')),
  worker1_id uuid references public.employees(id) on delete set null,
  worker2_id uuid references public.employees(id) on delete set null,
  worker1_name text,
  worker2_name text,
  work_status text not null check (work_status in ('Sendiri', 'Berdua', 'Belum Diisi')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  category_name text not null,
  qty integer not null default 1 check (qty > 0),
  unit_price integer not null check (unit_price >= 0),
  amount integer not null check (amount >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  expense_category_id uuid references public.expense_categories(id) on delete set null,
  category_name text not null,
  kind text not null check (kind in ('uang_harian', 'operasional', 'lain')),
  employee_id uuid references public.employees(id) on delete set null,
  description text not null default '',
  amount integer not null check (amount >= 0),
  payment_method text not null default 'Cash' check (payment_method in ('Cash', 'QRIS')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.shop_settings (
  id integer primary key default 1 check (id = 1),
  shop_name text not null default 'Steam And Beans',
  receipt_width text not null default '58' check (receipt_width in ('58', '80')),
  printer_mode text not null default 'browser' check (printer_mode in ('browser', 'bluetooth')),
  auto_print boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.shop_settings (id) values (1)
on conflict (id) do nothing;

create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists expense_categories_employee_id_idx on public.expense_categories (employee_id);
create index if not exists transactions_date_idx on public.transactions (transacted_on desc);
create index if not exists transactions_product_id_idx on public.transactions (product_id);
create index if not exists transactions_worker1_id_idx on public.transactions (worker1_id);
create index if not exists transactions_worker2_id_idx on public.transactions (worker2_id);
create index if not exists transaction_items_transaction_id_idx on public.transaction_items (transaction_id);
create index if not exists transaction_items_product_id_idx on public.transaction_items (product_id);
create index if not exists expenses_date_idx on public.expenses (spent_on desc);
create index if not exists expenses_category_id_idx on public.expenses (expense_category_id);
create index if not exists expenses_employee_id_idx on public.expenses (employee_id);

create or replace function private.is_staff()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.staff
    where user_id = (select auth.uid())
  );
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.staff) then
    insert into public.staff (user_id) values (new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

revoke all on function private.is_staff() from public, anon;
revoke all on function private.handle_new_user() from public, anon, authenticated;
grant execute on function private.is_staff() to authenticated;

alter table public.staff enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.employees enable row level security;
alter table public.expense_categories enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.expenses enable row level security;
alter table public.shop_settings enable row level security;

drop policy if exists "staff_select_own" on public.staff;
create policy "staff_select_own" on public.staff
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "staff_all_categories" on public.categories;
drop policy if exists "staff_all_products" on public.products;
drop policy if exists "staff_all_employees" on public.employees;
drop policy if exists "staff_all_expense_categories" on public.expense_categories;
drop policy if exists "staff_all_transactions" on public.transactions;
drop policy if exists "staff_all_transaction_items" on public.transaction_items;
drop policy if exists "staff_all_expenses" on public.expenses;
drop policy if exists "staff_all_shop_settings" on public.shop_settings;

create policy "staff_all_categories" on public.categories
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_products" on public.products
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_employees" on public.employees
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_expense_categories" on public.expense_categories
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_transactions" on public.transactions
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_transaction_items" on public.transaction_items
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_expenses" on public.expenses
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));
create policy "staff_all_shop_settings" on public.shop_settings
  for all to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

revoke all on table public.staff from anon, authenticated;
revoke all on table public.categories from anon, authenticated;
revoke all on table public.products from anon, authenticated;
revoke all on table public.employees from anon, authenticated;
revoke all on table public.expense_categories from anon, authenticated;
revoke all on table public.transactions from anon, authenticated;
revoke all on table public.transaction_items from anon, authenticated;
revoke all on table public.expenses from anon, authenticated;
revoke all on table public.shop_settings from anon, authenticated;

grant select on table public.staff to authenticated;
grant select, insert, update, delete on table public.categories to authenticated;
grant select, insert, update, delete on table public.products to authenticated;
grant select, insert, update, delete on table public.employees to authenticated;
grant select, insert, update, delete on table public.expense_categories to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
grant select, insert, update, delete on table public.transaction_items to authenticated;
grant select, insert, update, delete on table public.expenses to authenticated;
grant select, insert, update, delete on table public.shop_settings to authenticated;

grant usage on schema private to authenticated;
