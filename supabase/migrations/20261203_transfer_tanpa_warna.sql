-- Transfer Tanpa Warna (Desember 2026) — permintaan: "saya mau di transfer
-- stok bisa transfer tanpa warna, jadi masuknya ke stok tanpa warna, jadi
-- ditransfer masukin total jumlahnya aja, ini case jika di pasar, karena
-- makan waktu SO dengan warna di pasar, jadi SO lengkap itu di gudang aja,
-- nah nanti kalau belum ada data warnanya terus ada yang beli, langsung
-- pilih warna real aja, nanti otomatis yang tanpa warna langsung dapet
-- warnanya."
--
-- Item transfer baru boleh membawa flag `aggregate: true` dengan
-- `warna: "_"` dan `qty` berupa TOTAL per kode+size (tanpa breakdown
-- warna). Saat di-approve, qty itu dipotong dari AGREGAT semua baris
-- warna kode+size tersebut di lokasi asal (warna dgn stok terbanyak
-- dipotong duluan), dan SELURUHNYA masuk sbg stok warna "_" di lokasi
-- tujuan. Reconciliation otomatis saat warna real-nya dipilih di kasir
-- SUDAH ada lebih dulu lewat splitPendingAdjustments
-- (apps/pos/src/features/penjualan/hooks.js) — tidak perlu diubah.
--
-- Item TANPA flag `aggregate` (termasuk item warna="_" lama dari sisa Stok
-- Opname yang belum dibagi warna) tetap lewat jalur lama (exact-match satu
-- baris) — tidak ada perubahan perilaku utk data/transfer yang sudah ada.
CREATE OR REPLACE FUNCTION public.approve_transfer(p_transfer_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_transfer        transfers%rowtype;
  v_before          jsonb;
  v_item            jsonb;
  v_kode            text;
  v_size            text;
  v_warna           text;
  v_qty             integer;
  v_is_aggregate    boolean;
  v_row_id          uuid;
  v_from            text;
  v_to              text;
  v_total_qty       integer := 0;
  v_updated_rows    integer;
  v_valid_locations text[] := array['gudang', 'cideng', 'tegalgubug', 'ngorder'];
  v_approver_email  text;
  v_approver_name   text;
  v_from_qty        integer;
  v_actual_qty      integer;
  v_remaining       integer;
  v_take            integer;
  v_src_row         record;
begin
  select email, coalesce(full_name, split_part(email, '@', 1))
    into v_approver_email, v_approver_name
  from public.profiles where id = auth.uid();

  select * into v_transfer from transfers where id = p_transfer_id for update;

  if not found then
    raise exception 'Transfer tidak ditemukan.';
  end if;

  if v_transfer.status <> 'pending' then
    raise exception 'Transfer sudah tidak bisa di-approve.';
  end if;

  v_before := to_jsonb(v_transfer);
  v_from := v_transfer.from_location;
  v_to := v_transfer.to_location;

  if not (v_from = any(v_valid_locations)) then
    raise exception 'from_location tidak valid: %', v_from;
  end if;

  select coalesce(sum(coalesce((elem ->> 'qty')::integer, 0)), 0)
  into v_total_qty
  from jsonb_array_elements(v_transfer.items) elem;

  update transfers
  set status = 'approved',
      approved_by = v_approver_email,
      approved_at = now()
  where id = p_transfer_id
    and status = 'pending';

  get diagnostics v_updated_rows = row_count;
  if v_updated_rows = 0 then
    raise exception 'Transfer sudah tidak bisa di-approve.';
  end if;

  for v_item in select * from jsonb_array_elements(v_transfer.items)
  loop
    v_kode := v_item ->> 'kode';
    v_size := v_item ->> 'size';
    v_warna := nullif(v_item ->> 'warna', '');
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);
    v_is_aggregate := coalesce((v_item ->> 'aggregate')::boolean, false);

    if v_qty <= 0 then
      continue;
    end if;

    if v_warna = '_' and v_is_aggregate then
      -- Tanpa warna: potong dari agregat semua baris warna kode+size ini
      -- di lokasi asal (warna dgn stok terbanyak dipotong duluan), lalu
      -- masuk SELURUHNYA sbg baris warna "_" di lokasi tujuan.
      v_remaining := v_qty;

      for v_src_row in execute format(
        'select id, coalesce(%I, 0) as qty from stok_warna where kode = $1 and size = $2 and coalesce(%I, 0) > 0 order by coalesce(%I, 0) desc, warna',
        v_from, v_from, v_from
      ) using v_kode, v_size
      loop
        exit when v_remaining <= 0;
        v_take := least(v_remaining, v_src_row.qty);
        if v_take <= 0 then
          continue;
        end if;
        execute format(
          'update stok_warna set %I = greatest(0, coalesce(%I, 0) - $1), updated_at = now() where id = $2',
          v_from, v_from
        ) using v_take, v_src_row.id;
        v_remaining := v_remaining - v_take;
      end loop;

      v_actual_qty := v_qty - v_remaining;

      if v_actual_qty > 0 and v_to = any(v_valid_locations) then
        execute format(
          'insert into stok_warna (kode, size, warna, %I, updated_at) values ($1, $2, $3, $4, now())
           on conflict (kode, size, warna) do update set %I = coalesce(stok_warna.%I, 0) + $4, updated_at = now()',
          v_to, v_to, v_to
        ) using v_kode, v_size, '_', v_actual_qty;
      end if;

      continue;
    end if;

    select id into v_row_id
    from stok_warna
    where kode = v_kode
      and size = v_size
      and ((v_warna is null and warna is null) or warna = v_warna)
    limit 1;

    if v_row_id is null then
      continue;
    end if;

    execute format('select coalesce(%I, 0) from stok_warna where id = $1', v_from)
      into v_from_qty using v_row_id;
    v_actual_qty := least(v_qty, coalesce(v_from_qty, 0));

    if v_actual_qty <= 0 then
      continue;
    end if;

    if v_to = any(v_valid_locations) then
      execute format(
        'update stok_warna set %I = greatest(0, coalesce(%I, 0) - $1), %I = coalesce(%I, 0) + $1, updated_at = now() where id = $2',
        v_from, v_from, v_to, v_to
      ) using v_actual_qty, v_row_id;
    else
      execute format(
        'update stok_warna set %I = greatest(0, coalesce(%I, 0) - $1), updated_at = now() where id = $2',
        v_from, v_from
      ) using v_actual_qty, v_row_id;
    end if;
  end loop;

  begin
    insert into product_history (
      action, category, kode, nama, snapshot, before_snapshot, user_email, user_name
    ) values (
      'transfer-approve',
      'transfer',
      v_transfer.transfer_no,
      v_from || ' → ' || v_to || ' · ' || v_total_qty::text || ' pcs',
      v_before || jsonb_build_object('status', 'approved', 'approved_by', v_approver_email),
      v_before,
      v_approver_email,
      v_approver_name
    );
  exception when others then
    null;
  end;

  return jsonb_build_object('success', true, 'transfer_id', p_transfer_id);
end;
$function$;
