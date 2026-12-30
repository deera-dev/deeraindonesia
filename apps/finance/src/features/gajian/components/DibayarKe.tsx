import { GroupLabel, PhotoRow, RowList } from "@deera/shared/components/aurum";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import { timLabel } from "../../karyawan";
import { type RingkasanValues, usePerKaryawanRincian } from "../hooks";
import type { GajianMinggu } from "../schema";
import {
  attachGasAtkToPerKaryawan,
  BELI_GAS_LABEL,
  findTambahanByLabel,
  PERSIAPAN_ATK_LABEL,
} from "../utils";
import DibayarTable from "./DibayarTable";
import {
  type Person,
  PersonKasbon,
  PersonNotes,
  PersonRekening,
  PersonRincian,
  toPerson,
} from "./PersonParts";

function PersonRow({ p, v }: { p: Person; v: RingkasanValues }) {
  const [open, setOpen] = useState(false);
  return (
    <PhotoRow
      showPhoto={false}
      className="px-4"
      title={p.nama}
      aside={fmtRp(p.diterima)}
      onOpen={() => setOpen((o) => !o)}
      openLabel={`${open ? "Tutup" : "Lihat"} rincian ${p.nama}`}
      footer={
        <>
          {open && <PersonRincian p={p} />}
          <PersonRekening p={p} className="mt-2 px-4 rounded-2xl" />
          <PersonKasbon p={p} v={v} />
        </>
      }
    >
      <PersonNotes p={p} />
      <span className={linkCls}>{open ? "Tutup" : "Lihat rincian"}</span>
    </PhotoRow>
  );
}

/** Everyone who gets money this week, with the bank number to copy and the kasbon to cut. */
export default function DibayarKe({
  gajianId,
  gajian,
  v,
}: {
  gajianId: string;
  gajian: GajianMinggu;
  v: RingkasanValues;
}) {
  const { perKaryawan, loading } = usePerKaryawanRincian(gajianId);
  const wide = useWideScreen();
  if (loading) {
    return <p className="py-8 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }

  const tambahan = v.isFinal ? (gajian.tambahan ?? []) : v.fullTambahan;
  const amountOf = (label: string) => Number(findTambahanByLabel(tambahan, label)?.jumlah) || 0;
  const shared = attachGasAtkToPerKaryawan(perKaryawan, {
    beliGas: amountOf(BELI_GAS_LABEL),
    atk: amountOf(PERSIAPAN_ATK_LABEL),
  });
  const people = perKaryawan.map(([nama, data], i) =>
    toPerson(nama, data, (shared[i]?.[1].total ?? data.total) - data.total, v),
  );
  const names = new Set(people.map((p) => p.nama));
  const others = v.isFinal ? [] : v.kasbon.filter((kb) => !names.has(kb.karyawan?.nama ?? "—"));
  const teams = [...new Set(people.map((p) => p.tim))];

  return (
    <div>
      {wide && people.length > 0 ? (
        <DibayarTable teams={teams} people={people} v={v} />
      ) : (
        teams.map((tim) => (
          <section key={tim}>
            <GroupLabel>Dibayar ke {timLabel(tim)}</GroupLabel>
            <RowList className="lg:!grid-cols-1 2xl:!grid-cols-2">
              {people
                .filter((p) => p.tim === tim)
                .map((p) => (
                  <PersonRow key={p.nama} p={p} v={v} />
                ))}
            </RowList>
          </section>
        ))
      )}
      {others.map((kb) => (
        <div key={kb.id} className="mt-2 rounded-[22px] bg-aurum-surface px-4 pb-3 pt-2.5">
          <p className="font-body text-base font-extrabold text-aurum-text">
            {kb.karyawan?.nama ?? "—"}
          </p>
          <PersonKasbon p={{ kasbon: [kb] }} v={v} />
        </div>
      ))}
    </div>
  );
}
