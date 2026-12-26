# Dokumentasi — Deera Indonesia

Index seluruh dokumentasi proyek, dikelompokkan per kategori. Untuk panduan kodebase (konvensi, struktur, aturan kerja) lihat [`../CLAUDE.md`](../CLAUDE.md) di root repo. Dokumen umum lain yang tetap berada di root: [`../README.md`](../README.md), [`../DATABASE.md`](../DATABASE.md), [`../DEPLOYMENT.md`](../DEPLOYMENT.md).

---

## architecture/

Desain arsitektur teknis — sumber kebenaran untuk *mengapa* struktur kodebase dan sistem Analytics dipilih seperti sekarang.

| Dokumen | Ringkasan |
|---|---|
| [architecture.md](architecture/architecture.md) | Arsitektur teknis keseluruhan monorepo (Zustand + TanStack Query + Vertical Slice Architecture). |
| [analytics-architecture-plan.md](architecture/analytics-architecture-plan.md) | Desain arsitektur modul Analytics (BI) `apps/admin` — audit skema, RPC, roadmap bertahap. |
| [rencana-scale-up-2026.md](architecture/rencana-scale-up-2026.md) | Rencana scale up: batas 1000 baris, query berat, ukuran unduhan tiap app, keandalan, struktur kode (diukur 26 Des 2026). |

## implementation/analytics/

Log implementasi modul Analytics (BI), berurutan per fase.

| Dokumen | Ringkasan |
|---|---|
| [analytics-phase-01.md](implementation/analytics/analytics-phase-01.md) | Phase 1. |
| [analytics-phase-02.md](implementation/analytics/analytics-phase-02.md) | Phase 2: Products. |
| [analytics-phase-03.md](implementation/analytics/analytics-phase-03.md) | Phase 3: Markets. |
| [analytics-phase-04.md](implementation/analytics/analytics-phase-04.md) | Requirement Change (R1–R6) + Phase 4: Customers. |
| [analytics-phase-05.md](implementation/analytics/analytics-phase-05.md) | Phase 5 (Dashboard Polish). |
| [analytics-phase-06.md](implementation/analytics/analytics-phase-06.md) | Phase 6 (Advanced Analytics). |
| [analytics-phase-06-extension-phase-09.md](implementation/analytics/analytics-phase-06-extension-phase-09.md) | Phase 6 Extension (Advanced Analytics lanjutan) + Phase 9 (Executive Dashboard). |
| [analytics-phase-07.md](implementation/analytics/analytics-phase-07.md) | Phase 7 (Inventory Intelligence). |
| [analytics-phase-08.md](implementation/analytics/analytics-phase-08.md) | Phase 8 (Forecast). |
| [analytics-redesign-2026-07.md](implementation/analytics/analytics-redesign-2026-07.md) | Perbaikan SQL Forecast & Redesign UI/UX Analytics total (9 halaman). |

## implementation/migration/

Log migrasi business logic dari frontend ke Supabase (RPC), per RPC/fase.

| Dokumen | Ringkasan |
|---|---|
| [migration-roadmap.md](implementation/migration/migration-roadmap.md) | Roadmap analisis migrasi business logic Frontend → Supabase. |
| [migration-phase-00.md](implementation/migration/migration-phase-00.md) | Phase 0: Database Constraints & Indexes. |
| [migration-phase-01-read-layer-audit.md](implementation/migration/migration-phase-01-read-layer-audit.md) | Phase 1: audit read layer (`api.js` seluruh fitur). |
| [migration-phase-01-approve-transfer.md](implementation/migration/migration-phase-01-approve-transfer.md) | Phase 1: RPC `approve_transfer`. |
| [migration-phase-01-fetch-produksi-batches-total.md](implementation/migration/migration-phase-01-fetch-produksi-batches-total.md) | Phase 1: RPC `get_produksi_batches_total`. |
| [migration-phase-01-fetch-sales-by-kode.md](implementation/migration/migration-phase-01-fetch-sales-by-kode.md) | Phase 1: RPC `get_sales_summary_by_product`. |
| [migration-phase-01-fetch-stok-map.md](implementation/migration/migration-phase-01-fetch-stok-map.md) | Phase 1: RPC `get_stock_summary`. |
| [migration-phase-01-laporan-produksi.md](implementation/migration/migration-phase-01-laporan-produksi.md) | Phase 1: RPC `get_laporan_produksi` (fetchProduksiBatches). |
| [migration-phase-01-revisi-produksi-batches-total.md](implementation/migration/migration-phase-01-revisi-produksi-batches-total.md) | Revisi arsitektur RPC `get_produksi_batches_total` (Full Aggregate). |

## implementation/ux/

Log implementasi & audit UX/UI di luar log fase Analytics murni.

| Dokumen | Ringkasan |
|---|---|
| [analytics-ux-audit-2026-07.md](implementation/ux/analytics-ux-audit-2026-07.md) | Audit UX lanjutan Analytics (hilangkan duplikasi) + redesign Back to Top app-wide + audit konsistensi UX lintas aplikasi. |
| [ux-redesign-template-hpp-harga-dasar.md](implementation/ux/ux-redesign-template-hpp-harga-dasar.md) | Redesign UX Template HPP & Harga Dasar. |

## product/

Dokumen level produk — requirement, roadmap, dan rencana eksekusi PR.

| Dokumen | Ringkasan |
|---|---|
| [prd.md](product/prd.md) | Product Requirements Document — Sistem Manajemen Bisnis Fashion. |
| [roadmap.md](product/roadmap.md) | Implementation Roadmap — hasil sequencing temuan `audit-report.md` jadi PR. |
| [pr-plan.md](product/pr-plan.md) | Production-Ready Pull Request Plan — 82 PR terurut dari Phase 0–4. |
| [ux-admin-plan.md](product/ux-admin-plan.md) | Rencana UX Admin — peta halaman sekarang, susunan menu 5 kelompok, pola komponen Aurum, urutan pengerjaan, keputusan Denny (disetujui 24 Des). |
| [ux-pedoman-bersama.md](product/ux-pedoman-bersama.md) | Pedoman UX bersama semua app — kerangka layar, tata letak, komponen Aurum, format angka/tanggal/lokasi, istilah lintas app, keterhubungan data antar app. |
| [ux-pos-plan.md](product/ux-pos-plan.md) | Rencana UX POS — peta, masalah, menu baru, halaman Penjualan, urutan kerja, keputusan Denny (disetujui 25 Des). |
| [ux-finance-plan.md](product/ux-finance-plan.md) | Rencana UX Finance — gajian sebagai daftar langkah, menu 5, keterhubungan CMT dan stok, keputusan Denny (disetujui 25 Des). |
| [ux-studio-plan.md](product/ux-studio-plan.md) | Rencana UX Studio — menu 5, alur buat foto bertahap, detail hasil bertab, keputusan Denny (disetujui 25 Des). |
| [ux-catalog-plan.md](product/ux-catalog-plan.md) | Rencana UX Catalog — tombol tanya per produk, istilah Indonesia, modal Aurum, keputusan Denny (disetujui 25 Des). |

## reports/

Laporan audit, investigasi, dan verifikasi coverage — sifatnya retrospektif/temuan.

| Dokumen | Ringkasan |
|---|---|
| [audit-report.md](reports/audit-report.md) | Full Codebase Audit Report. |
| [test-coverage-report.md](reports/test-coverage-report.md) | Verifikasi coverage test seluruh workspace. |
| [investigasi-hpp-poin.md](reports/investigasi-hpp-poin.md) | Investigasi komponen Poin yang hilang dari Total HPP. |
| [sinkronisasi-stok-bahan.md](reports/sinkronisasi-stok-bahan.md) | Investigasi sinkronisasi pemakaian bahan dengan produksi batch. |
| [audit-report-m4-admin.md](reports/audit-report-m4-admin.md) | Audit M4 Admin sebelum porting (19 Nov 2026): 24 fitur + cek RLS di database. |
| [ux-audit-m4-admin.md](reports/ux-audit-m4-admin.md) | Audit 7 Prinsip UX Admin (M4): tombol ikon, elemen yang bisa diklik, pesan error. |
| [audit-report-m5-finance.md](reports/audit-report-m5-finance.md) | Audit M5 Finance sebelum porting (12 Des 2026). |
| [audit-report-m6-pos.md](reports/audit-report-m6-pos.md) | Audit M6 POS sebelum porting (24 Des 2026), termasuk temuan stok yang tidak berkurang. |
| [audit-report-m7-studio.md](reports/audit-report-m7-studio.md) | Audit M7 Studio bagian AI (12 Des 2026). |

## decisions/

Dokumen keputusan final yang menggantikan/menuntaskan draft rencana sebelumnya.

| Dokumen | Ringkasan |
|---|---|
| [migration-plan.md](decisions/migration-plan.md) | Migration Plan FINAL — hasil review adversarial atas `migration-roadmap.md`, menggantikan prioritas & desain di dalamnya. |
| [stack-rewrite-2026.md](decisions/stack-rewrite-2026.md) | **Baca ini dulu kalau melanjutkan rewrite stack (TS/TanStack/Zod/Edge Functions/Aurum/+app Studio)** — status tiap milestone, aturan kerja tetap, keputusan final yang jangan dibahas ulang, dan daftar risiko yang belum beres. |

## reference/

Teks sumber asli yang dijadikan acuan, disimpan apa adanya (bukan ringkasan).

| Dokumen | Ringkasan |
|---|---|
| [coding-principles.md](reference/coding-principles.md) | Prinsip kerja umum (think before coding, simplicity first, surgical changes, goal-driven). |
| [coding-principles-examples.md](reference/coding-principles-examples.md) | Contoh kode untuk prinsip kerja umum. |
| [target-stack-readme.md](reference/target-stack-readme.md) | Arsitektur target ("doubleco") yang jadi acuan rewrite stack. |

## operations/

Panduan operasional — hal yang dijalankan rutin untuk menjaga sistem production.

| Dokumen | Ringkasan |
|---|---|
| [backup-database.md](operations/backup-database.md) | Backup database harian lewat GitHub Actions (terenkripsi), setup secret, dan cara restore. |
| [versi-app.md](operations/versi-app.md) | Versi tiap app, versi production di database, dan ajakan muat ulang. |
| [tes-lokal.md](operations/tes-lokal.md) | Menjalankan app dengan Supabase lokal berisi data contoh, plus tes browser alur Transfer. |
