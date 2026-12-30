import { RowMeta } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { Copy } from "lucide-react";
import { fmtRp } from "../../../shared/lib/format";
import type { KasbonBelumLunas } from "../../kasbon/schema";
import type { RingkasanValues } from "../hooks";
import type { PerKaryawanEntry } from "../schema";
import KasbonChips from "./KasbonChips";

export interface Person {
  nama: string;
  tim: string;
  data: PerKaryawanEntry;
  /** Gas and ATK money this person carries; the WhatsApp text adds it to their amount. */
  held: number;
  potongan: number;
  diterima: number;
  kasbon: KasbonBelumLunas[];
}

export function toPerson(
  nama: string,
  data: PerKaryawanEntry,
  held: number,
  v: RingkasanValues,
): Person {
  const potongan = v.shareKasbonDeds
    .filter((d) => (d.nama || "—") === nama)
    .reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
  return {
    nama,
    tim: data.tim ?? "lainnya",
    data,
    held,
    potongan,
    diterima: Math.max(data.total - potongan, 0),
    kasbon: v.isFinal ? [] : v.kasbon.filter((kb) => (kb.karyawan?.nama ?? "—") === nama),
  };
}

async function copyRekening(nama: string, noRekening: string) {
  try {
    await navigator.clipboard.writeText(noRekening.replace(/[^0-9]/g, "") || noRekening);
    toast.success(`Nomor rekening ${nama} disalin.`);
  } catch {
    toast.error("Nomor rekening belum tersalin. Tekan lama nomornya buat menyalin.");
  }
}

export function PersonNotes({ p }: { p: Person }) {
  return (
    <>
      {p.potongan > 0 && (
        <RowMeta tone="danger">
          {fmtRp(p.data.total)} dipotong kasbon {fmtRp(p.potongan)}
        </RowMeta>
      )}
      {p.held > 0 && (
        <RowMeta>Belum termasuk {fmtRp(p.held)} buat gas atau ATK yang dia pegang</RowMeta>
      )}
    </>
  );
}

export function PersonRincian({ p }: { p: Person }) {
  return (
    <ul className="mt-2 pt-2 border-t border-aurum-border font-body text-sm font-semibold text-aurum-text-muted">
      {p.data.rincian.map((r, i) => (
        <li key={i} className="flex justify-between gap-3 py-0.5">
          <span className="min-w-0">{r.label}</span>
          <span className="shrink-0 tabular-nums">{fmtRp(r.sub)}</span>
        </li>
      ))}
    </ul>
  );
}

export function PersonRekening({ p, className }: { p: Person; className: string }) {
  const { nama_bank, no_rekening } = p.data;
  if (!no_rekening) {
    return (
      <p className="mt-1 font-body text-sm font-semibold text-aurum-text-muted">
        {nama_bank || "Belum ada nomor rekening"}
      </p>
    );
  }
  return (
    <button
      type="button"
      aria-label={`Salin nomor rekening ${p.nama}`}
      onClick={() => copyRekening(p.nama, no_rekening)}
      className={`${className} w-full min-h-11 bg-aurum-surface-raised flex items-center justify-between gap-3 font-body text-aurum-text`}
    >
      <span className="min-w-0 text-left text-base font-bold tabular-nums break-all select-text">
        {[nama_bank, no_rekening].filter(Boolean).join(" ")}
      </span>
      <span className="shrink-0 inline-flex items-center gap-1.5 text-sm font-bold">
        <Copy size={16} aria-hidden="true" />
        Salin
      </span>
    </button>
  );
}

export function PersonKasbon({
  p,
  v,
  plain,
}: {
  p: Pick<Person, "kasbon">;
  v: RingkasanValues;
  plain?: boolean;
}) {
  return (
    <>
      {p.kasbon.map((kb) => (
        <KasbonChips
          key={kb.id}
          kb={kb}
          plain={plain}
          value={v.kasbonDeds[kb.id]}
          onChange={(val) => v.setKasbonDeds((prev) => ({ ...prev, [kb.id]: val }))}
        />
      ))}
    </>
  );
}
