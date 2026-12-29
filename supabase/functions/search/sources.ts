export type Row = Record<string, unknown>;

export interface Found {
  kind: string;
  id: string;
  title: string;
  detail: string | null;
  status: string | null;
  date: string | null;
}

export interface Source {
  kind: string;
  table: string;
  words: string[];
  columns: string;
  texts: string[];
  phone?: string;
  kode?: { column: string; isItems?: boolean };
  order: string;
  only?: (query: Filterable) => Filterable;
  rows?: number;
  toFound: (rows: Row[]) => Found[];
}

export interface Filterable {
  neq: (column: string, value: string) => Filterable;
  is: (column: string, value: null) => Filterable;
}

export const LIMIT = 20;
const GROUPED_ROWS = 300;

const str = (value: unknown) => (value == null || value === "" ? null : String(value));
const join = (...parts: unknown[]) => parts.map(str).filter(Boolean).join(" · ") || null;

const LOCATIONS: Record<string, string> = {
  gudang: "Gudang",
  cideng: "Cideng",
  tegalgubug: "Tegalgubug",
  ngorder: "Ngorder",
};
const place = (value: unknown) => LOCATIONS[String(value)] ?? str(value);

function items(value: unknown) {
  const list = Array.isArray(value) ? (value as Row[]) : [];
  const kodes = [...new Set(list.map((i) => str(i.kode)).filter(Boolean))];
  const pcs = list.reduce((sum, i) => sum + (Number(i.qty) || warnaPcs(i.warna)), 0);
  const more = kodes.length > 2 ? ` +${kodes.length - 2}` : "";
  return { kodes: kodes.slice(0, 2).join(", ") + more, pcs };
}

function warnaPcs(value: unknown) {
  return Array.isArray(value)
    ? (value as Row[]).reduce((sum, w) => sum + (Number(w.qty) || 0), 0)
    : 0;
}

function each(kind: string, describe: (row: Row) => Partial<Found> & { title: unknown }) {
  return (rows: Row[]): Found[] =>
    rows.map((row) => {
      const { title, ...rest } = describe(row);
      return {
        kind,
        id: String(row.id),
        detail: null,
        status: null,
        date: null,
        ...rest,
        title: str(title) ?? "-",
      };
    });
}

function grouped(keyOf: (row: Row) => string, describe: (rows: Row[]) => Found) {
  return (rows: Row[]): Found[] => {
    const groups = new Map<string, Row[]>();
    for (const row of rows) {
      const key = keyOf(row);
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    return [...groups.values()].map(describe);
  };
}

const pcsOf = (rows: Row[]) => rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
const namesOf = (rows: Row[], column: string) =>
  [...new Set(rows.map((r) => str(r[column])).filter(Boolean))].slice(0, 3).join(", ");

function fabric(kind: string, table: string, words: string[], people: string[]): Source {
  return {
    kind,
    table,
    words,
    columns: ["id", "nama_bahan", "kode_bahan", "tanggal", "status_bayar", ...people].join(", "),
    texts: ["nama_bahan", "kode_bahan", ...people],
    order: "tanggal",
    rows: GROUPED_ROWS,
    toFound: grouped(
      (r) => String(r.nama_bahan).trim().toLowerCase(),
      (rows) => {
        const first = rows[0]!;
        const unpaid = rows.filter((r) => r.status_bayar === "belum").length;
        return {
          kind,
          id: String(first.id),
          title: str(first.nama_bahan) ?? "-",
          detail: join(
            first.kode_bahan,
            `${rows.length} catatan`,
            unpaid > 0 ? `${unpaid} belum lunas` : null,
          ),
          status: null,
          date: str(first.tanggal),
        };
      },
    ),
  };
}

function planStage(plan: Row) {
  if (plan.status === "approved") return plan.wo_selesai_at ? "potong" : "siap";
  if (plan.status === "planning") return plan.wo_sampel_at ? "sampel" : "rencana";
  return plan.status === "rejected" ? "rejected" : "sampel";
}

export const ADMIN_SOURCES: Source[] = [
  {
    kind: "customer",
    table: "pelanggan",
    words: ["pelanggan", "pembeli", "customer"],
    columns: "id, nama, no_hp, alamat",
    texts: ["nama", "no_hp", "alamat"],
    phone: "no_hp",
    order: "updated_at",
    toFound: each("customer", (r) => ({ title: r.nama, detail: join(r.no_hp, r.alamat) })),
  },
  {
    kind: "lead",
    table: "calon_customer",
    words: ["calon"],
    columns: "id, nama, no_hp, catatan",
    texts: ["nama", "no_hp", "catatan"],
    phone: "no_hp",
    order: "updated_at",
    toFound: each("lead", (r) => ({ title: r.nama, detail: join(r.no_hp, r.catatan) })),
  },
  {
    kind: "shop",
    table: "toko",
    words: ["toko", "ngorder"],
    columns: "id, nama, daerah, kontak_nama, no_hp, alamat, status_approach",
    texts: ["nama", "daerah", "kontak_nama", "no_hp", "alamat"],
    phone: "no_hp",
    order: "updated_at",
    toFound: each("shop", (r) => ({
      title: r.nama,
      detail: join(r.daerah, r.alamat),
      status: str(r.status_approach),
    })),
  },
  {
    kind: "trip",
    table: "ngorder_trip",
    words: ["jadwal", "trip", "ngorder"],
    columns: "id, nama, tanggal_mulai, daerah, status",
    texts: ["nama", "catatan"],
    order: "tanggal_mulai",
    toFound: each("trip", (r) => ({
      title: r.nama,
      detail: Array.isArray(r.daerah) ? r.daerah.join(", ") : null,
      status: str(r.status),
      date: str(r.tanggal_mulai),
    })),
  },
  {
    kind: "transfer",
    table: "transfers",
    words: ["transfer", "kirim", "suratjalan"],
    columns: "id, transfer_no, from_location, to_location, items, status, created_at",
    texts: ["transfer_no", "from_location", "to_location", "notes", "created_by_name"],
    kode: { column: "items", isItems: true },
    order: "created_at",
    toFound: each("transfer", (r) => {
      const { kodes, pcs } = items(r.items);
      return {
        title: r.transfer_no,
        detail: join(`${place(r.from_location)} ke ${place(r.to_location)}`, `${pcs} pcs`, kodes),
        status: str(r.status),
        date: str(r.created_at),
      };
    }),
  },
  {
    kind: "shipment",
    table: "pengiriman",
    words: ["pengiriman", "ekspedisi", "kirim", "suratjalan"],
    columns: "id, pengiriman_no, nama_penerima, nama_ekspedisi, jumlah_karung, tanggal",
    texts: ["pengiriman_no", "nama_penerima", "no_telp_penerima", "nama_ekspedisi", "alamat"],
    phone: "no_telp_penerima",
    order: "created_at",
    toFound: each("shipment", (r) => ({
      title: r.nama_penerima,
      detail: join(r.pengiriman_no, r.nama_ekspedisi, `${r.jumlah_karung} karung`),
      date: str(r.tanggal),
    })),
  },
  {
    kind: "batch",
    table: "produksi_batch",
    words: ["batch", "produksi", "potong"],
    columns: "id, batch_no, kode_produk, total_kain, tukang_potong_nama, tanggal_produksi",
    texts: ["batch_no", "kode_produk", "tukang_potong_nama", "catatan"],
    kode: { column: "kode_produk" },
    order: "tanggal_produksi",
    toFound: each("batch", (r) => ({
      title: r.kode_produk,
      detail: join(r.batch_no, `${r.total_kain} pcs`, r.tukang_potong_nama),
      date: str(r.tanggal_produksi),
    })),
  },
  {
    kind: "plan",
    table: "sampel",
    words: ["rencana", "sampel", "planning", "wo"],
    columns:
      "id, nomor, nama, kode_produk, repeat_dari_kode, status, tanggal, wo_sampel_at, wo_selesai_at",
    texts: ["nomor", "nama", "kode_produk", "repeat_dari_kode"],
    kode: { column: "kode_produk" },
    order: "created_at",
    toFound: each("plan", (r) => ({
      title: r.kode_produk || r.nama || r.nomor,
      detail: join(r.nomor, r.kode_produk ? r.nama : r.repeat_dari_kode),
      status: planStage(r),
      date: str(r.tanggal),
    })),
  },
  {
    kind: "sewing",
    table: "jahit_cards",
    words: ["jahit", "kartu", "penjahit"],
    columns: "id, kode_produk, qty, status, karyawan_nama",
    texts: ["kode_produk", "warna", "karyawan_nama"],
    kode: { column: "kode_produk" },
    order: "created_at",
    only: (q) => q.neq("status", "done").is("cmt_jahit_kirim_id", null),
    rows: GROUPED_ROWS,
    toFound: grouped(
      (r) => `${r.kode_produk}|${r.status === "ready_finishing" ? "setor" : "penjahit"}`,
      (rows) => ({
        kind: "sewing",
        id: String(rows[0]!.id),
        title: str(rows[0]!.kode_produk) ?? "-",
        detail: join(
          `${rows.length} kartu`,
          `${pcsOf(rows)} pcs`,
          namesOf(rows, "karyawan_nama") || "belum dibagikan",
        ),
        status: rows[0]!.status === "ready_finishing" ? "setor" : "penjahit",
        date: null,
      }),
    ),
  },
  {
    kind: "cmt",
    table: "cmt_jahit_kirim",
    words: ["cmt", "vendor", "kirim", "suratjalan"],
    columns: "id, kirim_no, nama_vendor, kode_produk, qty, status, tanggal_kirim",
    texts: ["kirim_no", "nama_vendor", "kode_produk", "warna", "catatan"],
    kode: { column: "kode_produk" },
    order: "created_at",
    rows: GROUPED_ROWS,
    toFound: grouped(
      (r) => String(r.kirim_no),
      (rows) => ({
        kind: "cmt",
        id: str(rows[0]!.kirim_no) ?? "-",
        title: str(rows[0]!.nama_vendor) ?? "-",
        detail: join(rows[0]!.kirim_no, namesOf(rows, "kode_produk")),
        status: str(rows[0]!.status),
        date: str(rows[0]!.tanggal_kirim),
      }),
    ),
  },
  {
    kind: "cmtFabric",
    table: "cmt_full_kirim",
    words: ["cmt", "vendor", "bahan"],
    columns: "id, nama_vendor, bahan, tanggal_kirim",
    texts: ["nama_vendor", "catatan"],
    order: "created_at",
    toFound: each("cmtFabric", (r) => ({
      title: r.nama_vendor,
      detail: join("Bahan dikirim", namesOf((r.bahan as Row[] | null) ?? [], "nama_bahan")),
      date: str(r.tanggal_kirim),
    })),
  },
  {
    kind: "cmtFinished",
    table: "cmt_setoran_full",
    words: ["cmt", "vendor"],
    columns: "id, nama_vendor, kode_produk, items, tanggal_setor",
    texts: ["nama_vendor", "kode_produk", "catatan"],
    kode: { column: "kode_produk" },
    order: "created_at",
    toFound: each("cmtFinished", (r) => ({
      title: r.nama_vendor,
      detail: join("Barang jadi", r.kode_produk, `${items(r.items).pcs} pcs`),
      date: str(r.tanggal_setor),
    })),
  },
  fabric("fabric", "bahan_pembelian", ["bahan", "kain", "pembelian"], []),
  fabric(
    "borrowedFabric",
    "bahan_pinjam",
    ["bahan", "kain", "pinjam"],
    ["nama_pemberi", "nama_peminjam"],
  ),
  {
    kind: "cost",
    table: "hpp_template",
    words: ["hpp", "modal"],
    columns: "id, kode_produk, updated_at",
    texts: ["kode_produk", "catatan"],
    kode: { column: "kode_produk" },
    order: "updated_at",
    toFound: each("cost", (r) => ({
      title: r.kode_produk,
      detail: "Rincian HPP",
      date: str(r.updated_at),
    })),
  },
  {
    kind: "campaign",
    table: "blast_campaign",
    words: ["wa", "whatsapp", "massal", "blast"],
    columns: "id, nama, status, created_at",
    texts: ["nama", "message"],
    order: "created_at",
    toFound: each("campaign", (r) => ({
      title: r.nama,
      status: str(r.status),
      date: str(r.created_at),
    })),
  },
];

export const POS_SOURCES: Source[] = [
  {
    kind: "sale",
    table: "sales",
    words: ["penjualan", "transaksi", "nota", "struk"],
    columns: "id, date, created_at, location, buyer_name, items, total",
    texts: ["buyer_name", "buyer_hp"],
    phone: "buyer_hp",
    kode: { column: "items", isItems: true },
    order: "created_at",
    only: (q) => q.neq("type", "retur"),
    toFound: each("sale", (r) => {
      const { kodes, pcs } = items(r.items);
      return {
        title: r.buyer_name ?? "Tanpa nama",
        detail: join(place(r.location), `${pcs} pcs`, kodes),
        date: str(r.date),
      };
    }),
  },
];
