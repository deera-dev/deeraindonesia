-- Finance tables and columns that existed only in production (read 2026-12-19); every statement is a no-op there.

create table if not exists public.finance_config (
  key text primary key,
  label text,
  nilai integer not null default 0,
  updated_at timestamptz default now()
);

create table if not exists public.pettycash (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  jenis text not null check (jenis in ('isi', 'keluar')),
  kategori text not null default 'Operasional',
  keterangan text,
  jumlah integer not null check (jumlah > 0),
  created_by text,
  created_at timestamptz default now()
);

create table if not exists public.gaji_qc (
  id uuid primary key default gen_random_uuid(),
  gajian_id uuid not null references public.gajian_minggu(id) on delete cascade,
  karyawan_id uuid references public.karyawan(id),
  jumlah_pcs integer default 0,
  total_upah integer default 0,
  catatan text,
  created_at timestamptz default now()
);

alter table public.gaji_qc add column if not exists nama_produk text;
alter table public.gaji_qc add column if not exists kode_produk text;

alter table public.gajian_minggu add column if not exists kasbon_deductions jsonb default '[]'::jsonb;
alter table public.gajian_minggu add column if not exists total_qc integer default 0;
alter table public.gajian_minggu add column if not exists manual_overrides jsonb default '{}'::jsonb;

alter table public.kasbon add column if not exists tambahan jsonb default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.karyawan'::regclass
      and conname = 'karyawan_tim_check'
      and pg_get_constraintdef(oid) like '%''qc''%'
  ) then
    alter table public.karyawan drop constraint if exists karyawan_tim_check;
    alter table public.karyawan add constraint karyawan_tim_check
      check (tim in ('potong', 'jahit', 'finishing', 'qc', 'kreatif', 'lainnya'));
  end if;
end $$;

create index if not exists idx_pettycash_tanggal on public.pettycash (tanggal desc);
create index if not exists idx_qc_gajian on public.gaji_qc (gajian_id);
create index if not exists idx_qc_karyawan on public.gaji_qc (karyawan_id);
create index if not exists idx_kasbon_karyawan_status on public.kasbon (karyawan_id, status);

alter table public.finance_config enable row level security;
alter table public.pettycash enable row level security;
alter table public.gaji_qc enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'finance_config' and policyname = 'finance_config_read') then
    create policy finance_config_read on public.finance_config
      for select using (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'finance_config' and policyname = 'finance_config_update') then
    create policy finance_config_update on public.finance_config
      for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'pettycash' and policyname = 'auth_all_pettycash') then
    create policy auth_all_pettycash on public.pettycash
      for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'gaji_qc' and policyname = 'gaji_qc_all') then
    create policy gaji_qc_all on public.gaji_qc
      for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
end $$;
