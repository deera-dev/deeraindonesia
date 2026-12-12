-- Baseline skema tabel Studio (warisan repo deerastudio), disalin dari DB live 2026-12-12; idempoten, no-op di production.

create table if not exists public.ai_models (
  id uuid not null default gen_random_uuid(),
  name text not null,
  thumbnail_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint ai_models_pkey primary key (id)
);

create table if not exists public.ai_poses (
  id uuid not null default gen_random_uuid(),
  model_id uuid not null,
  name text not null,
  reference_image_url text not null,
  description text,
  source text not null default 'vendor_archive',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  is_back_view boolean not null default false,
  constraint ai_poses_pkey primary key (id),
  constraint ai_poses_model_id_fkey foreign key (model_id) references public.ai_models(id) on delete cascade,
  constraint ai_poses_source_check check (source = any (array['vendor_archive', 'new_shoot', 'ai_generated']))
);

create table if not exists public.ai_background_presets (
  id uuid not null default gen_random_uuid(),
  name text not null,
  prompt_fragment text not null,
  reference_image_url text,
  mood_tags jsonb not null default '[]'::jsonb,
  warna_affinity jsonb not null default '[]'::jsonb,
  cocok_untuk_kategori jsonb not null default '[]'::jsonb,
  last_used_at timestamptz,
  use_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint ai_background_presets_pkey primary key (id)
);

create table if not exists public.ai_accessory_presets (
  id uuid not null default gen_random_uuid(),
  category text not null,
  name text not null,
  prompt_fragment text not null,
  reference_image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint ai_accessory_presets_pkey primary key (id),
  constraint ai_accessory_presets_category_check check (category = any (array['tas', 'kalung', 'cincin', 'anting']))
);

create table if not exists public.ai_generation_sets (
  id uuid not null default gen_random_uuid(),
  product_kode text,
  model_id uuid,
  pose_id uuid,
  background_mode text not null default 'auto',
  background_preset_id uuid,
  background_description text,
  accessory_preset_ids jsonb not null default '[]'::jsonb,
  product_images jsonb not null,
  product_warna text,
  status text not null default 'queued',
  total_cost integer,
  published_at timestamptz,
  published_image_urls jsonb,
  created_at timestamptz not null default now(),
  video_status text,
  video_url text,
  video_error_message text,
  video_started_at timestamptz,
  video_clip_jobs jsonb not null default '[]'::jsonb,
  video_merge_request_id text,
  video_cost integer,
  lineup_color_refs jsonb not null default '[]'::jsonb,
  lineup_color_order jsonb not null default '[]'::jsonb,
  sampel_nomor text,
  constraint ai_generation_sets_pkey primary key (id),
  constraint ai_generation_sets_product_kode_fkey foreign key (product_kode) references public.products(kode) on update cascade,
  constraint ai_generation_sets_model_id_fkey foreign key (model_id) references public.ai_models(id),
  constraint ai_generation_sets_pose_id_fkey foreign key (pose_id) references public.ai_poses(id),
  constraint ai_generation_sets_background_preset_id_fkey foreign key (background_preset_id) references public.ai_background_presets(id),
  constraint ai_generation_sets_background_mode_check check (background_mode = any (array['auto', 'preset', 'ai_improvised'])),
  constraint ai_generation_sets_status_check check (status = any (array['queued', 'processing', 'completed', 'partial', 'failed'])),
  constraint ai_generation_sets_identity_xor check ((product_kode is not null) <> (sampel_nomor is not null))
);

create table if not exists public.ai_generations (
  id uuid not null default gen_random_uuid(),
  generation_set_id uuid not null,
  image_role text not null,
  vto_image_url text,
  output_image_url text,
  has_stage2 boolean not null default false,
  status text not null default 'queued',
  generation_time_ms integer,
  cost integer,
  error_message text,
  created_at timestamptz not null default now(),
  pose_id uuid,
  variant_warna text,
  variant_product_images jsonb,
  video_url text,
  video_status text,
  video_generation_time_ms integer,
  video_cost integer,
  output_thumb_url text,
  constraint ai_generations_pkey primary key (id),
  constraint ai_generations_generation_set_id_fkey foreign key (generation_set_id) references public.ai_generation_sets(id) on delete cascade,
  constraint ai_generations_pose_id_fkey foreign key (pose_id) references public.ai_poses(id),
  constraint ai_generations_image_role_check check (image_role = any (array['utama', 'detail', 'seri', 'seri_angle', 'angle', 'kolase_gabungan', 'kolase_detail', 'kolase_warna', 'kolase_pilihan'])),
  constraint ai_generations_status_check check (status = any (array['queued', 'processing', 'completed', 'failed']))
);

create table if not exists public.ai_cost_log (
  id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  feature text not null,
  model text,
  cost_usd numeric not null,
  ref_type text,
  ref_id uuid,
  note text,
  constraint ai_cost_log_pkey primary key (id)
);

create table if not exists public.content_posts (
  id uuid not null default gen_random_uuid(),
  product_kode text not null,
  image_urls jsonb not null default '[]'::jsonb,
  content_type text not null default 'feed_single',
  theme text,
  caption text not null default '',
  hashtags jsonb not null default '[]'::jsonb,
  extra_notes text,
  scheduled_at timestamptz,
  status text not null default 'draft',
  instagram_media_id text,
  published_at timestamptz,
  error_message text,
  created_by_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  secondary_product_kodes jsonb not null default '[]'::jsonb,
  video_url text,
  constraint content_posts_pkey primary key (id),
  constraint content_posts_content_type_check check (content_type = any (array['feed_single', 'carousel', 'reel'])),
  constraint content_posts_status_check check (status = any (array['draft', 'scheduled', 'published', 'failed']))
);

create table if not exists public.freeform_generations (
  id uuid not null default gen_random_uuid(),
  prompt text not null,
  reference_image_urls jsonb not null default '[]'::jsonb,
  aspect_ratio text not null default '1:1',
  output_image_url text,
  status text not null default 'processing',
  generation_time_ms integer,
  cost integer,
  error_message text,
  created_by_email text,
  created_at timestamptz not null default now(),
  output_thumb_url text,
  constraint freeform_generations_pkey primary key (id)
);

create index if not exists ai_poses_model_id_idx on public.ai_poses using btree (model_id);
create unique index if not exists ai_poses_one_back_view_per_model on public.ai_poses using btree (model_id) where (is_back_view = true);
create index if not exists ai_generation_sets_product_kode_idx on public.ai_generation_sets using btree (product_kode);
create index if not exists ai_generation_sets_status_idx on public.ai_generation_sets using btree (status);
create index if not exists ai_generations_set_id_idx on public.ai_generations using btree (generation_set_id);
create index if not exists ai_cost_log_created_at_idx on public.ai_cost_log using btree (created_at desc);
create index if not exists ai_cost_log_feature_idx on public.ai_cost_log using btree (feature);
create index if not exists ai_cost_log_ref_idx on public.ai_cost_log using btree (ref_type, ref_id);
create index if not exists content_posts_product_kode_idx on public.content_posts using btree (product_kode);
create index if not exists content_posts_scheduled_at_idx on public.content_posts using btree (scheduled_at);
create index if not exists content_posts_status_idx on public.content_posts using btree (status);

alter table public.ai_models enable row level security;
alter table public.ai_poses enable row level security;
alter table public.ai_background_presets enable row level security;
alter table public.ai_accessory_presets enable row level security;
alter table public.ai_generation_sets enable row level security;
alter table public.ai_generations enable row level security;
alter table public.ai_cost_log enable row level security;
alter table public.content_posts enable row level security;
alter table public.freeform_generations enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['ai_models', 'ai_poses', 'ai_background_presets', 'ai_accessory_presets', 'ai_generation_sets', 'ai_generations'] loop
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'authenticated_full_access') then
      execute format(
        'create policy authenticated_full_access on public.%I for all to public using (auth.role() = ''authenticated'') with check (auth.role() = ''authenticated'')',
        t
      );
    end if;
  end loop;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'ai_cost_log' and policyname = 'Authenticated users can read ai_cost_log') then
    create policy "Authenticated users can read ai_cost_log" on public.ai_cost_log for select to authenticated using (true);
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'content_posts' and policyname = 'content_posts_select_authenticated') then
    create policy content_posts_select_authenticated on public.content_posts for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'content_posts' and policyname = 'content_posts_insert_authenticated') then
    create policy content_posts_insert_authenticated on public.content_posts for insert to authenticated with check (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'content_posts' and policyname = 'content_posts_update_authenticated') then
    create policy content_posts_update_authenticated on public.content_posts for update to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'content_posts' and policyname = 'content_posts_delete_authenticated') then
    create policy content_posts_delete_authenticated on public.content_posts for delete to authenticated using (true);
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'freeform_generations' and policyname = 'freeform_generations authenticated select') then
    create policy "freeform_generations authenticated select" on public.freeform_generations for select to public using (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'freeform_generations' and policyname = 'freeform_generations authenticated insert') then
    create policy "freeform_generations authenticated insert" on public.freeform_generations for insert to public with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'freeform_generations' and policyname = 'freeform_generations authenticated update') then
    create policy "freeform_generations authenticated update" on public.freeform_generations for update to public using (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'freeform_generations' and policyname = 'freeform_generations authenticated delete') then
    create policy "freeform_generations authenticated delete" on public.freeform_generations for delete to public using (auth.role() = 'authenticated');
  end if;
end
$$;

insert into storage.buckets (id, name, public)
values ('ai-fashion-studio', 'ai-fashion-studio', true)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'public_read') then
    create policy public_read on storage.objects for select to public using (bucket_id = 'ai-fashion-studio');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'authenticated_upload') then
    create policy authenticated_upload on storage.objects for insert to authenticated with check (bucket_id = 'ai-fashion-studio');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'authenticated_update') then
    create policy authenticated_update on storage.objects for update to authenticated using (bucket_id = 'ai-fashion-studio');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'authenticated_delete') then
    create policy authenticated_delete on storage.objects for delete to authenticated using (bucket_id = 'ai-fashion-studio');
  end if;
end
$$;

comment on table public.ai_models is 'AI Fashion Studio — model AI (tanpa LoRA training, PRD v0.3 §7.2). Prefix ai_ untuk hindari bentrok nama dgn tabel Deera lain.';
comment on table public.ai_cost_log is 'Log terpusat biaya real semua panggilan AI (fal.ai) Deera Studio — sumber kebenaran dashboard, mengisi celah biaya yang sebelumnya tidak tercatat sama sekali (Content Studio: caption/headline/storyboard/motion text-gen + Foto Marketing AI + Foto Gabungan Produk). Insert hanya via service-role (lib/cost-log.ts).';
comment on table public.content_posts is 'Konten marketing Instagram (caption/hashtag/kalender) yang digenerate dari AI Fashion Studio — Content Studio, Agustus 2026. image_urls = array URL foto (1 utk feed_single/reel, 2-10 utk carousel), diambil dari products.image/detail/warna_images, BUKAN upload baru.';
comment on table public.freeform_generations is 'Generate Bebas — AI image generation bebas produk (upload referensi opsional + prompt bebas), lihat app/generate-bebas/page.tsx.';
comment on column public.ai_poses.is_back_view is 'Ditandai admin di halaman Poses — foto referensi ASLI yang menunjukkan BELAKANG model. Dipakai otomatis oleh generate-set utk foto "angle" (deliverable #2 dari 4-foto-tetap), menggantikan pendekatan lama (pakai foto pose depan + instruksi teks "putar ke belakang") yang terbukti tidak reliable krn model AI cenderung niru foto referensi visual drpd ikutin instruksi teks.';
comment on column public.ai_generation_sets.lineup_color_order is 'Urutan tampil warna (kiri->kanan) di scene Lineup Warna — array of "__main__" | warna. Lihat app/lineup-warna/page.tsx.';
comment on column public.ai_generation_sets.lineup_color_refs is 'Array {warna, image}[] — foto flat-lay ASLI per warna, dikelola dari halaman Lineup Warna, independen dari ai_generations role=seri (tidak memicu generate AI per warna).';
comment on column public.ai_generation_sets.sampel_nomor is 'Label unik utk set generate yang belum punya kode produk (mode "Sampel (belum ada kode)" di /generate) — di-generate OTOMATIS server-side saat submit (app/api/generate-set/route.ts), TIDAK terhubung ke tabel sampel (Planning Repeat admin, konsep terpisah, lihat diskusi Nov 2026). Persis 1 dari product_kode/sampel_nomor yang terisi, tidak pernah dua-duanya (lihat constraint ai_generation_sets_identity_xor).';
comment on column public.ai_generation_sets.video_clip_jobs is 'Array [{requestId, sourceUrl, status, clipUrl}] — status tiap klip Kling individual sebelum digabung. Dipakai polling utk reconcile/resume progress kapan saja (termasuk setelah admin pindah halaman).';
comment on column public.ai_generation_sets.video_merge_request_id is 'request_id job fal-ai/ffmpeg-api/merge-videos, null sampai semua klip selesai & merge disubmit.';
comment on column public.ai_generation_sets.video_status is 'processing | completed | failed — null berarti belum pernah diminta generate video utk set ini.';
comment on column public.ai_generation_sets.video_url is 'URL video CERITA GABUNGAN hasil merge semua klip terpilih (fal-ai/ffmpeg-api/merge-videos).';
comment on column public.ai_generations.variant_product_images is 'Untuk image_role=seri: { "image": "<url foto full-body warna itu>" } — REVISI hemat-foto Agustus 2026, cuma 1 foto per warna (bukan lagi 7 slot). Foto detail/konstruksi lainnya dipakai ulang dari ai_generation_sets.product_images (warna utama) saat generate/regenerate.';
comment on column public.ai_generations.variant_warna is 'Untuk image_role=seri: nama warna varian yang direpresentasikan foto ini (mis. "MERAH"). Null utk role lain.';
comment on column public.ai_generations.video_status is 'queued | processing | completed | failed — null berarti belum pernah diminta generate video.';
comment on column public.ai_generations.video_url is 'URL video hasil generate AI (Kling image-to-video) dari output_image_url foto ini.';
comment on column public.content_posts.content_type is 'feed_single = 1 foto, carousel = 2-10 foto/slide, reel = butuh video (belum didukung penuh, publish API perlu products.video)';
comment on column public.content_posts.status is 'draft = belum dijadwalkan, scheduled = ada scheduled_at tapi belum publish, published = sudah live di Instagram, failed = publish gagal (lihat error_message)';
comment on column public.content_posts.theme is 'Tema kalender konten: produk_highlight | tips_styling | brand_story | promo — dipakai sbg konteks prompt LLM, BUKAN sumber klaim/testimoni palsu';
comment on column public.content_posts.video_url is 'URL video hasil generate AI (Kling image-to-video) dari salah satu foto post ini — dipakai khusus content_type=reel.';
