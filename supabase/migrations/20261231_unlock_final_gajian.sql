-- Unlocking a locked payroll week, so a mistake can be corrected.
-- Unlocking takes back what locking did: the kasbon cuts and the Kas entry, in one transaction.
-- Works with or without 20261231_lock_final_gajian.sql, in either order.
-- Undo: supabase/after-go-live/undo-unlock-final-gajian.sql

begin;
set local lock_timeout = '5s';

-- Stops when the functions replaced below are not the ones this file was written for.
do $$
declare
  v_name text;
  v_known jsonb := '{"finalize_gajian": ["3e50d446ab7dfce10decf459948d7071", "fd52d102cbb4b884dc37627b010e91a8"], "delete_gajian_periode": ["23ff5766beef4c9be4a6ac6bc17884d8", "fb6cc78f631f40010c0256466aecb59e"]}';
  v_hash text;
begin
  for v_name in select jsonb_object_keys(v_known)
  loop
    select md5(btrim(regexp_replace(p.prosrc, '\s+', ' ', 'g'))) into v_hash
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = v_name;
    if v_hash is null or not (v_known -> v_name) ? v_hash then
      raise exception 'BERHENTI, belum ada yang diubah: fungsi % di server beda dari yang aku kenal.', v_name;
    end if;
  end loop;
end $$;

alter table public.gajian_minggu add column if not exists lock_effects jsonb;
alter table public.gajian_minggu add column if not exists unlock_log jsonb not null default '[]'::jsonb;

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
  v_cuts jsonb := '[]'::jsonb;
  v_kas_id uuid;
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
    v_cuts := v_cuts || jsonb_build_array(jsonb_build_object('kasbon_id', v_kasbon.id, 'jumlah', v_jumlah));
  end loop;

  if coalesce(p_pettycash, 0) > 0 then
    insert into public.pettycash (tanggal, jenis, kategori, keterangan, jumlah)
    values (
      coalesce(p_tanggal, current_date),
      'isi',
      'Lainnya',
      'Reimburse Uang Denny & Wulan - Gajian ' || v_gajian.tanggal_sabtu::text,
      p_pettycash
    )
    returning id into v_kas_id;
  end if;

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
      lock_effects = jsonb_build_object('kasbon', v_cuts, 'pettycash_id', v_kas_id),
      updated_at = now()
  where id = p_gajian_id;

  return jsonb_build_object(
    'total_gaji', v_total,
    'kasbon_dipotong', v_applied,
    -- An unlock leaves the sewing cards done, so a second lock must not take more of them.
    'kartu_jahit', case
      when v_gajian.unlock_log = '[]'::jsonb then public.sync_jahit_cards_from_gajian(p_gajian_id)
      else jsonb_build_object('updated_cards', 0, 'kode_synced', '[]'::jsonb)
    end
  );
end;
$$;

create or replace function public.delete_gajian_periode(p_gajian_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_status text;
  v_jahit_id uuid;
begin
  select status into v_status from public.gajian_minggu where id = p_gajian_id for update;
  if not found then
    raise exception 'Periode gajian tidak ditemukan.';
  end if;
  if v_status = 'final' then
    raise exception 'Gajian ini masih dikunci. Buka kuncinya dulu, baru hapus periodenya.';
  end if;

  -- Gives the sewing cards back, so they can be paid in another week.
  for v_jahit_id in select id from public.gaji_jahit where gajian_id = p_gajian_id
  loop
    perform public.delete_gaji_jahit(v_jahit_id);
  end loop;

  delete from public.gajian_minggu where id = p_gajian_id;
end;
$$;

-- Shows what unlocking gives back; with p_apply it also does it.
create or replace function public.unlock_gajian(p_gajian_id uuid, p_apply boolean default false)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_gajian public.gajian_minggu%rowtype;
  v_tag text;
  v_cut record;
  v_kasbon public.kasbon%rowtype;
  v_index integer;
  v_found integer;
  v_paid integer;
  v_sisa integer;
  v_sisa_baru integer;
  v_kas public.pettycash%rowtype;
  v_kas_text text;
  v_kas_out jsonb;
  v_kasbon_out jsonb := '[]'::jsonb;
  v_problems text[] := '{}';
  v_actor text;
  v_claims text;
  v_claim_role text;
begin
  select * into v_gajian from public.gajian_minggu where id = p_gajian_id for update;
  if not found then
    raise exception 'Periode gajian tidak ditemukan.';
  end if;
  if v_gajian.status <> 'final' then
    raise exception 'Gajian ini sudah tidak dikunci.';
  end if;
  v_tag := 'Potongan gajian ' || v_gajian.tanggal_sabtu::text;

  -- Weeks locked before lock_effects existed: the cuts chosen in the week, found by their text.
  for v_cut in
    select (c ->> 'kasbon_id')::uuid as kasbon_id,
           coalesce((c ->> 'jumlah')::integer, 0) as jumlah,
           coalesce(
             (select d ->> 'nama' from jsonb_array_elements(coalesce(v_gajian.kasbon_deductions, '[]'::jsonb)) d
              where d ->> 'kasbon_id' = c ->> 'kasbon_id' limit 1),
             'karyawan') as nama
    from jsonb_array_elements(
      coalesce(v_gajian.lock_effects -> 'kasbon', v_gajian.kasbon_deductions, '[]'::jsonb)) c
  loop
    continue when v_cut.jumlah <= 0;

    select * into v_kasbon from public.kasbon where id = v_cut.kasbon_id for update;
    if not found then
      v_kasbon_out := v_kasbon_out || jsonb_build_array(jsonb_build_object(
        'nama', v_cut.nama, 'jumlah', v_cut.jumlah, 'dihapus', true));
      continue;
    end if;

    select count(*), min(i)::integer - 1,
           coalesce((select sum((x ->> 'jumlah')::integer)
                     from jsonb_array_elements(coalesce(v_kasbon.cicilan, '[]'::jsonb)) x), 0)
      into v_found, v_index, v_paid
    from jsonb_array_elements(coalesce(v_kasbon.cicilan, '[]'::jsonb)) with ordinality e(item, i)
    where item ->> 'keterangan' = v_tag and (item ->> 'jumlah')::integer = v_cut.jumlah;

    v_sisa := coalesce(v_kasbon.sisa, v_kasbon.jumlah);
    v_sisa_baru := v_kasbon.jumlah - (v_paid - v_cut.jumlah);
    if v_found <> 1
       or v_sisa <> greatest(0, v_kasbon.jumlah - v_paid)
       or v_sisa_baru < v_sisa then
      v_problems := v_problems || format(
        'Potongan kasbon %s sebesar Rp %s dari gajian ini tidak cocok lagi dengan riwayat kasbonnya. Samakan lagi di halaman Kasbon, keterangannya "%s".',
        v_cut.nama, replace(to_char(v_cut.jumlah, 'FM999,999,999,999'), ',', '.'), v_tag);
      continue;
    end if;

    v_kasbon_out := v_kasbon_out || jsonb_build_array(jsonb_build_object(
      'nama', v_cut.nama, 'jumlah', v_cut.jumlah, 'sisa', v_sisa, 'sisa_baru', v_sisa_baru));

    if p_apply then
      update public.kasbon
      set sisa = v_sisa_baru,
          status = case when v_sisa_baru = 0 then 'lunas' else 'belum' end,
          cicilan = v_kasbon.cicilan - v_index,
          updated_at = now()
      where id = v_kasbon.id;
    end if;
  end loop;

  if coalesce(v_gajian.pettycash, 0) > 0 then
    v_kas_text := 'Reimburse Uang Denny & Wulan - Gajian ' || v_gajian.tanggal_sabtu::text;
    select count(*) into v_found from public.pettycash
    where case when v_gajian.lock_effects is null
               then jenis = 'isi' and keterangan = v_kas_text
               else id = (v_gajian.lock_effects ->> 'pettycash_id')::uuid end;
    if v_found = 0 then
      v_kas_out := jsonb_build_object('jumlah', v_gajian.pettycash, 'dihapus', true);
    else
      select * into v_kas from public.pettycash
      where case when v_gajian.lock_effects is null
                 then jenis = 'isi' and keterangan = v_kas_text
                 else id = (v_gajian.lock_effects ->> 'pettycash_id')::uuid end
      limit 1
      for update;
      if v_found > 1 or v_kas.jenis <> 'isi' or v_kas.jumlah <> v_gajian.pettycash then
        v_problems := v_problems || format(
          'Isi kas dari gajian ini sudah diubah. Harusnya satu catatan isi sebesar Rp %s, keterangannya "%s". Samakan lagi di halaman Kas.',
          replace(to_char(v_gajian.pettycash, 'FM999,999,999,999'), ',', '.'), v_kas_text);
      else
        v_kas_out := jsonb_build_object('jumlah', v_kas.jumlah);
        if p_apply then
          delete from public.pettycash where id = v_kas.id;
        end if;
      end if;
    end if;
  end if;

  if p_apply then
    if cardinality(v_problems) > 0 then
      raise exception '%', v_problems[1];
    end if;

    select coalesce(full_name, split_part(email, '@', 1)) into v_actor
    from public.profiles where id = auth.uid();

    -- The lock refuses app users, so this one update runs without the app's role claim.
    v_claims := current_setting('request.jwt.claims', true);
    v_claim_role := current_setting('request.jwt.claim.role', true);
    perform set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.role', '', true);
    update public.gajian_minggu
    set status = 'draft',
        lock_effects = null,
        unlock_log = unlock_log || jsonb_build_array(jsonb_build_object(
          'at', now(),
          'by', v_actor,
          'kasbon', v_kasbon_out,
          'kas', v_kas_out)),
        updated_at = now()
    where id = p_gajian_id;
    if not found then
      raise exception 'Gajian belum bisa dibuka kuncinya.';
    end if;
    perform set_config('request.jwt.claims', coalesce(v_claims, ''), true),
            set_config('request.jwt.claim.role', coalesce(v_claim_role, ''), true);
  end if;

  return jsonb_build_object('kasbon', v_kasbon_out, 'kas', v_kas_out, 'problems', to_jsonb(v_problems));
end;
$$;

revoke execute on function public.unlock_gajian(uuid, boolean) from public, anon;
grant execute on function public.unlock_gajian(uuid, boolean) to authenticated;

commit;
