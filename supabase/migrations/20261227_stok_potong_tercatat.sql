-- Stok tidak boleh bertambah sendiri saat transaksi dihapus atau diedit.
-- Dulu: jual 5 pcs saat stok 2 -> stok jadi 0 (dibatasi), tapi hapus transaksi
-- mengembalikan 5 -> stok 5. Sekarang yang disimpan di sales.stok_adjustments
-- adalah jumlah yang benar-benar dipotong (permintaan asli di delta_diminta),
-- jadi hapus/edit hanya mengembalikan jumlah itu.
-- Juga: server menolak penjualan/retur dengan jumlah barang kurang dari 1
-- (qty per barang atau qty per warna).
-- Rollback: jalankan ulang 20261126_apply_stok_adjustments_rpc.sql dan
-- 20261224_sales_simpan_stok_satu_langkah.sql, lalu DROP FUNCTION
-- public.apply_stok_adjustments_tercatat(jsonb) dan public.pos_cek_qty(jsonb).

CREATE OR REPLACE FUNCTION public.apply_stok_adjustments_tercatat(p_adjustments jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_item     jsonb;
  v_location text;
  v_delta    integer;
  v_now      integer;
  v_applied  integer;
  v_out      jsonb := '[]'::jsonb;
BEGIN
  FOR v_item IN SELECT * FROM jsonb_array_elements(public.pos_jsonb_array(p_adjustments))
  LOOP
    v_location := v_item ->> 'location';
    v_delta := COALESCE((v_item ->> 'delta')::integer, 0);

    IF v_delta = 0 OR v_item ->> 'kode' IS NULL OR v_item ->> 'size' IS NULL OR v_item ->> 'warna' IS NULL THEN
      CONTINUE;
    END IF;

    IF v_location IS NULL OR NOT (v_location = ANY (ARRAY['gudang', 'cideng', 'tegalgubug'])) THEN
      RAISE EXCEPTION 'Lokasi tidak valid: %', v_location;
    END IF;

    EXECUTE format(
      'SELECT COALESCE(%I, 0) FROM stok_warna WHERE kode = $1 AND size = $2 AND warna = $3 FOR UPDATE',
      v_location
    ) INTO v_now USING v_item ->> 'kode', v_item ->> 'size', v_item ->> 'warna';

    IF v_now IS NULL THEN
      v_applied := 0;
    ELSIF v_delta < 0 THEN
      v_applied := -LEAST(v_now, -v_delta);
    ELSE
      v_applied := v_delta;
    END IF;

    IF v_applied <> 0 THEN
      EXECUTE format(
        'UPDATE stok_warna SET %I = COALESCE(%I, 0) + $1, updated_at = now() WHERE kode = $2 AND size = $3 AND warna = $4',
        v_location, v_location
      ) USING v_applied, v_item ->> 'kode', v_item ->> 'size', v_item ->> 'warna';
    END IF;

    IF v_applied = v_delta THEN
      v_out := v_out || jsonb_build_array(v_item - 'delta_diminta');
    ELSE
      v_out := v_out || jsonb_build_array(
        jsonb_set(v_item, '{delta}', to_jsonb(v_applied)) || jsonb_build_object('delta_diminta', v_delta)
      );
    END IF;
  END LOOP;

  RETURN v_out;
END;
$$;

CREATE OR REPLACE FUNCTION public.apply_stok_adjustments(p_adjustments jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object('success', true, 'applied', public.apply_stok_adjustments_tercatat(p_adjustments));
END;
$$;

CREATE OR REPLACE FUNCTION public.pos_cek_qty(p_items jsonb)
RETURNS void
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_item  jsonb;
  v_warna jsonb;
BEGIN
  FOR v_item IN SELECT * FROM jsonb_array_elements(public.pos_jsonb_array(p_items))
  LOOP
    IF jsonb_typeof(v_item -> 'qty') = 'number' AND (v_item ->> 'qty')::numeric < 1 THEN
      RAISE EXCEPTION 'Jumlah barang minimal 1 (%, %)', v_item ->> 'kode', v_item ->> 'size' USING ERRCODE = '22023';
    END IF;
    FOR v_warna IN SELECT * FROM jsonb_array_elements(public.pos_jsonb_array(v_item -> 'warna'))
    LOOP
      IF jsonb_typeof(v_warna -> 'qty') = 'number' AND (v_warna ->> 'qty')::numeric < 1 THEN
        RAISE EXCEPTION 'Jumlah barang minimal 1 (%, %, %)', v_item ->> 'kode', v_item ->> 'size', v_warna ->> 'nama' USING ERRCODE = '22023';
      END IF;
    END LOOP;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_sale_with_stok(p_sale jsonb, p_apply_stok boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_id         uuid;
  v_client_ref uuid := NULLIF(p_sale ->> 'client_ref', '')::uuid;
  v_stok       jsonb := public.pos_jsonb_array(p_sale -> 'stok_adjustments');
  v_type       text := COALESCE(p_sale ->> 'type', 'sale');
  v_applied    jsonb;
BEGIN
  IF p_sale IS NULL OR jsonb_typeof(p_sale) <> 'object' THEN
    RAISE EXCEPTION 'Data transaksi kosong';
  END IF;

  IF v_client_ref IS NOT NULL THEN
    SELECT id INTO v_id FROM sales WHERE client_ref = v_client_ref;
    IF v_id IS NOT NULL THEN
      RETURN jsonb_build_object('id', v_id, 'is_new', false);
    END IF;
  END IF;

  PERFORM public.pos_cek_qty(p_sale -> 'items');

  INSERT INTO sales (
    date, created_at, type, location, buyer_name, buyer_hp, pelanggan_id,
    items, discount, total, stok_adjustments, edit_history,
    created_by_email, created_by_name, client_ref
  ) VALUES (
    (p_sale ->> 'date')::date,
    COALESCE((p_sale ->> 'created_at')::timestamptz, now()),
    v_type,
    p_sale ->> 'location',
    p_sale ->> 'buyer_name',
    p_sale ->> 'buyer_hp',
    NULLIF(p_sale ->> 'pelanggan_id', '')::uuid,
    public.pos_jsonb_array(p_sale -> 'items'),
    COALESCE((p_sale ->> 'discount')::integer, 0),
    COALESCE((p_sale ->> 'total')::integer, 0),
    v_stok,
    public.pos_jsonb_array(p_sale -> 'edit_history'),
    p_sale ->> 'created_by_email',
    p_sale ->> 'created_by_name',
    v_client_ref
  )
  ON CONFLICT (client_ref) WHERE client_ref IS NOT NULL DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    SELECT id INTO v_id FROM sales WHERE client_ref = v_client_ref;
    RETURN jsonb_build_object('id', v_id, 'is_new', false);
  END IF;

  IF COALESCE(p_apply_stok, true) THEN
    v_applied := public.apply_stok_adjustments_tercatat(v_stok);
    IF v_applied IS DISTINCT FROM v_stok THEN
      UPDATE sales SET stok_adjustments = v_applied WHERE id = v_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', v_id,
    'is_new', true,
    'stok_kurang', COALESCE(v_applied IS DISTINCT FROM v_stok AND p_apply_stok, false)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.update_sale_with_stok(p_id uuid, p_patch jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_old     jsonb;
  v_new     jsonb := public.pos_jsonb_array(p_patch -> 'stok_adjustments');
  v_applied jsonb;
BEGIN
  SELECT stok_adjustments INTO v_old FROM sales WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan di server' USING ERRCODE = 'P0002';
  END IF;

  IF p_patch ? 'items' THEN
    PERFORM public.pos_cek_qty(p_patch -> 'items');
  END IF;

  PERFORM public.apply_stok_adjustments_tercatat(public.pos_reverse_adjustments(v_old));
  v_applied := public.apply_stok_adjustments_tercatat(v_new);

  UPDATE sales SET
    items        = CASE WHEN p_patch ? 'items' THEN public.pos_jsonb_array(p_patch -> 'items') ELSE items END,
    discount     = CASE WHEN p_patch ? 'discount' THEN COALESCE((p_patch ->> 'discount')::integer, 0) ELSE discount END,
    total        = CASE WHEN p_patch ? 'total' THEN COALESCE((p_patch ->> 'total')::integer, 0) ELSE total END,
    buyer_name   = CASE WHEN p_patch ? 'buyer_name' THEN p_patch ->> 'buyer_name' ELSE buyer_name END,
    buyer_hp     = CASE WHEN p_patch ? 'buyer_hp' THEN p_patch ->> 'buyer_hp' ELSE buyer_hp END,
    edit_history = CASE WHEN p_patch ? 'edit_history' THEN public.pos_jsonb_array(p_patch -> 'edit_history') ELSE edit_history END,
    stok_adjustments = v_applied
  WHERE id = p_id;

  RETURN jsonb_build_object('id', p_id, 'stok_kurang', v_applied IS DISTINCT FROM v_new);
END;
$$;

REVOKE ALL ON FUNCTION public.apply_stok_adjustments_tercatat(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.pos_cek_qty(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.apply_stok_adjustments(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_sale_with_stok(jsonb, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_sale_with_stok(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_stok_adjustments_tercatat(jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.pos_cek_qty(jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.apply_stok_adjustments(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_sale_with_stok(jsonb, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_sale_with_stok(uuid, jsonb) TO authenticated;
