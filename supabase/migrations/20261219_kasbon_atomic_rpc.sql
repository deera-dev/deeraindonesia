-- Kasbon writes as atomic RPCs: each locks the row (or the employee) before
-- reading the balance, so two people saving at once can no longer overwrite
-- each other. SECURITY INVOKER keeps the existing authenticated-only RLS.

create or replace function public.add_kasbon(
  p_karyawan_id uuid,
  p_tanggal date,
  p_jumlah integer,
  p_keterangan text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row public.kasbon%rowtype;
  v_nama text;
begin
  if p_karyawan_id is null then
    raise exception 'Karyawan wajib dipilih.';
  end if;
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'Jumlah kasbon harus lebih dari 0.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('kasbon:' || p_karyawan_id::text, 0));

  select * into v_row
  from public.kasbon
  where karyawan_id = p_karyawan_id and status = 'belum'
  order by tanggal, created_at
  limit 1
  for update;

  if not found then
    insert into public.kasbon (karyawan_id, tanggal, jumlah, sisa, keterangan, status, cicilan, tambahan)
    values (p_karyawan_id, coalesce(p_tanggal, current_date), p_jumlah, p_jumlah, p_keterangan, 'belum', '[]', '[]');
    return jsonb_build_object('accumulated', false);
  end if;

  update public.kasbon
  set jumlah = v_row.jumlah + p_jumlah,
      sisa = coalesce(v_row.sisa, v_row.jumlah) + p_jumlah,
      tambahan = coalesce(v_row.tambahan, '[]'::jsonb)
        || jsonb_build_array(jsonb_build_object(
             'tanggal', coalesce(p_tanggal, current_date),
             'jumlah', p_jumlah,
             'keterangan', p_keterangan)),
      updated_at = now()
  where id = v_row.id;

  select nama into v_nama from public.karyawan where id = p_karyawan_id;

  return jsonb_build_object(
    'accumulated', true,
    'karyawan_nama', coalesce(v_nama, ''),
    'new_jumlah', v_row.jumlah + p_jumlah
  );
end;
$$;

create or replace function public.pay_kasbon(
  p_kasbon_id uuid,
  p_tanggal date,
  p_jumlah integer,
  p_keterangan text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row public.kasbon%rowtype;
  v_sisa integer;
  v_status text;
begin
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'Jumlah bayar harus lebih dari 0.';
  end if;

  select * into v_row from public.kasbon where id = p_kasbon_id for update;
  if not found then
    raise exception 'Kasbon tidak ditemukan.';
  end if;

  v_sisa := greatest(0, coalesce(v_row.sisa, v_row.jumlah) - p_jumlah);
  v_status := case when v_sisa = 0 then 'lunas' else 'belum' end;

  update public.kasbon
  set sisa = v_sisa,
      status = v_status,
      cicilan = coalesce(v_row.cicilan, '[]'::jsonb)
        || jsonb_build_array(jsonb_build_object(
             'tanggal', coalesce(p_tanggal, current_date),
             'jumlah', p_jumlah,
             'keterangan', p_keterangan)),
      updated_at = now()
  where id = v_row.id;

  return jsonb_build_object('new_sisa', v_sisa, 'new_status', v_status);
end;
$$;

create or replace function public.update_kasbon_jumlah(
  p_kasbon_id uuid,
  p_jumlah integer,
  p_tanggal date,
  p_keterangan text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row public.kasbon%rowtype;
  v_sisa integer;
  v_status text;
begin
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'Jumlah kasbon harus lebih dari 0.';
  end if;

  select * into v_row from public.kasbon where id = p_kasbon_id for update;
  if not found then
    raise exception 'Kasbon tidak ditemukan.';
  end if;

  v_sisa := p_jumlah - (v_row.jumlah - coalesce(v_row.sisa, v_row.jumlah));
  if v_sisa < 0 then
    raise exception 'Jumlah baru lebih kecil dari yang sudah dibayar.';
  end if;
  v_status := case when v_sisa = 0 then 'lunas' else 'belum' end;

  update public.kasbon
  set jumlah = p_jumlah,
      sisa = v_sisa,
      status = v_status,
      keterangan = coalesce(p_keterangan, v_row.keterangan),
      tanggal = coalesce(p_tanggal, v_row.tanggal),
      updated_at = now()
  where id = v_row.id;

  return jsonb_build_object('new_sisa', v_sisa, 'new_status', v_status);
end;
$$;

create or replace function public.update_kasbon_riwayat(
  p_kasbon_id uuid,
  p_jenis text,
  p_index integer,
  p_tanggal date,
  p_jumlah integer,
  p_keterangan text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_row public.kasbon%rowtype;
  v_list jsonb;
  v_old integer;
  v_delta integer;
  v_jumlah integer;
  v_sisa integer;
  v_status text;
begin
  if p_jenis not in ('tambah', 'cicilan') then
    raise exception 'Jenis riwayat tidak dikenal.';
  end if;
  if p_jumlah is null or p_jumlah <= 0 then
    raise exception 'Jumlah harus lebih dari 0.';
  end if;

  select * into v_row from public.kasbon where id = p_kasbon_id for update;
  if not found then
    raise exception 'Kasbon tidak ditemukan.';
  end if;

  v_list := case when p_jenis = 'tambah'
                 then coalesce(v_row.tambahan, '[]'::jsonb)
                 else coalesce(v_row.cicilan, '[]'::jsonb) end;
  if p_index is null or p_index < 0 or p_index >= jsonb_array_length(v_list) then
    raise exception 'Riwayat tidak ditemukan.';
  end if;

  v_old := coalesce((v_list -> p_index ->> 'jumlah')::integer, 0);
  v_delta := p_jumlah - v_old;
  v_list := jsonb_set(v_list, array[p_index::text], jsonb_build_object(
    'tanggal', coalesce(p_tanggal::text, v_list -> p_index ->> 'tanggal'),
    'jumlah', p_jumlah,
    'keterangan', p_keterangan));

  v_jumlah := case when p_jenis = 'tambah' then v_row.jumlah + v_delta else v_row.jumlah end;
  v_sisa := case when p_jenis = 'tambah'
                 then coalesce(v_row.sisa, v_row.jumlah) + v_delta
                 else coalesce(v_row.sisa, v_row.jumlah) - v_delta end;
  if v_sisa < 0 then
    raise exception 'Perubahan ini membuat sisa kasbon jadi negatif.';
  end if;
  if v_jumlah <= 0 then
    raise exception 'Perubahan ini membuat jumlah kasbon jadi 0 atau kurang.';
  end if;
  v_status := case when v_sisa = 0 then 'lunas' else 'belum' end;

  update public.kasbon
  set tambahan = case when p_jenis = 'tambah' then v_list else tambahan end,
      cicilan = case when p_jenis = 'cicilan' then v_list else cicilan end,
      jumlah = v_jumlah,
      sisa = v_sisa,
      status = v_status,
      updated_at = now()
  where id = v_row.id;

  return jsonb_build_object('new_jumlah', v_jumlah, 'new_sisa', v_sisa, 'new_status', v_status);
end;
$$;

revoke execute on function
  public.add_kasbon(uuid, date, integer, text),
  public.pay_kasbon(uuid, date, integer, text),
  public.update_kasbon_jumlah(uuid, integer, date, text),
  public.update_kasbon_riwayat(uuid, text, integer, date, integer, text)
from public, anon;

grant execute on function
  public.add_kasbon(uuid, date, integer, text),
  public.pay_kasbon(uuid, date, integer, text),
  public.update_kasbon_jumlah(uuid, integer, date, text),
  public.update_kasbon_riwayat(uuid, text, integer, date, integer, text)
to authenticated;
