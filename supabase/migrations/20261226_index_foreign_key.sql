-- Index for foreign keys that had none (Supabase advisor unindexed_foreign_keys).
CREATE INDEX IF NOT EXISTS sales_pelanggan_id_idx ON public.sales (pelanggan_id);
CREATE INDEX IF NOT EXISTS produksi_batch_tukang_potong_id_idx ON public.produksi_batch (tukang_potong_id);
CREATE INDEX IF NOT EXISTS gaji_potong_karyawan_id_idx ON public.gaji_potong (karyawan_id);
CREATE INDEX IF NOT EXISTS gaji_jahit_karyawan_id_idx ON public.gaji_jahit (karyawan_id);
CREATE INDEX IF NOT EXISTS gaji_kreatif_karyawan_id_idx ON public.gaji_kreatif (karyawan_id);
CREATE INDEX IF NOT EXISTS jahit_cards_karyawan_id_idx ON public.jahit_cards (karyawan_id);
CREATE INDEX IF NOT EXISTS stok_masuk_log_cmt_jahit_kirim_id_idx ON public.stok_masuk_log (cmt_jahit_kirim_id);
CREATE INDEX IF NOT EXISTS stok_masuk_log_cmt_setoran_full_id_idx ON public.stok_masuk_log (cmt_setoran_full_id);
CREATE INDEX IF NOT EXISTS stok_masuk_log_jahit_card_id_idx ON public.stok_masuk_log (jahit_card_id);
CREATE INDEX IF NOT EXISTS stok_masuk_log_gajian_finishing_id_idx ON public.stok_masuk_log (gajian_finishing_id);
CREATE INDEX IF NOT EXISTS ai_generation_sets_model_id_idx ON public.ai_generation_sets (model_id);
CREATE INDEX IF NOT EXISTS ai_generation_sets_pose_id_idx ON public.ai_generation_sets (pose_id);
CREATE INDEX IF NOT EXISTS ai_generation_sets_background_preset_id_idx ON public.ai_generation_sets (background_preset_id);
CREATE INDEX IF NOT EXISTS ai_generations_pose_id_idx ON public.ai_generations (pose_id);
