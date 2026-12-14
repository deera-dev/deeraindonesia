-- Daftar vendor CMT tersimpan + lokasi (info internal, tidak dicetak di surat jalan/invoice).
-- Admin tetap jalan tanpa tabel ini (daftar vendor diambil dari data kiriman lama),
-- tapi lokasi baru bisa disimpan setelah migrasi ini dijalankan.

CREATE TABLE IF NOT EXISTS cmt_vendor (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL UNIQUE,
  lokasi text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE cmt_vendor ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cmt_vendor_select" ON cmt_vendor FOR SELECT TO authenticated USING (true);
CREATE POLICY "cmt_vendor_insert" ON cmt_vendor FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "cmt_vendor_update" ON cmt_vendor FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "cmt_vendor_delete" ON cmt_vendor FOR DELETE TO authenticated USING (true);

INSERT INTO cmt_vendor (nama)
SELECT DISTINCT trim(nama_vendor)
FROM (
  SELECT nama_vendor FROM cmt_jahit_kirim
  UNION SELECT nama_vendor FROM cmt_setoran_full
  UNION SELECT nama_vendor FROM cmt_full_kirim
  UNION SELECT nama_vendor FROM cmt_kasbon
) v
WHERE nama_vendor IS NOT NULL AND trim(nama_vendor) <> ''
ON CONFLICT (nama) DO NOTHING;
