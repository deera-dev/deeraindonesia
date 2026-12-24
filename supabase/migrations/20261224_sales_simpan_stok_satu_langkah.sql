-- POS dulu menyimpan penjualan dan memotong stok lewat 2 permintaan terpisah
-- (insert sales, lalu RPC apply_stok_adjustments). Kalau permintaan kedua
-- gagal (sinyal putus), errornya diabaikan dan stok server tidak berkurang.
-- Fungsi di bawah menyimpan baris sales dan perubahan stoknya dalam SATU
-- transaksi database: keduanya masuk, atau tidak ada yang masuk.
--
-- Tidak mengubah tabel, kolom, index, atau data. Hanya menambah 3 fungsi.
-- Pemotongan stok tetap lewat apply_stok_adjustments yang sudah ada
-- (lokasi yang diterima tetap gudang/cideng/tegalgubug).

CREATE OR REPLACE FUNCTION public.pos_jsonb_array(p_value jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE WHEN jsonb_typeof(p_value) = 'array' THEN p_value ELSE '[]'::jsonb END;
$$;

CREATE OR REPLACE FUNCTION public.pos_reverse_adjustments(p_adjustments jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_set(e, '{delta}', to_jsonb(-COALESCE((e ->> 'delta')::integer, 0)))
    ),
    '[]'::jsonb
  )
  FROM jsonb_array_elements(public.pos_jsonb_array(p_adjustments)) AS e;
$$;

-- Simpan transaksi (sale atau retur) + potong/kembalikan stok sekaligus.
-- client_ref yang sudah ada -> tidak membuat baris baru dan tidak menyentuh
-- stok lagi (stoknya sudah diterapkan di transaksi yang sama saat baris itu
-- dibuat). p_apply_stok = false untuk pembayaran keep yang stoknya sudah
-- dipotong saat keep ditandai terkirim.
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
BEGIN
  IF p_sale IS NULL OR jsonb_typeof(p_sale) <> 'object' THEN
    RAISE EXCEPTION 'Data transaksi kosong';
  END IF;

  INSERT INTO sales (
    date, created_at, type, location, buyer_name, buyer_hp, pelanggan_id,
    items, discount, total, stok_adjustments, edit_history,
    created_by_email, created_by_name, client_ref
  ) VALUES (
    (p_sale ->> 'date')::date,
    COALESCE((p_sale ->> 'created_at')::timestamptz, now()),
    COALESCE(p_sale ->> 'type', 'sale'),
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
    PERFORM public.apply_stok_adjustments(v_stok);
  END IF;

  RETURN jsonb_build_object('id', v_id, 'is_new', true);
END;
$$;

-- Edit transaksi: stok lama (yang tersimpan di server) dikembalikan, stok
-- baru dipotong, dan baris sales diubah, dalam satu transaksi.
CREATE OR REPLACE FUNCTION public.update_sale_with_stok(p_id uuid, p_patch jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_old jsonb;
  v_new jsonb := public.pos_jsonb_array(p_patch -> 'stok_adjustments');
BEGIN
  SELECT stok_adjustments INTO v_old FROM sales WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan di server' USING ERRCODE = 'P0002';
  END IF;

  UPDATE sales SET
    items        = CASE WHEN p_patch ? 'items' THEN public.pos_jsonb_array(p_patch -> 'items') ELSE items END,
    discount     = CASE WHEN p_patch ? 'discount' THEN COALESCE((p_patch ->> 'discount')::integer, 0) ELSE discount END,
    total        = CASE WHEN p_patch ? 'total' THEN COALESCE((p_patch ->> 'total')::integer, 0) ELSE total END,
    buyer_name   = CASE WHEN p_patch ? 'buyer_name' THEN p_patch ->> 'buyer_name' ELSE buyer_name END,
    buyer_hp     = CASE WHEN p_patch ? 'buyer_hp' THEN p_patch ->> 'buyer_hp' ELSE buyer_hp END,
    edit_history = CASE WHEN p_patch ? 'edit_history' THEN public.pos_jsonb_array(p_patch -> 'edit_history') ELSE edit_history END,
    stok_adjustments = v_new
  WHERE id = p_id;

  PERFORM public.apply_stok_adjustments(public.pos_reverse_adjustments(v_old) || v_new);

  RETURN jsonb_build_object('id', p_id);
END;
$$;

-- Hapus transaksi: baris sales dihapus dan stoknya dikembalikan sekaligus,
-- memakai stok_adjustments yang tersimpan di server.
CREATE OR REPLACE FUNCTION public.delete_sale_with_stok(p_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_old jsonb;
BEGIN
  DELETE FROM sales WHERE id = p_id RETURNING stok_adjustments INTO v_old;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transaksi tidak ditemukan di server' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.apply_stok_adjustments(public.pos_reverse_adjustments(v_old));

  RETURN jsonb_build_object('id', p_id);
END;
$$;

REVOKE ALL ON FUNCTION public.create_sale_with_stok(jsonb, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_sale_with_stok(uuid, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_sale_with_stok(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_sale_with_stok(jsonb, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_sale_with_stok(uuid, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_sale_with_stok(uuid) TO authenticated;
