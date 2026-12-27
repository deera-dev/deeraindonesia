alter table public.produksi_batch
  add column if not exists sampel_id uuid references public.sampel(id) on delete set null;

create index if not exists produksi_batch_sampel_id_idx on public.produksi_batch (sampel_id);
