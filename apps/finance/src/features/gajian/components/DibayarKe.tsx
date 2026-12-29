import { GroupLabel, PhotoRow, RowList, RowMeta } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Copy } from "lucide-react";
import { useState } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import { timLabel } from "../../karyawan";
import { type RingkasanValues, usePerKaryawanRincian } from "../hooks";
import type { GajianMinggu, PerKaryawanEntry } from "../schema";
import {
  attachGasAtkToPerKaryawan,
  BELI_GAS_LABEL,
  findTambahanByLabel,
  PERSIAPAN_ATK_LABEL,
} from "../utils";
import KasbonChips from "./KasbonChips";

async function copyRekening(nama: string, noRekening: string) {
  try {
    await navigator.clipboard.writeText(noRekening.replace(/[^0-9]/g, "") || noRekening);
    toast.success(`Nomor rekening ${nama} disalin.`);
  } catch {
    toast.error("Nomor rekening belum tersalin. Tekan lama nomornya buat menyalin.");
  }
}

function PersonRow({
  nama,
  data,
  held,
  v,
}: {
  nama: string;
  data: PerKaryawanEntry;
  /** Gas and ATK money this person carries; the WhatsApp text adds it to their amount. */
  held: number;
  v: RingkasanValues;
}) {
  const [open, setOpen] = useState(false);
  const potongan = v.shareKasbonDeds
    .filter((d) => (d.nama || "—") === nama)
    .reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
  const kasbon = v.isFinal ? [] : v.kasbon.filter((kb) => (kb.karyawan?.nama ?? "—") === nama);

  return (
    <PhotoRow
      showPhoto={false}
      className="px-4"
      title={nama}
      aside={fmtRp(Math.max(data.total - potongan, 0))}
      onOpen={() => setOpen((p) => !p)}
      openLabel={`${open ? "Tutup" : "Lihat"} rincian ${nama}`}
      footer={
        <>
          {open && (
            <ul className="mt-2 pt-2 border-t border-aurum-border font-body text-sm font-semibold text-aurum-text-muted">
              {data.rincian.map((r, i) => (
                <li key={i} className="flex justify-between gap-3 py-0.5">
                  <span className="min-w-0">{r.label}</span>
                  <span className="shrink-0 tabular-nums">{fmtRp(r.sub)}</span>
                </li>
              ))}
            </ul>
          )}
          {data.no_rekening ? (
            <button
              type="button"
              aria-label={`Salin nomor rekening ${nama}`}
              onClick={() => copyRekening(nama, data.no_rekening as string)}
              className="mt-2 w-full min-h-11 px-4 rounded-2xl bg-aurum-surface-raised flex items-center justify-between gap-3 font-body text-aurum-text"
            >
              <span className="min-w-0 text-left text-base font-bold tabular-nums break-all select-text">
                {[data.nama_bank, data.no_rekening].filter(Boolean).join(" ")}
              </span>
              <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-bold">
                <Copy size={16} aria-hidden="true" />
                Salin
              </span>
            </button>
          ) : (
            <p className="mt-1 font-body text-sm font-semibold text-aurum-text-muted">
              {data.nama_bank || "Belum ada nomor rekening"}
            </p>
          )}
          {kasbon.map((kb) => (
            <KasbonChips
              key={kb.id}
              kb={kb}
              value={v.kasbonDeds[kb.id]}
              onChange={(val) => v.setKasbonDeds((p) => ({ ...p, [kb.id]: val }))}
            />
          ))}
        </>
      }
    >
      {potongan > 0 && (
        <RowMeta tone="danger">
          {fmtRp(data.total)} dipotong kasbon {fmtRp(potongan)}
        </RowMeta>
      )}
      {held > 0 && (
        <RowMeta>Belum termasuk {fmtRp(held)} buat gas atau ATK yang dia pegang</RowMeta>
      )}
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
  if (loading) {
    return <p className="py-8 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }

  const tambahan = v.isFinal ? (gajian.tambahan ?? []) : v.fullTambahan;
  const amountOf = (label: string) => Number(findTambahanByLabel(tambahan, label)?.jumlah) || 0;
  const shared = attachGasAtkToPerKaryawan(perKaryawan, {
    beliGas: amountOf(BELI_GAS_LABEL),
    atk: amountOf(PERSIAPAN_ATK_LABEL),
  });
  const names = new Set(perKaryawan.map(([nama]) => nama));
  const others = v.isFinal ? [] : v.kasbon.filter((kb) => !names.has(kb.karyawan?.nama ?? "—"));
  const teams = [...new Set(perKaryawan.map(([, d]) => d.tim ?? "lainnya"))];

  return (
    <div>
      {teams.map((tim) => (
        <section key={tim}>
          <GroupLabel>Dibayar ke {timLabel(tim)}</GroupLabel>
          <RowList className="lg:!grid-cols-1 2xl:!grid-cols-2">
            {perKaryawan.map(([nama, data], i) =>
              (data.tim ?? "lainnya") === tim ? (
                <PersonRow
                  key={nama}
                  nama={nama}
                  data={data}
                  held={(shared[i]?.[1].total ?? data.total) - data.total}
                  v={v}
                />
              ) : null,
            )}
          </RowList>
        </section>
      ))}
      {others.map((kb) => (
        <div key={kb.id} className="mt-2 rounded-[22px] bg-aurum-surface px-4 pb-3 pt-2.5">
          <p className="font-body text-base font-extrabold text-aurum-text">
            {kb.karyawan?.nama ?? "—"}
          </p>
          <KasbonChips
            kb={kb}
            value={v.kasbonDeds[kb.id]}
            onChange={(val) => v.setKasbonDeds((p) => ({ ...p, [kb.id]: val }))}
          />
        </div>
      ))}
    </div>
  );
}
