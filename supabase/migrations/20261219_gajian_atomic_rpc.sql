-- Gajian multi-step writes as atomic RPCs, so a failure halfway can no longer
-- leave a periode, jahit card, CMT setoran or kasbon half-updated.
-- SECURITY INVOKER keeps the existing authenticated-only RLS.

create or replace function public.create_gajian_periode(p_tanggal_sabtu date)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
begin
  if p_tanggal_sabtu is null then
    raise exception 'Tanggal Sabtu wajib diisi.';
  end if;
  insert into public.gajian_minggu (tanggal_sabtu, status)
  values (p_tanggal_sabtu, 'draft')
  returning id into v_id;
  return v_id;
exception
  when unique_violation then
    raise exception 'Periode dengan tanggal Sabtu ini sudah ada.';
end;
$$;

create or replace function public.delete_gajian_periode(p_gajian_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from public.gajian_minggu where id = p_gajian_id;
  if not found then
    raise exception 'Periode gajian tidak ditemukan.';
  end if;
end;
$$;

create or replace function public.save_gaji_jahit(p_id uuid, p_payload jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := p_id;
  v_prev jsonb := '[]'::jsonb;
  v_next jsonb := coalesce(p_payload -> 'kartu_items', '[]'::jsonb);
  v_prev_ids uuid[];
  v_next_ids uuid[];
begin
  if p_id is not null then
    select coalesce(kartu_items, '[]'::jsonb) into v_prev
    from public.gaji_jahit where id = p_id for update;
    if not found then
      raise exception 'Data gaji jahit tidak ditemukan.';
    end if;
    update public.gaji_jahit
    set gajian_id = (p_payload ->> 'gajian_id')::uuid,
        karyawan_id = (p_payload ->> 'karyawan_id')::uuid,
        kartu_items = v_next,
        permak_items = coalesce(p_payload -> 'permak_items', '[]'::jsonb),
        total_upah = coalesce((p_payload ->> 'total_upah')::integer, 0)
    where id = p_id;
  else
    insert into public.gaji_jahit (gajian_id, karyawan_id, kartu_items, permak_items, total_upah)
    values (
      (p_payload ->> 'gajian_id')::uuid,
      (p_payload ->> 'karyawan_id')::uuid,
      v_next,
      coalesce(p_payload -> 'permak_items', '[]'::jsonb),
      coalesce((p_payload ->> 'total_upah')::integer, 0)
    )
    returning id into v_id;
  end if;

  select coalesce(array_agg(distinct (e ->> 'jahit_card_id')::uuid), '{}')
    into v_prev_ids
  from jsonb_array_elements(v_prev) e
  where coalesce(e ->> 'jahit_card_id', '') <> '';

  select coalesce(array_agg(distinct (e ->> 'jahit_card_id')::uuid), '{}')
    into v_next_ids
  from jsonb_array_elements(v_next) e
  where coalesce(e ->> 'jahit_card_id', '') <> '';

  update public.jahit_cards
  set status = 'ready_finishing', done_at = null, gajian_jahit_id = null, updated_at = now()
  where id = any (v_prev_ids) and not (id = any (v_next_ids));

  update public.jahit_cards
  set status = 'done', done_at = now(), gajian_jahit_id = v_id, updated_at = now()
  where id = any (v_next_ids) and not (id = any (v_prev_ids));

  return v_id;
end;
$$;

create or replace function public.delete_gaji_jahit(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_items jsonb;
begin
  select coalesce(kartu_items, '[]'::jsonb) into v_items
  from public.gaji_jahit where id = p_id for update;
  if not found then
    raise exception 'Data gaji jahit tidak ditemukan.';
  end if;

  update public.jahit_cards
  set status = 'ready_finishing', done_at = null, gajian_jahit_id = null, updated_at = now()
  where id in (
    select (e ->> 'jahit_card_id')::uuid
    from jsonb_array_elements(v_items) e
    where coalesce(e ->> 'jahit_card_id', '') <> ''
  );

  delete from public.gaji_jahit where id = p_id;
end;
$$;

create or replace function public.sync_pending_cmt_into_gajian(p_gajian_id uuid, p_group jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_jahit_ids uuid[];
  v_full_ids uuid[];
  v_locked integer;
begin
  select coalesce(array_agg(value::uuid), '{}') into v_jahit_ids
  from jsonb_array_elements_text(coalesce(p_group -> 'jahitIds', '[]'::jsonb));
  select coalesce(array_agg(value::uuid), '{}') into v_full_ids
  from jsonb_array_elements_text(coalesce(p_group -> 'fullIds', '[]'::jsonb));

  if cardinality(v_jahit_ids) + cardinality(v_full_ids) = 0 then
    raise exception 'Tidak ada setoran CMT yang dipilih.';
  end if;

  select count(*) into v_locked from (
    select id from public.cmt_jahit_kirim
    where id = any (v_jahit_ids) and gaji_cmt_id is null
    for update
  ) j;
  if v_locked <> cardinality(v_jahit_ids) then
    raise exception 'Sebagian setoran CMT ini sudah masuk gajian. Muat ulang halaman lalu coba lagi.';
  end if;

  select count(*) into v_locked from (
    select id from public.cmt_setoran_full
    where id = any (v_full_ids) and gaji_cmt_id is null
    for update
  ) f;
  if v_locked <> cardinality(v_full_ids) then
    raise exception 'Sebagian setoran CMT ini sudah masuk gajian. Muat ulang halaman lalu coba lagi.';
  end if;

  insert into public.gaji_cmt
    (gajian_id, nama_vendor, jumlah_kirim, jumlah_terima, harga_upah, total_upah, catatan)
  values (
    p_gajian_id,
    p_group ->> 'namaVendor',
    coalesce((p_group ->> 'jumlahKirim')::integer, 0),
    coalesce((p_group ->> 'jumlahTerima')::integer, 0),
    coalesce((p_group ->> 'hargaUpah')::integer, 0),
    coalesce((p_group ->> 'totalUpah')::integer, 0),
    'Otomatis dari setoran CMT'
  )
  returning id into v_id;

  update public.cmt_jahit_kirim set gaji_cmt_id = v_id where id = any (v_jahit_ids);
  update public.cmt_setoran_full set gaji_cmt_id = v_id where id = any (v_full_ids);

  return v_id;
end;
$$;

create or replace function public.finalize_gajian(
  p_gajian_id uuid,
  p_pettycash integer,
  p_tambahan jsonb,
  p_kasbon_deductions jsonb,
  p_total_request integer,
  p_tanggal date
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_gajian public.gajian_minggu%rowtype;
  v_potong integer;
  v_jahit integer;
  v_finishing integer;
  v_qa integer;
  v_kreatif integer;
  v_cmt integer;
  v_total integer;
  v_ded jsonb;
  v_kasbon public.kasbon%rowtype;
  v_jumlah integer;
  v_sisa integer;
  v_applied integer := 0;
begin
  select * into v_gajian from public.gajian_minggu where id = p_gajian_id for update;
  if not found then
    raise exception 'Periode gajian tidak ditemukan.';
  end if;
  if v_gajian.status = 'final' then
    raise exception 'Gajian periode ini sudah final.';
  end if;

  select coalesce(sum(total_upah), 0) into v_potong from public.gaji_potong where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_jahit from public.gaji_jahit where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_finishing from public.gaji_finishing where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_qa from public.gaji_qc where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_kreatif from public.gaji_kreatif where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_cmt from public.gaji_cmt where gajian_id = p_gajian_id;
  v_total := v_potong + v_jahit + v_finishing + v_qa + v_kreatif + v_cmt;

  update public.gajian_minggu
  set status = 'final',
      total_potong = v_potong,
      total_jahit = v_jahit,
      total_finishing = v_finishing,
      total_qa = v_qa,
      total_kreatif = v_kreatif,
      total_cmt = v_cmt,
      total_gaji = v_total,
      pettycash = coalesce(p_pettycash, 0),
      tambahan = coalesce(p_tambahan, '[]'::jsonb),
      kasbon_deductions = coalesce(p_kasbon_deductions, '[]'::jsonb),
      total_request = coalesce(p_total_request, 0),
      updated_at = now()
  where id = p_gajian_id;

  for v_ded in select * from jsonb_array_elements(coalesce(p_kasbon_deductions, '[]'::jsonb))
  loop
    v_jumlah := coalesce((v_ded ->> 'jumlah')::integer, 0);
    continue when v_jumlah <= 0;

    select * into v_kasbon from public.kasbon
    where id = (v_ded ->> 'kasbon_id')::uuid and status = 'belum'
    for update;
    continue when not found;

    v_sisa := greatest(0, coalesce(v_kasbon.sisa, v_kasbon.jumlah) - v_jumlah);
    update public.kasbon
    set sisa = v_sisa,
        status = case when v_sisa = 0 then 'lunas' else 'belum' end,
        cicilan = coalesce(v_kasbon.cicilan, '[]'::jsonb)
          || jsonb_build_array(jsonb_build_object(
               'tanggal', coalesce(p_tanggal, current_date),
               'jumlah', v_jumlah,
               'keterangan', 'Potongan gajian ' || v_gajian.tanggal_sabtu::text)),
        updated_at = now()
    where id = v_kasbon.id;
    v_applied := v_applied + 1;
  end loop;

  if coalesce(p_pettycash, 0) > 0 then
    insert into public.pettycash (tanggal, jenis, kategori, keterangan, jumlah)
    values (
      coalesce(p_tanggal, current_date),
      'isi',
      'Lainnya',
      'Reimburse Uang Denny & Wulan - Gajian ' || v_gajian.tanggal_sabtu::text,
      p_pettycash
    );
  end if;

  return jsonb_build_object('total_gaji', v_total, 'kasbon_dipotong', v_applied);
end;
$$;

revoke execute on function
  public.create_gajian_periode(date),
  public.delete_gajian_periode(uuid),
  public.save_gaji_jahit(uuid, jsonb),
  public.delete_gaji_jahit(uuid),
  public.sync_pending_cmt_into_gajian(uuid, jsonb),
  public.finalize_gajian(uuid, integer, jsonb, jsonb, integer, date)
from public, anon;

grant execute on function
  public.create_gajian_periode(date),
  public.delete_gajian_periode(uuid),
  public.save_gaji_jahit(uuid, jsonb),
  public.delete_gaji_jahit(uuid),
  public.sync_pending_cmt_into_gajian(uuid, jsonb),
  public.finalize_gajian(uuid, integer, jsonb, jsonb, integer, date)
to authenticated;
