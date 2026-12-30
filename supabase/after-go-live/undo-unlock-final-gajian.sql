-- Undo of supabase/migrations/20261231_unlock_final_gajian.sql.
-- The columns lock_effects and unlock_log stay: they hold who unlocked what.

begin;
set local lock_timeout = '5s';

drop function if exists public.unlock_gajian(uuid, boolean);

create or replace function public.finalize_gajian(
  p_gajian_id uuid,
  p_pettycash integer,
  p_tambahan jsonb,
  p_kasbon_deductions jsonb,
  p_total_request integer,
  p_tanggal date
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_gajian public.gajian_minggu%rowtype;
  v_potong integer;
  v_jahit integer;
  v_finishing integer;
  v_qa integer;
  v_kreatif integer;
  v_cmt integer;
  v_total integer;
  v_ded jsonb;
  v_kasbon public.kasbon%rowtype;
  v_jumlah integer;
  v_sisa integer;
  v_applied integer := 0;
begin
  select * into v_gajian from public.gajian_minggu where id = p_gajian_id for update;
  if not found then
    raise exception 'Periode gajian tidak ditemukan.';
  end if;
  if v_gajian.status = 'final' then
    raise exception 'Gajian periode ini sudah final.';
  end if;

  select coalesce(sum(total_upah), 0) into v_potong from public.gaji_potong where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_jahit from public.gaji_jahit where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_finishing from public.gaji_finishing where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_qa from public.gaji_qc where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_kreatif from public.gaji_kreatif where gajian_id = p_gajian_id;
  select coalesce(sum(total_upah), 0) into v_cmt from public.gaji_cmt where gajian_id = p_gajian_id;
  v_total := v_potong + v_jahit + v_finishing + v_qa + v_kreatif + v_cmt;

  update public.gajian_minggu
  set status = 'final',
      total_potong = v_potong,
      total_jahit = v_jahit,
      total_finishing = v_finishing,
      total_qa = v_qa,
      total_kreatif = v_kreatif,
      total_cmt = v_cmt,
      total_gaji = v_total,
      pettycash = coalesce(p_pettycash, 0),
      tambahan = coalesce(p_tambahan, '[]'::jsonb),
      kasbon_deductions = coalesce(p_kasbon_deductions, '[]'::jsonb),
      total_request = coalesce(p_total_request, 0),
      updated_at = now()
  where id = p_gajian_id;

  for v_ded in select * from jsonb_array_elements(coalesce(p_kasbon_deductions, '[]'::jsonb))
  loop
    v_jumlah := coalesce((v_ded ->> 'jumlah')::integer, 0);
    continue when v_jumlah <= 0;

    select * into v_kasbon from public.kasbon
    where id = (v_ded ->> 'kasbon_id')::uuid and status = 'belum'
    for update;
    continue when not found;

    v_sisa := greatest(0, coalesce(v_kasbon.sisa, v_kasbon.jumlah) - v_jumlah);
    update public.kasbon
    set sisa = v_sisa,
        status = case when v_sisa = 0 then 'lunas' else 'belum' end,
        cicilan = coalesce(v_kasbon.cicilan, '[]'::jsonb)
          || jsonb_build_array(jsonb_build_object(
               'tanggal', coalesce(p_tanggal, current_date),
               'jumlah', v_jumlah,
               'keterangan', 'Potongan gajian ' || v_gajian.tanggal_sabtu::text)),
        updated_at = now()
    where id = v_kasbon.id;
    v_applied := v_applied + 1;
  end loop;

  if coalesce(p_pettycash, 0) > 0 then
    insert into public.pettycash (tanggal, jenis, kategori, keterangan, jumlah)
    values (
      coalesce(p_tanggal, current_date),
      'isi',
      'Lainnya',
      'Reimburse Uang Denny & Wulan - Gajian ' || v_gajian.tanggal_sabtu::text,
      p_pettycash
    );
  end if;

  return jsonb_build_object(
    'total_gaji', v_total,
    'kasbon_dipotong', v_applied,
    'kartu_jahit', public.sync_jahit_cards_from_gajian(p_gajian_id)
  );
end;
$$;

create or replace function public.delete_gajian_periode(p_gajian_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from public.gajian_minggu where id = p_gajian_id;
  if not found then
    raise exception 'Periode gajian tidak ditemukan.';
  end if;
end;
$$;

commit;
