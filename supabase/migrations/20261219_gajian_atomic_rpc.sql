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

create or replace function public.sync_jahit_cards_from_gajian(p_gajian_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_kode text;
  v_contrib record;
  v_card record;
  v_queue jsonb;
  v_idx integer;
  v_remaining integer;
  v_cur jsonb;
  v_updated integer := 0;
  v_synced text[] := '{}';
  v_any boolean;
begin
  for v_kode in
    select distinct it ->> 'kode_produk'
    from public.gaji_finishing f, jsonb_array_elements(coalesce(f.items, '[]'::jsonb)) it
    where f.gajian_id = p_gajian_id
      and coalesce((it ->> 'jumlah')::numeric, 0) > 0
      and coalesce(it ->> 'kode_produk', '') <> ''
  loop
    select coalesce(jsonb_agg(jsonb_build_object(
             'karyawan_id', c.karyawan_id,
             'karyawan_nama', c.karyawan_nama,
             'qty', c.qty) order by c.created_at, c.id), '[]'::jsonb)
      into v_queue
    from (
      select j.id, j.created_at, j.karyawan_id,
             coalesce(k.nama, '—') as karyawan_nama,
             sum(coalesce((it ->> 'jumlah')::numeric, 0))::integer as qty
      from public.gaji_jahit j
      left join public.karyawan k on k.id = j.karyawan_id
      cross join lateral jsonb_array_elements(coalesce(j.kartu_items, '[]'::jsonb)) it
      where j.gajian_id = p_gajian_id
        and it ->> 'kode' = v_kode
        and coalesce((it ->> 'jumlah')::numeric, 0) > 0
      group by j.id, j.created_at, j.karyawan_id, k.nama
    ) c;

    continue when jsonb_array_length(v_queue) = 0;

    v_idx := 0;
    v_remaining := coalesce((v_queue -> 0 ->> 'qty')::integer, 0);
    v_any := false;

    for v_card in
      select id, qty from public.jahit_cards
      where kode_produk = v_kode and status <> 'done'
      order by created_at
      for update
    loop
      while v_idx < jsonb_array_length(v_queue) and v_remaining <= 0 loop
        v_idx := v_idx + 1;
        v_remaining := coalesce((v_queue -> v_idx ->> 'qty')::integer, 0);
      end loop;
      exit when v_idx >= jsonb_array_length(v_queue);
      v_cur := v_queue -> v_idx;

      update public.jahit_cards
      set status = 'done',
          karyawan_id = (v_cur ->> 'karyawan_id')::uuid,
          karyawan_nama = v_cur ->> 'karyawan_nama',
          assigned_at = now(),
          moved_to_progress_at = now(),
          moved_to_finishing_at = now(),
          done_at = now(),
          updated_at = now()
      where id = v_card.id;

      v_updated := v_updated + 1;
      v_any := true;
      v_remaining := v_remaining - coalesce(v_card.qty, 0);
    end loop;

    if v_any then
      v_synced := v_synced || v_kode;
    end if;
  end loop;

  return jsonb_build_object('updated_cards', v_updated, 'kode_synced', to_jsonb(v_synced));
end;
$$;

create or replace function public.apply_finishing_stock_intake(
  p_gajian_finishing_id uuid,
  p_rows jsonb
)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row jsonb;
  v_qty integer;
  v_email text;
  v_name text;
  v_count integer := 0;
begin
  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_email, v_name
  from public.profiles where id = auth.uid();

  for v_row in select * from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb))
  loop
    v_qty := coalesce((v_row ->> 'qtyDitambahkan')::integer, 0);
    continue when v_qty <= 0;

    perform public.increment_stok_gudang(
      p_kode => v_row ->> 'kode',
      p_size => v_row ->> 'size',
      p_warna => v_row ->> 'warna',
      p_delta => v_qty
    );

    if coalesce(v_row ->> 'cardId', '') <> '' then
      update public.jahit_cards
      set status = 'done', done_at = now(), updated_at = now()
      where id = (v_row ->> 'cardId')::uuid;
    elsif coalesce(v_row ->> 'cmtKirimId', '') <> '' then
      update public.cmt_jahit_kirim
      set status = 'selesai', updated_at = now()
      where id = (v_row ->> 'cmtKirimId')::uuid;
    end if;

    insert into public.stok_masuk_log (
      kode, size, warna, qty_kartu, stok_sebelum, terjual_sebelum, qty_ditambahkan,
      jahit_card_id, cmt_jahit_kirim_id, gajian_finishing_id, created_by, created_by_name
    ) values (
      v_row ->> 'kode',
      v_row ->> 'size',
      v_row ->> 'warna',
      coalesce((v_row ->> 'qtyKartu')::integer, 0),
      coalesce((v_row ->> 'stokSaatIni')::integer, 0),
      coalesce((v_row ->> 'terjualSaatIni')::integer, 0),
      v_qty,
      nullif(v_row ->> 'cardId', '')::uuid,
      nullif(v_row ->> 'cmtKirimId', '')::uuid,
      p_gajian_finishing_id,
      v_email,
      v_name
    );
    v_count := v_count + 1;
  end loop;

  return v_count;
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

  return jsonb_build_object(
    'total_gaji', v_total,
    'kasbon_dipotong', v_applied,
    'kartu_jahit', public.sync_jahit_cards_from_gajian(p_gajian_id)
  );
end;
$$;

revoke execute on function
  public.create_gajian_periode(date),
  public.delete_gajian_periode(uuid),
  public.save_gaji_jahit(uuid, jsonb),
  public.delete_gaji_jahit(uuid),
  public.sync_pending_cmt_into_gajian(uuid, jsonb),
  public.sync_jahit_cards_from_gajian(uuid),
  public.apply_finishing_stock_intake(uuid, jsonb),
  public.finalize_gajian(uuid, integer, jsonb, jsonb, integer, date)
from public, anon;

grant execute on function
  public.create_gajian_periode(date),
  public.delete_gajian_periode(uuid),
  public.save_gaji_jahit(uuid, jsonb),
  public.delete_gaji_jahit(uuid),
  public.sync_pending_cmt_into_gajian(uuid, jsonb),
  public.sync_jahit_cards_from_gajian(uuid),
  public.apply_finishing_stock_intake(uuid, jsonb),
  public.finalize_gajian(uuid, integer, jsonb, jsonb, integer, date)
to authenticated;
