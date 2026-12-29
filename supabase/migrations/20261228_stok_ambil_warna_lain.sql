-- D-03: kalau stok warna yang dijual kurang di lokasi itu (baris belum ada,
-- habis, atau kurang dari jumlah jual), kekurangannya diambil dari warna lain dengan kode dan
-- ukuran yang sama di lokasi yang sama, mulai dari warna yang stoknya paling
-- banyak. Transaksi mencatat warna yang benar-benar dipotong (warna_diminta =
-- warna di nota), jadi hapus/edit mengembalikan ke warna itu.
-- Retur untuk warna yang belum punya baris stok membuat baris baru.
-- Rollback: jalankan ulang fungsi apply_stok_adjustments_tercatat dari
-- 20261227_stok_potong_tercatat.sql.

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
  v_take     integer;
  v_need     integer;
  v_lain     record;
  v_out      jsonb := '[]'::jsonb;
  v_found    boolean;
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
    v_found := v_now IS NOT NULL;

    IF v_delta > 0 THEN
      IF v_found THEN
        EXECUTE format(
          'UPDATE stok_warna SET %I = COALESCE(%I, 0) + $1, updated_at = now() WHERE kode = $2 AND size = $3 AND warna = $4',
          v_location, v_location
        ) USING v_delta, v_item ->> 'kode', v_item ->> 'size', v_item ->> 'warna';
      ELSE
        EXECUTE format(
          'INSERT INTO stok_warna (kode, size, warna, %I) VALUES ($1, $2, $3, $4)',
          v_location
        ) USING v_item ->> 'kode', v_item ->> 'size', v_item ->> 'warna', v_delta;
      END IF;
      v_out := v_out || jsonb_build_array(v_item - 'delta_diminta' - 'warna_diminta');
      CONTINUE;
    END IF;

    v_need := -v_delta;
    v_take := LEAST(COALESCE(v_now, 0), v_need);
    IF v_take > 0 THEN
      EXECUTE format(
        'UPDATE stok_warna SET %I = %I - $1, updated_at = now() WHERE kode = $2 AND size = $3 AND warna = $4',
        v_location, v_location
      ) USING v_take, v_item ->> 'kode', v_item ->> 'size', v_item ->> 'warna';
    END IF;
    v_need := v_need - v_take;

    IF v_need = 0 THEN
      v_out := v_out || jsonb_build_array(v_item - 'delta_diminta' - 'warna_diminta');
      CONTINUE;
    END IF;

    IF v_take > 0 THEN
      v_out := v_out || jsonb_build_array(
        (v_item - 'warna_diminta') || jsonb_build_object('delta', -v_take, 'delta_diminta', v_delta)
      );
    END IF;

    FOR v_lain IN EXECUTE format(
        'SELECT warna, %I AS qty FROM stok_warna WHERE kode = $1 AND size = $2 AND warna <> $3 AND %I > 0 ORDER BY %I DESC, warna FOR UPDATE',
        v_location, v_location, v_location
      ) USING v_item ->> 'kode', v_item ->> 'size', v_item ->> 'warna'
      LOOP
        EXIT WHEN v_need = 0;
        v_take := LEAST(v_lain.qty, v_need);
        EXECUTE format(
          'UPDATE stok_warna SET %I = %I - $1, updated_at = now() WHERE kode = $2 AND size = $3 AND warna = $4',
          v_location, v_location
        ) USING v_take, v_item ->> 'kode', v_item ->> 'size', v_lain.warna;
        v_out := v_out || jsonb_build_array(
          v_item || jsonb_build_object(
            'warna', v_lain.warna, 'delta', -v_take,
            'warna_diminta', v_item ->> 'warna', 'delta_diminta', v_delta
          )
        );
        v_need := v_need - v_take;
      END LOOP;

    IF v_need > 0 AND v_need = -v_delta THEN
      v_out := v_out || jsonb_build_array(
        jsonb_set(v_item - 'warna_diminta', '{delta}', '0'::jsonb) || jsonb_build_object('delta_diminta', v_delta)
      );
    END IF;
  END LOOP;

  RETURN v_out;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_stok_adjustments_tercatat(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_stok_adjustments_tercatat(jsonb) TO authenticated, service_role;
