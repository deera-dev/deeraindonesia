-- Undo of supabase/migrations/20261231_lock_final_gajian.sql. No data changes.

begin;
set local lock_timeout = '5s';

drop trigger if exists lock_final_gajian on public.gaji_potong;
drop trigger if exists lock_final_gajian on public.gaji_jahit;
drop trigger if exists lock_final_gajian on public.gaji_finishing;
drop trigger if exists lock_final_gajian on public.gaji_qc;
drop trigger if exists lock_final_gajian on public.gaji_kreatif;
drop trigger if exists lock_final_gajian on public.gaji_cmt;
drop trigger if exists lock_final_gajian on public.gajian_minggu;
drop function if exists public.reject_change_in_final_gajian();
drop function if exists public.reject_change_of_final_gajian();

commit;
