-- Admin: "saya mau semua akun sync, jadi progressnya sama, jadi ga ada
-- yang saling tiban" — progress stok opname (produk mana yg sudah
-- dihitung di sesi berjalan) sebelumnya cuma Zustand persist LOCAL per
-- device, jadi 2 admin yg hitung lokasi yg sama bisa dobel-hitung produk
-- yg sama tanpa saling tahu. Sekarang shared lewat tabel ini + Realtime
-- (lihat apps/admin/src/features/stok-opname/{api,queries,hooks}.js).
create table if not exists public.stok_opname_counted (
  id uuid primary key default gen_random_uuid(),
  location text not null check (location in ('gudang', 'cideng', 'tegalgubug', 'ngorder', 'semua')),
  kode text not null,
  selisih integer,
  checked_by_email text,
  checked_by_name text,
  checked_at timestamptz not null default now(),
  unique (location, kode)
);

alter table public.stok_opname_counted enable row level security;

create policy "stok_opname_counted authenticated select" on public.stok_opname_counted
  for select using (auth.role() = 'authenticated');
create policy "stok_opname_counted authenticated insert" on public.stok_opname_counted
  for insert with check (auth.role() = 'authenticated');
create policy "stok_opname_counted authenticated update" on public.stok_opname_counted
  for update using (auth.role() = 'authenticated');
create policy "stok_opname_counted authenticated delete" on public.stok_opname_counted
  for delete using (auth.role() = 'authenticated');

alter table public.stok_opname_counted replica identity full;
alter publication supabase_realtime add table public.stok_opname_counted;
