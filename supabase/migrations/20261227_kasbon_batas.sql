-- Kasbon: bayar melebihi sisa ditolak (D-04), dan kasbon maksimal
-- Rp 100.000.000 per transaksi (D-05). Rollback: jalankan ulang
-- add_kasbon, pay_kasbon, update_kasbon_jumlah dari 20261219_kasbon_atomic_rpc.sql.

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
  if p_jumlah > 100000000 then
    raise exception 'Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.';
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

  if p_jumlah > coalesce(v_row.sisa, v_row.jumlah) then
    raise exception 'Bayar melebihi sisa kasbon (sisa Rp %).',
      replace(to_char(coalesce(v_row.sisa, v_row.jumlah), 'FM999,999,999,999'), ',', '.');
  end if;

  v_sisa := coalesce(v_row.sisa, v_row.jumlah) - p_jumlah;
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
  if p_jumlah > 100000000 then
    raise exception 'Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.';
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
