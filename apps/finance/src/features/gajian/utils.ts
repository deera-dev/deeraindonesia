import type { BatchStock } from "@deera/shared/lib/batchStock";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { fmtRp as fmtRpLocal, fmtTanggal } from "../../shared/lib/format";
import type { FinanceConfig } from "../pengaturan/utils";
import type {
  CmtJahitKirim,
  CmtSetoranFull,
  FinishingItem,
  FromBatch,
  GajianMinggu,
  GajianRequestPayload,
  GajianTotals,
  GajiCmt,
  GajiFinishing,
  GajiJahit,
  GajiKreatif,
  GajiPotong,
  GajiQC,
  IntakeCheckResult,
  IntakeStatus,
  JahitCard,
  KartuItem,
  KasbonDeduction,
  KodeReconciliation,
  NumLike,
  PendingCmtGroup,
  PendingUnit,
  PerKaryawanEntry,
  PerKaryawanList,
  ProdukOption,
  ReconciliationRow,
  RincianLine,
  RincianRow,
  SoldRow,
  StokMasukLog,
  StokRow,
  TambahanItem,
} from "./schema";

type KasbonForDeduction = {
  id: string;
  karyawan_id: string | null;
  sisa: number;
  karyawan?: { nama?: string } | null;
};
type KasbonDeds = Record<string, NumLike>;

export type TimKey = "Potong" | "Jahit" | "Finishing" | "QC" | "Kreatif" | "CMT";
export type GajianSection = TimKey | "Cek";

export const TIM_LIST: TimKey[] = ["Potong", "Jahit", "Finishing", "QC", "Kreatif", "CMT"];

export interface TimProgress {
  key: TimKey;
  filled: boolean;
  detail: string;
  total: number;
}

type WithKaryawan = { karyawan_id?: string | null };

function orang(rows: WithKaryawan[]): string {
  const n = new Set(rows.map((r) => r.karyawan_id).filter(Boolean)).size || rows.length;
  return `${n} orang`;
}

export function buildTimProgress(input: {
  potong: WithKaryawan[];
  jahit: WithKaryawan[];
  finishing: GajiFinishing | null;
  qc: WithKaryawan[];
  kreatif: WithKaryawan[];
  cmt: unknown[];
  totals: GajianTotals | null;
}): TimProgress[] {
  const t = input.totals;
  const finishingItems = (input.finishing?.items ?? []).filter((it) => Number(it.jumlah) > 0);
  return [
    {
      key: "Potong",
      filled: input.potong.length > 0,
      detail: orang(input.potong),
      total: t?.potong ?? 0,
    },
    {
      key: "Jahit",
      filled: input.jahit.length > 0,
      detail: orang(input.jahit),
      total: t?.jahit ?? 0,
    },
    {
      key: "Finishing",
      filled: input.finishing !== null,
      detail: `${finishingItems.length} produk`,
      total: t?.finishing ?? 0,
    },
    { key: "QC", filled: input.qc.length > 0, detail: orang(input.qc), total: t?.qa ?? 0 },
    {
      key: "Kreatif",
      filled: input.kreatif.length > 0,
      detail: orang(input.kreatif),
      total: t?.kreatif ?? 0,
    },
    {
      key: "CMT",
      filled: input.cmt.length > 0,
      detail: `${input.cmt.length} vendor`,
      total: t?.cmt ?? 0,
    },
  ];
}

export const JAHIT_MARKS: number[] = [20000, 23000, 25000, 30000, 35000];

export const newKartu = (): KartuItem & { upah: number } => ({
  kode: "",
  warna: "",
  ukuran: "",
  jumlah: "",
  upah: 20000,
});
export const newPermak = () => ({ keterangan: "", jumlah: "", upah: "" });

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export function isBlankKartu(it: KartuItem): boolean {
  return !it.kode && !it._o?.kode && !it.jumlah && !it._o?.jumlah;
}

export function parseJahitQr(text: unknown): string | null {
  const match = String(text ?? "").match(UUID_RE);
  return match ? match[0] : null;
}

export interface KartuDariCard {
  kode: string;
  warna: string;
  ukuran: string;
  jumlah: string;
  upah: number;
  jahitCardId: string;
  cardStatus: string | null;
}

export function kartuDariCard(card: JahitCard): KartuDariCard {
  return {
    kode: card.kode_produk ?? "",
    warna: card.warna && card.warna !== "_" ? card.warna : "",
    ukuran: card.size ?? "",
    jumlah: String(card.qty ?? ""),
    upah: Number(card.produksi_batch?.upah_jahit) || 20000,
    jahitCardId: card.id,
    cardStatus: card.status ?? null,
  };
}

export function tambahKartu<
  T extends KartuItem & {
    jahitCardId?: string;
    _o?: { jahit_card_id?: string | null } | null;
  },
>(prev: T[], added: T[]): T[] {
  const dipakai = new Set(
    prev.map((it) => it.jahitCardId ?? it._o?.jahit_card_id ?? "").filter(Boolean),
  );
  const baru = added.filter((it) => !it.jahitCardId || !dipakai.has(it.jahitCardId));
  if (baru.length === 0) return prev;
  const kosong = prev.length === 1 && isBlankKartu(prev[0]!);
  return kosong ? baru : [...prev, ...baru];
}
export const newProduk = () => ({
  kode_produk: "",
  jumlah: "",
  kancing_per_pcs: "",
  pakai_lubang: false,
  lubang_per_pcs: "",
});

export function calcUpahPotong(
  {
    jumlah_pola = 0,
    jumlah_sampel = 0,
    qty_potongan = 0,
    tarif_potongan = 4000,
  }: {
    jumlah_pola?: number;
    jumlah_sampel?: number;
    qty_potongan?: number;
    tarif_potongan?: number;
  },
  cfg: FinanceConfig,
): number {
  return (
    jumlah_pola * cfg.tarif_pola + jumlah_sampel * cfg.tarif_sampel + qty_potongan * tarif_potongan
  );
}

export function calcFinishingPerPcs(cfg: FinanceConfig): number {
  return (
    (cfg.tarif_gosok || 0) +
    (cfg.tarif_lipat || 0) +
    (cfg.tarif_buang_benang || 0) +
    (cfg.tarif_pasang_pin || 0) +
    (cfg.tarif_hangtag || 0) +
    (cfg.tarif_seri || 0)
  );
}

export function calcUpahFinishing(items: FinishingItem[] = [], cfg: FinanceConfig): number {
  const tarifPcs = calcFinishingPerPcs(cfg);
  return items.reduce(
    (sum, item) =>
      sum +
      (Number(item.jumlah) || 0) * tarifPcs +
      (Number(item.kancing_qty) || 0) * cfg.tarif_kancing +
      (Number(item.lubang_qty) || 0) * (cfg.tarif_lubang || 0),
    0,
  );
}

export function calcKancingQty(jumlah: NumLike, kancingPerPcs: NumLike): number {
  return (Number(jumlah) || 0) * (Number(kancingPerPcs) || 0);
}

export function deriveKancingPerPcs(oldItem: FinishingItem | null | undefined): number {
  if (!oldItem) return 0;
  if (
    oldItem.kancing_per_pcs !== undefined &&
    oldItem.kancing_per_pcs !== null &&
    oldItem.kancing_per_pcs !== ""
  ) {
    return Number(oldItem.kancing_per_pcs) || 0;
  }
  const oldJumlah = Number(oldItem.jumlah) || 0;
  const oldKancing = Number(oldItem.kancing_qty) || 0;
  return oldJumlah > 0 ? oldKancing / oldJumlah : 0;
}

export function calcLubangQty(
  jumlah: NumLike,
  lubangPerPcs: NumLike,
  pakaiLubang: boolean | undefined,
): number {
  if (!pakaiLubang) return 0;
  return (Number(jumlah) || 0) * (Number(lubangPerPcs) || 0);
}

export function summarizeFinishingItems(items: FinishingItem[] = [], cfg: FinanceConfig) {
  const tarifPcs = calcFinishingPerPcs(cfg);
  let totalFinishingBiaya = 0;
  let totalKancingQty = 0;
  let totalLubangQty = 0;
  for (const item of items) {
    totalFinishingBiaya += (Number(item.jumlah) || 0) * tarifPcs;
    totalKancingQty += Number(item.kancing_qty) || 0;
    totalLubangQty += Number(item.lubang_qty) || 0;
  }
  const totalKancingBiaya = totalKancingQty * (cfg.tarif_kancing || 0);
  const totalLubangBiaya = totalLubangQty * (cfg.tarif_lubang || 0);
  return {
    totalFinishingBiaya,
    totalKancingQty,
    totalKancingBiaya,
    totalLubangQty,
    totalLubangBiaya,
    grandTotal: calcUpahFinishing(items, cfg),
  };
}

export function sumCmtJumlahTerima(
  rows: Pick<GajiCmt, "jumlah_terima" | "jumlah_kirim">[] | null | undefined = [],
): number {
  return (rows ?? []).reduce((s, r) => s + (Number(r.jumlah_terima ?? r.jumlah_kirim) || 0), 0);
}

export function sumFinishingItemsJumlah(items: FinishingItem[] = []): number {
  return items.reduce((s, it) => s + (Number(it.jumlah) || 0), 0);
}

export function autoSelectIfSingle<T>(options: (T | null | undefined)[] | null = []): T | "" {
  const valid = (options ?? []).filter((o): o is T => Boolean(o));
  return valid.length === 1 ? (valid[0] as T) : "";
}

/** The team's only member, so the form can start with that name chosen. */
export function onlyMember(list: { id: string; tim?: string | null }[], tim: string): string {
  return autoSelectIfSingle(list.filter((k) => k.tim === tim).map((k) => k.id));
}

/** Wages seen this week and in waiting deposits, the chosen vendor's own when there are any. */
export function cmtRates(
  vendor: string,
  rows: Pick<GajiCmt, "nama_vendor" | "harga_upah">[],
  pending: Pick<PendingCmtGroup, "namaVendor" | "hargaUpah">[],
): number[] {
  const seen = [
    ...pending.map((g) => ({ vendor: g.namaVendor, rate: g.hargaUpah })),
    ...rows.map((r) => ({ vendor: r.nama_vendor, rate: Number(r.harga_upah) || 0 })),
  ].filter((r) => r.rate > 0);
  const own = seen.filter((r) => r.vendor === vendor);
  return [...new Set((own.length > 0 ? own : seen).map((r) => r.rate))].sort((a, b) => a - b);
}

export function calcUpahKreatif(
  {
    jumlah_video = 0,
    jumlah_foto = 0,
    jumlah_logo = 0,
  }: { jumlah_video?: number; jumlah_foto?: number; jumlah_logo?: number },
  cfg: FinanceConfig,
): number {
  return (
    jumlah_video * cfg.tarif_video + jumlah_foto * cfg.tarif_foto + jumlah_logo * cfg.tarif_logo
  );
}

export function calcUpahJahit({
  kartu_items,
  permak_items,
}: Partial<Pick<GajiJahit, "kartu_items" | "permak_items">> = {}): number {
  return [...(kartu_items ?? []), ...(permak_items ?? [])].reduce(
    (sum, it) => sum + (Number(it.jumlah) || 0) * (Number(it.upah) || 0),
    0,
  );
}

// total_upah menyimpan upah sistem + tambahan manual jadi satu (lihat DECISIONS.md §13).
export function calcSavedManual(
  saved: { id?: string; total_upah?: number | null } | null | undefined,
  savedSistem: number,
): number {
  return saved?.id ? (Number(saved.total_upah) || 0) - savedSistem : 0;
}

export function resolveManual(typed: string, savedManual: number): number {
  return typed !== "" ? Number(typed) || 0 : savedManual;
}

export function rincianPotong(
  r: Partial<RincianRow<GajiPotong>>,
  cfg: FinanceConfig,
): RincianLine[] {
  const out: RincianLine[] = [];
  const jp = Number(r.jumlah_pola) || 0;
  const js = Number(r.jumlah_sampel) || 0;
  const qp = Number(r.qty_potongan) || 0;
  const tp = Number(r.tarif_potongan) || 0;
  if (jp > 0)
    out.push({ label: `${jp} pola × ${fmtRpLocal(cfg.tarif_pola)}`, sub: jp * cfg.tarif_pola });
  if (js > 0)
    out.push({
      label: `${js} sampel × ${fmtRpLocal(cfg.tarif_sampel)}`,
      sub: js * cfg.tarif_sampel,
    });
  if (qp > 0) out.push({ label: `${qp} pcs potong × ${fmtRpLocal(tp)}`, sub: qp * tp });
  const manual =
    (Number(r.total_upah) || 0) - (jp * cfg.tarif_pola + js * cfg.tarif_sampel + qp * tp);
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

export function rincianJahit(r: Partial<RincianRow<GajiJahit>>): RincianLine[] {
  const out: RincianLine[] = [];
  for (const it of r.kartu_items ?? []) {
    const jml = Number(it.jumlah) || 0;
    const upah = Number(it.upah) || 0;
    if (jml <= 0) continue;
    const ket = [it.kode, it.ukuran, it.warna].filter(Boolean).join(" · ");
    out.push({
      label: `${jml} pcs${ket ? ` (${ket})` : ""} × ${fmtRpLocal(upah)}`,
      sub: jml * upah,
    });
  }
  for (const it of r.permak_items ?? []) {
    const jml = Number(it.jumlah) || 0;
    const upah = Number(it.upah) || 0;
    if (jml <= 0) continue;
    out.push({
      label: `Permak${it.keterangan ? ` ${it.keterangan}` : ""} ${jml} × ${fmtRpLocal(upah)}`,
      sub: jml * upah,
    });
  }
  return out;
}

export function rincianKreatif(
  r: Partial<RincianRow<GajiKreatif>>,
  cfg: FinanceConfig,
): RincianLine[] {
  const out: RincianLine[] = [];
  const v = Number(r.jumlah_video) || 0;
  const f = Number(r.jumlah_foto) || 0;
  const l = Number(r.jumlah_logo) || 0;
  if (v > 0)
    out.push({ label: `${v} video × ${fmtRpLocal(cfg.tarif_video)}`, sub: v * cfg.tarif_video });
  if (f > 0)
    out.push({ label: `${f} foto seri × ${fmtRpLocal(cfg.tarif_foto)}`, sub: f * cfg.tarif_foto });
  if (l > 0)
    out.push({ label: `${l} logo × ${fmtRpLocal(cfg.tarif_logo)}`, sub: l * cfg.tarif_logo });
  const manual =
    (Number(r.total_upah) || 0) - (v * cfg.tarif_video + f * cfg.tarif_foto + l * cfg.tarif_logo);
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

export function rincianQC(r: Partial<RincianRow<GajiQC>>, cfg: FinanceConfig): RincianLine[] {
  const out: RincianLine[] = [];
  const pcs = Number(r.jumlah_pcs) || 0;
  if (pcs > 0)
    out.push({ label: `${pcs} pcs QC × ${fmtRpLocal(cfg.tarif_qc)}`, sub: pcs * cfg.tarif_qc });
  const manual = (Number(r.total_upah) || 0) - pcs * cfg.tarif_qc;
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

export function rincianFinishing(
  r: Partial<RincianRow<GajiFinishing>>,
  cfg: FinanceConfig,
): RincianLine[] {
  const out: RincianLine[] = [];
  for (const it of r.items ?? []) {
    const jumlah = Number(it.jumlah) || 0;
    if (jumlah <= 0) continue;
    const sub = calcUpahFinishing([it], cfg);
    out.push({
      label: `${jumlah} pcs finishing${it.kode_produk ? ` (${it.kode_produk})` : ""}`,
      sub,
    });
  }
  const manual = (Number(r.total_upah) || 0) - calcUpahFinishing(r.items ?? [], cfg);
  if (manual !== 0) out.push({ label: "Tambahan manual", sub: manual });
  return out;
}

// Urutan grup tim di "Rincian Per Karyawan" (lihat DECISIONS.md §9).
const TIM_URUTAN: (string | null | undefined)[] = ["potong", "jahit", "finishing", "qc"];

export function buildPerKaryawanMap({
  potong = [],
  jahit = [],
  qc = [],
  kreatif = [],
  finishing = [],
  cfg,
}: {
  potong?: Partial<RincianRow<GajiPotong>>[];
  jahit?: Partial<RincianRow<GajiJahit>>[];
  qc?: Partial<RincianRow<GajiQC>>[];
  kreatif?: Partial<RincianRow<GajiKreatif>>[];
  finishing?: Partial<RincianRow<GajiFinishing>>[];
  cfg: FinanceConfig;
}): PerKaryawanList {
  const map: Record<string, PerKaryawanEntry> = {};
  const add = (
    r: { karyawan?: { nama: string } | null; total_upah?: number | null },
    lines: RincianLine[],
  ) => {
    const nama = r.karyawan?.nama ?? "—";
    const entry = map[nama] ?? { ...r.karyawan, total: 0, rincian: [] };
    map[nama] = entry;
    entry.total += r.total_upah || 0;
    entry.rincian.push(...lines);
  };
  for (const r of potong) add(r, rincianPotong(r, cfg));
  for (const r of jahit) add(r, rincianJahit(r));
  for (const r of qc) add(r, rincianQC(r, cfg));
  for (const r of kreatif) add(r, rincianKreatif(r, cfg));
  for (const r of finishing) add(r, rincianFinishing(r, cfg));
  return Object.entries(map).sort((a, b) => {
    const oa = TIM_URUTAN.includes(a[1].tim) ? TIM_URUTAN.indexOf(a[1].tim) : TIM_URUTAN.length;
    const ob = TIM_URUTAN.includes(b[1].tim) ? TIM_URUTAN.indexOf(b[1].tim) : TIM_URUTAN.length;
    if (oa !== ob) return oa - ob;
    return b[1].total - a[1].total;
  });
}

// Beli Gas -> karyawan Finishing periode ini; Persiapan ATK -> karyawan QC dgn total terbesar
// periode ini (lihat DECISIONS.md §9). Tidak mengubah perKaryawan kalau tim-nya tidak ada.
export function attachGasAtkToPerKaryawan(
  perKaryawan: PerKaryawanList,
  { beliGas = 0, atk = 0 }: { beliGas?: number; atk?: number } = {},
): PerKaryawanList {
  if (!beliGas && !atk) return perKaryawan;
  const list: PerKaryawanList = perKaryawan.map(([nama, data]) => [
    nama,
    { ...data, rincian: [...data.rincian] },
  ]);

  if (beliGas > 0) {
    const entry = list.find(([, d]) => d.tim === "finishing");
    if (entry) {
      entry[1].total += beliGas;
      entry[1].rincian.push({ label: BELI_GAS_LABEL, sub: beliGas });
    }
  }
  if (atk > 0) {
    const qcEntries = list.filter(([, d]) => d.tim === "qc");
    if (qcEntries.length > 0) {
      const target = qcEntries.reduce((max, cur) => (cur[1].total > max[1].total ? cur : max));
      target[1].total += atk;
      target[1].rincian.push({ label: PERSIAPAN_ATK_LABEL, sub: atk });
    }
  }
  return list;
}

export function sumTambahan(tambahan: TambahanItem[] = []): number {
  return tambahan.reduce((s, it) => s + (Number(it.jumlah) || 0), 0);
}

export function sumKasbonDeduction(
  kasbon: KasbonForDeduction[] = [],
  kasbonDeds: KasbonDeds = {},
): number {
  return kasbon.reduce((s, kb) => s + Math.min(Number(kasbonDeds[kb.id]) || 0, kb.sisa), 0);
}

export function buildKasbonDeductionsPayload(
  kasbon: KasbonForDeduction[] = [],
  kasbonDeds: KasbonDeds = {},
): KasbonDeduction[] {
  return kasbon
    .filter((kb) => Number(kasbonDeds[kb.id]) > 0)
    .map((kb) => ({
      kasbon_id: kb.id,
      karyawan_id: kb.karyawan_id,
      nama: kb.karyawan?.nama ?? "",
      jumlah: Math.min(Number(kasbonDeds[kb.id]) || 0, kb.sisa),
    }));
}

export function cleanTambahan(tambahan: TambahanItem[] = []): TambahanItem[] {
  return tambahan.filter((it) => it.label || it.jumlah);
}

export const BELI_GAS_LABEL = "Beli Gas";
export const BELI_GAS_AMOUNT = 100000;
export const PERSIAPAN_ATK_LABEL = "Persiapan ATK";

export function findTambahanByLabel(
  tambahan: TambahanItem[] = [],
  label: string,
): TambahanItem | null {
  return tambahan.find((t) => t.label === label) ?? null;
}

export function otherTambahan(tambahan: TambahanItem[] = []): TambahanItem[] {
  return tambahan.filter((t) => t.label !== BELI_GAS_LABEL && t.label !== PERSIAPAN_ATK_LABEL);
}

export function buildTambahanPayload({
  otherItems = [],
  beliGasEnabled = false,
  atkJumlah = 0,
}: {
  otherItems?: TambahanItem[];
  beliGasEnabled?: boolean;
  atkJumlah?: NumLike;
}): TambahanItem[] {
  const out = [...otherItems];
  if (beliGasEnabled) out.push({ label: BELI_GAS_LABEL, jumlah: BELI_GAS_AMOUNT });
  const atk = Number(atkJumlah) || 0;
  if (atk > 0) out.push({ label: PERSIAPAN_ATK_LABEL, jumlah: atk });
  return out;
}

export function pettycashTerpakaiFromSaldo(saldo: NumLike): number {
  const s = Number(saldo) || 0;
  return s < 0 ? -s : 0;
}

export function calcTotalRequest({
  totalGaji = 0,
  pettycash = 0,
  tambahan = [],
  kasbon = [],
  kasbonDeds = {},
}: {
  totalGaji?: number;
  pettycash?: NumLike;
  tambahan?: TambahanItem[];
  kasbon?: KasbonForDeduction[];
  kasbonDeds?: KasbonDeds;
}): number {
  return (
    totalGaji +
    (Number(pettycash) || 0) +
    sumTambahan(tambahan) -
    sumKasbonDeduction(kasbon, kasbonDeds)
  );
}

/** What autosave and locking send for a week. */
export function buildRequestPayload(input: {
  totalGaji: number;
  pettycash: NumLike;
  tambahan: TambahanItem[];
  kasbon: KasbonForDeduction[];
  kasbonDeds: KasbonDeds;
}): GajianRequestPayload {
  return {
    pettycash: Number(input.pettycash) || 0,
    tambahan: cleanTambahan(input.tambahan),
    kasbonDeductions: buildKasbonDeductionsPayload(input.kasbon, input.kasbonDeds),
    totalRequest: calcTotalRequest(input),
  };
}

export function generateWAText({
  gajian,
  totals,
  perKaryawan,
  tambahan,
  pettycash,
  kasbonDeds,
  totalRequest,
}: {
  gajian: GajianMinggu;
  totals: GajianTotals | null | undefined;
  perKaryawan: PerKaryawanList;
  tambahan: TambahanItem[] | null | undefined;
  pettycash: NumLike;
  kasbonDeds: KasbonDeduction[] | null | undefined;
  totalRequest: number;
}): string {
  const fmtRp = fmtRpLocal;
  const isFinal = gajian.status === "final";
  const totalGaji = isFinal ? (gajian.total_gaji ?? 0) : (totals?.gaji ?? 0);
  const pc = isFinal ? (gajian.pettycash ?? 0) : Number(pettycash) || 0;
  const tambs = ((isFinal ? gajian.tambahan : tambahan) ?? []).filter((t) => Number(t.jumlah) > 0);
  const kasbs = ((isFinal ? gajian.kasbon_deductions : kasbonDeds) ?? []).filter(
    (k) => Number(k.jumlah) > 0,
  );
  const treq = isFinal ? (gajian.total_request ?? 0) : totalRequest;
  const dedByNama: Record<string, number> = {};
  for (const k of kasbs) {
    const nama = k.nama || "—";
    dedByNama[nama] = (dedByNama[nama] ?? 0) + (Number(k.jumlah) || 0);
  }

  const sep = "━━━━━━━━━━━━━━━━━━━━━";
  const pad = (s: string, n: number) => s + " ".repeat(Math.max(0, n - s.length));

  const allTimRows: [string, number | null | undefined][] = [
    ["Tim Potong", isFinal ? gajian.total_potong : totals?.potong],
    ["Tim Jahit", isFinal ? gajian.total_jahit : totals?.jahit],
    ["Tim Finishing", isFinal ? gajian.total_finishing : totals?.finishing],
    ["Tim QC", isFinal ? gajian.total_qa : totals?.qa],
    ["Tim Kreatif", isFinal ? gajian.total_kreatif : totals?.kreatif],
    ["CMT Luar", isFinal ? gajian.total_cmt : totals?.cmt],
  ];
  const timRows = allTimRows.filter(([, v]) => (v ?? 0) > 0);

  const lines: string[] = [];
  lines.push(`*🧾 GAJIAN DEERA*`);
  lines.push(`${fmtTanggal(gajian.tanggal_sabtu)}`);
  if (isFinal) lines.push(`✅ _Final_`);
  lines.push("");
  lines.push(sep);
  lines.push(`*RINCIAN PER TIM*`);
  for (const [label, val] of timRows) {
    lines.push(`${pad(label, 13)}: ${fmtRp(val ?? 0)}`);
  }
  lines.push(sep);
  lines.push(`*${pad("Total Gaji", 13)}: ${fmtRp(totalGaji)}*`);
  lines.push("");

  const hasTambahan = pc > 0 || tambs.length > 0 || kasbs.length > 0;
  if (hasTambahan) {
    lines.push(sep);
    lines.push(`*TAMBAHAN & POTONGAN*`);
    if (pc > 0) lines.push(`+ ${pad("Kas", 12)}: ${fmtRp(pc)}`);
    for (const t of tambs) lines.push(`+ ${pad(t.label || "Tambahan", 12)}: ${fmtRp(t.jumlah)}`);
    for (const k of kasbs)
      lines.push(`− ${pad("Kasbon " + (k.nama || ""), 12)}: −${fmtRp(k.jumlah)}`);
    lines.push(sep);
    lines.push(`*${pad("Total Mingguan", 13)}: ${fmtRp(treq)}*`);
    lines.push("");
  }

  if (perKaryawan.length > 0) {
    lines.push(sep);
    lines.push(`*TRANSFER PER KARYAWAN*`);
    for (const [nama, data] of perKaryawan) {
      const potongan = dedByNama[nama] ?? 0;
      const transfer = Math.max(data.total - potongan, 0);
      lines.push(`\n👤 *${nama}*`);
      if (data.nama_bank || data.no_rekening) {
        lines.push(`   ${[data.nama_bank, data.no_rekening].filter(Boolean).join(" · ")}`);
      }
      if (potongan > 0) {
        lines.push(`   ${fmtRp(data.total)} − Kasbon ${fmtRp(potongan)}`);
      }
      lines.push(`   *${fmtRp(transfer)}*`);
    }
    lines.push("");
  }

  lines.push(`_Deera Indonesia_`);
  return lines.join("\n");
}

export function stokTotalFor(
  stokRows: StokRow[] | null | undefined,
  size: string,
  warna: string,
): number {
  const row = (stokRows ?? []).find((r) => r.size === size && r.warna === warna);
  if (!row) return 0;
  return (
    (Number(row.gudang) || 0) +
    (Number(row.cideng) || 0) +
    (Number(row.tegalgubug) || 0) +
    (Number(row.ngorder) || 0)
  );
}

export function soldQtyFor(
  soldRows: SoldRow[] | null | undefined,
  size: string,
  warna: string,
): number {
  return (soldRows ?? []).find((r) => r.size === size && r.warna === warna)?.qty ?? 0;
}

export type SoldSummaryMap = Record<string, Record<string, Record<string, NumLike>>>;

export function soldRowsForKode(
  soldMap: SoldSummaryMap | null | undefined,
  kode: string | null | undefined,
): SoldRow[] {
  const rows: SoldRow[] = [];
  for (const [size, warnas] of Object.entries((kode && soldMap?.[kode]) || {})) {
    for (const [warna, qty] of Object.entries(warnas ?? {})) {
      rows.push({ size, warna, qty: Math.max(0, Number(qty) || 0) });
    }
  }
  return rows;
}

type BatchPieces = Pick<ReconciliationRow, "size" | "warna" | "cardId" | "cmtKirimId" | "batchId">;

function fromBatchFor(
  batchStock: BatchStock[] | null | undefined,
  { size, warna, cardId, cmtKirimId, batchId }: BatchPieces,
): (FromBatch & { cut: number }) | null {
  const links = (batchStock ?? []).filter((b) => {
    if (b.size !== size || b.warna !== warna) return false;
    if (cardId) return b.batch_id === batchId;
    if (cmtKirimId) return (b.kirim_ids ?? []).includes(cmtKirimId);
    return b.unchecked > 0;
  });
  if (links.length === 0) return null;
  return {
    inStock: links.reduce((s, b) => s + b.in_stock, 0),
    unchecked: links.reduce((s, b) => s + b.unchecked, 0),
    counted: links.every((b) => b.counted),
    cut: links.reduce((s, b) => s + b.qty, 0),
  };
}

export function buildReconciliationRow({
  kode,
  size,
  warna,
  qtyKartu,
  cardId = null,
  cmtKirimId = null,
  batchId = null,
  qtyKartuPlaceholder = 0,
  soldRows,
  stokRows,
  batchStock,
}: {
  kode: string | undefined;
  size: string;
  warna: string;
  qtyKartu: NumLike;
  cardId?: string | null;
  cmtKirimId?: string | null;
  batchId?: string | null;
  qtyKartuPlaceholder?: number;
  soldRows: SoldRow[] | null | undefined;
  stokRows: StokRow[] | null | undefined;
  batchStock?: BatchStock[] | null;
}): ReconciliationRow {
  const stokSaatIni = stokTotalFor(stokRows, size, warna);
  const terjualSaatIni = soldQtyFor(soldRows, size, warna);
  const qtyKartuNum = Number(qtyKartu) || 0;
  const batch = fromBatchFor(batchStock, { size, warna, cardId, cmtKirimId, batchId });
  let qtyDitambahkan: number;
  if (batch) {
    const stok = (stokRows ?? []).find((r) => r.size === size && r.warna === warna);
    const gudang = Number(stok?.gudang) || 0;
    if (batch.counted || qtyKartuNum <= 0) qtyDitambahkan = 0;
    else if (qtyKartuNum < batch.inStock) {
      const hilang = Math.min(batch.inStock - qtyKartuNum, batch.unchecked, gudang);
      qtyDitambahkan = hilang > 0 ? -hilang : 0;
    } else qtyDitambahkan = Math.max(0, Math.min(qtyKartuNum, batch.cut) - batch.inStock);
  } else {
    // Pieces a newer batch brought in don't stand for an older card's own pieces.
    const dariBatchBaru =
      cardId || cmtKirimId
        ? (batchStock ?? [])
            .filter((b) => b.size === size && b.warna === warna)
            .reduce((s, b) => s + b.in_stock, 0)
        : 0;
    qtyDitambahkan = Math.max(
      0,
      qtyKartuNum - Math.max(0, stokSaatIni + terjualSaatIni - dariBatchBaru),
    );
  }
  return {
    kode,
    size,
    warna,
    qtyKartu: qtyKartuNum,
    cardId,
    cmtKirimId,
    batchId,
    fromBatch: batch && {
      inStock: batch.inStock,
      unchecked: batch.unchecked,
      counted: batch.counted,
    },
    qtyKartuPlaceholder,
    stokSaatIni,
    terjualSaatIni,
    qtyDitambahkan,
  };
}

export function recalcReconciliationRow(
  row: ReconciliationRow,
  soldRows: SoldRow[] | null | undefined,
  stokRows: StokRow[] | null | undefined,
  batchStock?: BatchStock[] | null,
): ReconciliationRow {
  return buildReconciliationRow({ ...row, soldRows, stokRows, batchStock });
}

export function newManualReconciliationRow(
  kode: string | undefined,
  {
    size = "",
    warna = "",
    placeholder = 0,
  }: { size?: string; warna?: string; placeholder?: number } = {},
): ReconciliationRow {
  return {
    kode,
    size,
    warna,
    qtyKartu: "",
    qtyKartuPlaceholder: placeholder,
    cardId: null,
    stokSaatIni: 0,
    terjualSaatIni: 0,
    qtyDitambahkan: 0,
  };
}

export function buildManualRowsFromLog(
  kode: string | undefined,
  logRows: StokMasukLog[] = [],
): ReconciliationRow[] {
  const seen = new Set<string>();
  const rows: ReconciliationRow[] = [];
  for (const log of logRows) {
    const key = `${log.size}__${log.warna}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(
      newManualReconciliationRow(kode, {
        size: log.size,
        warna: log.warna,
        placeholder: log.qty_kartu ?? 0,
      }),
    );
  }
  return rows;
}

export function pickPendingCards(cards: JahitCard[] = [], jumlah: NumLike = 0): JahitCard[] {
  const pending = cards.filter((c) => !(c.stok_masuk_log ?? []).length);
  const batches: { id: string | null | undefined; latest: string; cards: JahitCard[] }[] = [];
  for (const c of pending) {
    let b = batches.find((x) => x.id === c.batch_id);
    if (!b) {
      b = { id: c.batch_id, latest: c.created_at ?? "", cards: [] };
      batches.push(b);
    }
    b.cards.push(c);
    if ((c.created_at ?? "") > b.latest) b.latest = c.created_at ?? "";
  }
  if (batches.length === 0) return [];
  batches.sort((a, b) => (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0));
  const target = Number(jumlah) || 0;
  let sum = 0;
  const picked: JahitCard[] = [];
  for (const b of batches) {
    picked.push(...b.cards);
    sum += b.cards.reduce((s, c) => s + (Number(c.qty) || 0), 0);
    if (sum === target) return picked;
    if (sum > target) break;
  }
  const newest = batches[0]?.cards ?? [];
  const handedIn = newest.filter((c) => c.status === "ready_finishing" || c.status === "done");
  return handedIn.length > 0 && sumQty(handedIn) === target ? handedIn : newest;
}

function sumQty(list: { qty?: NumLike }[]): number {
  return list.reduce((s, x) => s + (Number(x.qty) || 0), 0);
}

// Setoran CMT Jahit-saja (cmt_jahit_kirim, status='setor') — paralel ke
// pickPendingCards tapi dikelompokkan per kirim_no (bukan batch_id) dan
// qty-nya dari qty_setor (bukan qty kirim). Query pemanggil sudah
// memfilter status='setor' jadi tidak perlu filter stok_masuk_log lagi.
export function pickPendingCmtKirim(
  rows: CmtJahitKirim[] = [],
  jumlah: NumLike = 0,
): CmtJahitKirim[] {
  const batches: { id: string | null | undefined; latest: string; rows: CmtJahitKirim[] }[] = [];
  for (const r of rows) {
    let b = batches.find((x) => x.id === r.kirim_no);
    if (!b) {
      b = { id: r.kirim_no, latest: r.created_at ?? "", rows: [] };
      batches.push(b);
    }
    b.rows.push(r);
    if ((r.created_at ?? "") > b.latest) b.latest = r.created_at ?? "";
  }
  if (batches.length === 0) return [];
  batches.sort((a, b) => (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0));
  const target = Number(jumlah) || 0;
  let sum = 0;
  const picked: CmtJahitKirim[] = [];
  for (const b of batches) {
    picked.push(...b.rows);
    sum += b.rows.reduce((s, r) => s + (Number(r.qty_setor) || 0), 0);
    if (sum === target) return picked;
    if (sum > target) break;
  }
  return batches[0]?.rows ?? [];
}

function normalizeJahitUnit(c: JahitCard): PendingUnit {
  return {
    id: c.id,
    qty: Number(c.qty) || 0,
    size: c.size,
    warna: c.warna,
    cardId: c.id,
    cmtKirimId: null,
    batchId: c.batch_id ?? null,
  };
}

function normalizeCmtUnit(r: CmtJahitKirim): PendingUnit {
  return {
    id: r.id,
    qty: Number(r.qty_setor ?? r.qty) || 0,
    size: r.size,
    warna: r.warna,
    cardId: null,
    cmtKirimId: r.id,
  };
}

// Admin: "dihitungnya dengan cara otomatis ... karena ada otomatisnya" —
// setoran CMT Jahit-saja (cmt_jahit_kirim) dipakai sebagai acuan breakdown
// Finishing SAMA seperti jahit_cards, TANPA numpang ke tabel itu. Prioritas:
// kartu Jahit internal dulu kalau ada yang pending (perilaku lama, utuh);
// CMT dipakai HANYA kalau tidak ada kartu Jahit pending sama sekali utk
// kode ini (kasus campuran kartu+CMT utk kode yang sama tetap jatuh ke
// kartu Jahit — tetap aman, cuma mismatch & perlu koreksi manual seperti
// kasus mismatch lain).
export function buildPendingUnits(
  jahitCardRows: JahitCard[] | null | undefined,
  cmtRows: CmtJahitKirim[] | null | undefined,
  jumlah: NumLike,
): PendingUnit[] {
  const target = Number(jumlah) || 0;
  const jahit = pickPendingCards(jahitCardRows ?? [], target).map(normalizeJahitUnit);
  if (jahit.length === 0) {
    return pickPendingCmtKirim(cmtRows ?? [], target).map(normalizeCmtUnit);
  }
  const rest = target - sumQty(jahit);
  if (rest > 0) {
    const cmt = pickPendingCmtKirim(cmtRows ?? [], rest).map(normalizeCmtUnit);
    if (cmt.length > 0 && sumQty(cmt) === rest) return [...jahit, ...cmt];
  }
  return jahit;
}

// Seksi "Setoran CMT belum tergaji" di TabCmt — group per vendor+harga
// upah supaya satu klik "Tambahkan ke Gajian Minggu Ini" bisa jadi satu
// baris gaji_cmt per kombinasi itu (vendor beda / harga beda = baris
// terpisah, konsisten dgn gaji_cmt yang satu baris = satu kesepakatan).
export function groupPendingCmtByVendor(
  jahitRows: CmtJahitKirim[] = [],
  fullRows: CmtSetoranFull[] = [],
): PendingCmtGroup[] {
  const byKey: Record<string, Omit<PendingCmtGroup, "totalUpah">> = {};
  const keyOf = (namaVendor: string | null | undefined, hargaUpah: NumLike) =>
    `${namaVendor}__${hargaUpah}`;
  const ensure = (namaVendor: string | null | undefined, hargaUpah: NumLike) => {
    const key = keyOf(namaVendor, hargaUpah);
    let group = byKey[key];
    if (!group) {
      group = {
        namaVendor,
        hargaUpah: Number(hargaUpah) || 0,
        jahitIds: [],
        fullIds: [],
        jumlahKirim: 0,
        jumlahTerima: 0,
      };
      byKey[key] = group;
    }
    return group;
  };

  for (const r of jahitRows) {
    const g = ensure(r.nama_vendor, r.harga_upah);
    g.jahitIds.push(r.id);
    g.jumlahKirim += Number(r.qty) || 0;
    g.jumlahTerima += Number(r.qty_setor ?? r.qty) || 0;
  }
  for (const r of fullRows) {
    const g = ensure(r.nama_vendor, r.harga_upah);
    g.fullIds.push(r.id);
    const qty = (r.items ?? []).reduce((s, it) => s + (Number(it.qty) || 0), 0);
    g.jumlahKirim += qty;
    g.jumlahTerima += qty;
  }

  return Object.values(byKey).map((g) => ({ ...g, totalUpah: g.jumlahTerima * g.hargaUpah }));
}

export function resolveSizeOptions(produk: ProdukOption | null | undefined): string[] {
  const own = (produk?.variants ?? []).map((v) => v.size).filter((s): s is string => !!s);
  return own.length ? own : SIZE_PRESETS.map((s) => s.size);
}

export function resolveWarnaOptions(produk: ProdukOption | null | undefined): string[] {
  return produk?.warna?.length ? produk.warna : ["_"];
}

export function isReconciliationRowValid(
  row: Pick<ReconciliationRow, "size" | "warna">,
  produk: ProdukOption | null | undefined,
): boolean {
  if (!row.size || !row.warna) return true;
  return (
    resolveSizeOptions(produk).includes(row.size) && resolveWarnaOptions(produk).includes(row.warna)
  );
}

export function buildKodeReconciliation({
  item,
  cards,
  soldRows,
  stokRows,
  batchStock = [],
  logRows = [],
  loggedHere = 0,
  limit = null,
}: {
  item: FinishingItem;
  cards: (PendingUnit | JahitCard)[] | null | undefined;
  soldRows: SoldRow[] | null | undefined;
  stokRows: StokRow[] | null | undefined;
  batchStock?: BatchStock[];
  logRows?: StokMasukLog[];
  loggedHere?: number;
  limit?: number | null;
}): KodeReconciliation {
  const cardsSum = (cards ?? []).reduce((s, c) => s + (Number(c.qty) || 0), 0);
  const mismatch = (cards ?? []).length === 0 || cardsSum !== Number(item.jumlah) - loggedHere;
  const cardList = cards ?? [];
  const rows =
    cardList.length > 0
      ? cardList.map((c) =>
          buildReconciliationRow({
            kode: item.kode_produk,
            size: c.size as string,
            warna: c.warna as string,
            qtyKartu: c.qty ?? 0,
            cardId: "cardId" in c ? c.cardId : c.id,
            cmtKirimId: ("cmtKirimId" in c ? c.cmtKirimId : null) ?? null,
            batchId: ("batchId" in c ? c.batchId : null) ?? null,
            soldRows,
            stokRows,
            batchStock,
          }),
        )
      : buildManualRowsFromLog(item.kode_produk, logRows);
  return {
    kode: item.kode_produk,
    jumlahFinance: Number(item.jumlah) || 0,
    cardsSum,
    mismatch,
    rows,
    soldRows: soldRows ?? [],
    stokRows: stokRows ?? [],
    batchStock,
    loggedHere,
    limit,
  };
}

/**
 * Whether a code's rows fit its finishing. The server refuses the same things when it saves; it
 * can't know that missing pieces are broken, so only the screen asks about those.
 */
export function checkIntake(
  state: KodeReconciliation,
  produk: ProdukOption | null | undefined,
  produkLoaded = true,
): IntakeCheckResult {
  const rows = state.rows.filter((r) => r.size && r.warna);
  const pcs = rows.reduce((s, r) => s + (Number(r.qtyKartu) || 0), 0);
  const tambah = rows.reduce((s, r) => s + Math.max(0, Number(r.qtyDitambahkan) || 0), 0);
  const keluar = rows.reduce((s, r) => s + Math.max(0, -Number(r.qtyDitambahkan) || 0), 0);
  const dariBatch = rows.some((r) => r.fromBatch);
  const perlu = Math.max(0, state.jumlahFinance - (state.loggedHere ?? 0));
  const result = (status: IntakeStatus, alasan = "", kurang = 0): IntakeCheckResult => ({
    status,
    tambah,
    keluar,
    kurang,
    alasan,
  });

  if (produkLoaded && rows.some((r) => !isReconciliationRowValid(r, produk))) {
    return result(
      "blocked",
      "Ada ukuran/warna yang sudah tidak ada di produk. Perbaiki baris yang ditandai.",
    );
  }
  const kosong = perlu > 0 && !rows.some((r) => r.cardId || r.cmtKirimId || r.fromBatch);
  if (tambah + keluar === 0 && (!dariBatch || pcs <= perlu)) {
    return result(kosong || (pcs === 0 && perlu > 0 && dariBatch) ? "empty" : "none");
  }
  if (pcs > perlu && dariBatch) {
    const lebih = pcs - perlu;
    return result(
      "blocked",
      `Baris di bawah ${pcs} pcs, padahal yang difinishing ${perlu} pcs. Kalau ${lebih} pcs itu rusak atau hilang, kurangi di barisnya, nanti Gudang ikut berkurang. Kalau belum selesai, hapus barisnya dulu.`,
    );
  }
  if (pcs > perlu) {
    return result(
      "blocked",
      `Baris di bawah ${pcs} pcs, padahal yang difinishing ${perlu} pcs. Hapus atau kurangi ${pcs - perlu} pcs yang belum difinishing.`,
    );
  }
  const terjual = state.soldRows.reduce((s, r) => s + Math.max(0, Number(r.qty) || 0), 0);
  const stok = state.stokRows.reduce(
    (s, r) =>
      s +
      (Number(r.gudang) || 0) +
      (Number(r.cideng) || 0) +
      (Number(r.tegalgubug) || 0) +
      (Number(r.ngorder) || 0),
    0,
  );
  const lebih =
    state.limit == null || tambah === 0 ? 0 : stok + terjual + tambah - keluar - state.limit;
  if (lebih > 0) {
    return result(
      "blocked",
      `Kode ini sudah punya ${stok} pcs di stok dan ${terjual} pcs terjual atau dikirim. Kalau ditambah ${tambah} pcs, jadinya lebih ${lebih} pcs dari yang difinishing. Cek stoknya, mungkin ada yang tercatat di ukuran atau warna lain.`,
    );
  }
  return pcs < perlu ? result("short", "", perlu - pcs) : result("ok");
}
