-- ── CMT: Kasbon vendor & Tandai Dibayar langsung ──────────────────────────
-- Admin: status Selesai/Dibatalkan di tab CMT (Vendor Luar) campur sama
-- yang masih aktif, bikin bingung -- dipisah di UI (lihat utils.js),
-- "selesai" juga JANGAN disembunyikan lagi dari fetchCmtJahitKirim (lihat
-- api.js). Dua hal baru di migrasi ini:
--
-- 1. cmt_kasbon -- kasbon (uang muka) ke vendor CMT, TERPISAH dari tabel
--    kasbon (karyawan Finance) karena vendor luar tidak punya karyawan_id.
--    Dikurangkan dari "Perkiraan Total Modal" tiap kirim CMT Jahit vendor
--    yang sama, dipotong otomatis (FIFO, paling lama dulu) begitu admin
--    menekan "Tandai Dibayar" pada satu kirim_no (lihat
--    tandaiCmtJahitDibayarLangsung di api.js).
--
-- 2. "Tandai Dibayar" langsung dari Admin, TANPA lewat gaji_cmt/Finance --
--    utk kasus dibayar cash di tempat, di luar siklus gajian mingguan.
--    Begitu ditandai, baris2 kirim_no itu dikecualikan dari "Setoran CMT
--    Belum Tergaji" di Finance (lihat fetchPendingCmtSetoran), SAMA seperti
--    kalau gaji_cmt_id terisi -- tapi TIDAK PERNAH masuk total_cmt gajian
--    mingguan (beda jalur, disengaja -- lihat diskusi fitur).

CREATE TABLE cmt_kasbon (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama_vendor text NOT NULL,
  tanggal date NOT NULL DEFAULT CURRENT_DATE,
  jumlah integer NOT NULL,
  keterangan text,
  sisa integer NOT NULL,
  status text NOT NULL DEFAULT 'belum' CHECK (status IN ('belum', 'lunas')),
  riwayat_potongan jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by text,
  created_by_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_cmt_kasbon_vendor ON cmt_kasbon(nama_vendor);
CREATE INDEX idx_cmt_kasbon_status ON cmt_kasbon(status);

ALTER TABLE cmt_kasbon ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cmt_kasbon_select" ON cmt_kasbon FOR SELECT TO authenticated USING (true);
CREATE POLICY "cmt_kasbon_insert" ON cmt_kasbon FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "cmt_kasbon_update" ON cmt_kasbon FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "cmt_kasbon_delete" ON cmt_kasbon FOR DELETE TO authenticated USING (true);

ALTER TABLE cmt_jahit_kirim
  ADD COLUMN dibayar_langsung boolean NOT NULL DEFAULT false,
  ADD COLUMN dibayar_langsung_at timestamptz,
  ADD COLUMN dibayar_langsung_jumlah integer,
  ADD COLUMN dibayar_langsung_by text,
  ADD COLUMN dibayar_langsung_by_name text;

CREATE INDEX idx_cmt_jahit_kirim_dibayar_langsung ON cmt_jahit_kirim(dibayar_langsung);
