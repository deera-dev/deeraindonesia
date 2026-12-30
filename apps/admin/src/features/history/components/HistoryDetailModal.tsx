import { Button, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { historyName } from "@deera/shared/lib/productHistory";
import type { ReactNode } from "react";
import type { HistoryEntry, HistorySnapshot } from "../schema";
import { getMeta } from "../utils";
import { ProdukDiff, StokDiff, TransferDiff } from "./HistoryDiffs";

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex gap-2 text-sm">
      <span className="text-aurum-text-muted shrink-0 w-32">{label}</span>
      <span className="text-aurum-text">{value ?? "—"}</span>
    </div>
  );
}

function DiffRow({ label, before, after }: { label: string; before: ReactNode; after: ReactNode }) {
  const changed = before !== after;
  if (!changed && !before && !after) return null;
  return (
    <div className="text-sm space-y-0.5">
      <p className="text-xs text-aurum-text-muted font-editorial">{label}</p>
      {changed && before != null && (
        <p className="text-red-400 line-through pl-2">{before || "—"}</p>
      )}
      <p className={changed ? "text-emerald-500 pl-2" : "text-aurum-text pl-2"}>{after || "—"}</p>
    </div>
  );
}

function PelangganDetail({
  action,
  data,
  before,
}: {
  action: string | null | undefined;
  data: HistorySnapshot | null | undefined;
  before: HistorySnapshot | null | undefined;
}) {
  if (!data) return <p className="text-sm text-aurum-text-muted">Tidak ada data.</p>;

  if (action === "pelanggan-edit" && before) {
    const fields: Array<{ label: string; k: "nama" | "no_hp" | "alamat" }> = [
      { label: "Nama", k: "nama" },
      { label: "No HP", k: "no_hp" },
      { label: "Alamat", k: "alamat" },
    ];
    const hasChanges = fields.some((f) => before[f.k] !== data[f.k]);
    return (
      <div className="space-y-3">
        {hasChanges
          ? fields.map((f) => (
              <DiffRow
                key={f.k}
                label={f.label}
                before={before[f.k] as ReactNode}
                after={data[f.k] as ReactNode}
              />
            ))
          : fields.map((f) => <Row key={f.k} label={f.label} value={data[f.k] as ReactNode} />)}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Row label="Nama" value={data.nama} />
      <Row label="No HP" value={data.no_hp} />
      <Row label="Alamat" value={data.alamat} />
    </div>
  );
}

function SampelDetail({
  action,
  data,
  before,
}: {
  action: string | null | undefined;
  data: HistorySnapshot | null | undefined;
  before: HistorySnapshot | null | undefined;
}) {
  if (!data) return <p className="text-sm text-aurum-text-muted">Tidak ada data.</p>;

  if (action === "sampel-approve") {
    return (
      <div className="space-y-3">
        <Row label="Status" value="Disetujui" />
        {data.perubahan ? (
          <div>
            <p className="text-xs text-aurum-text-muted mb-1 font-editorial">Catatan Perubahan</p>
            <p className="text-sm text-amber-500 bg-amber-500/5 border border-amber-500/20 px-3 py-2 whitespace-pre-wrap">
              {data.perubahan}
            </p>
          </div>
        ) : (
          <Row label="Hasil" value="Sesuai referensi sampel" />
        )}
      </div>
    );
  }

  if (action === "sampel-reject") {
    return (
      <div className="space-y-3">
        <Row label="Status" value="Ditolak" />
        {data.rejection_note && (
          <div>
            <p className="text-xs text-aurum-text-muted mb-1 font-editorial">Alasan Penolakan</p>
            <p className="text-sm text-red-400 bg-red-500/5 border border-red-500/20 px-3 py-2 whitespace-pre-wrap">
              {data.rejection_note}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (action === "sampel-edit" && before) {
    return (
      <div className="space-y-3">
        <DiffRow label="Nama" before={before.nama} after={data.nama} />
        <DiffRow label="Tanggal" before={before.tanggal} after={data.tanggal} />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.nomor && <Row label="Nomor" value={data.nomor} />}
      {data.tanggal && <Row label="Tanggal" value={data.tanggal} />}
      {data.status && <Row label="Status" value={data.status} />}
    </div>
  );
}

function ProduksiDetail({
  action,
  data,
  before,
}: {
  action: string | null | undefined;
  data: HistorySnapshot | null | undefined;
  before: HistorySnapshot | null | undefined;
}) {
  if (action?.startsWith("sampel-")) {
    return <SampelDetail action={action} data={data} before={before} />;
  }

  if (!data) return <p className="text-sm text-aurum-text-muted">Tidak ada data.</p>;

  if (action === "batch-produksi") {
    return (
      <div className="space-y-3">
        <Row label="Batch No" value={data.batch_no} />
        <Row label="Tanggal" value={data.tanggal} />
        <Row label="Total Kain" value={data.total_kain ? `${data.total_kain} pcs` : "—"} />
        {data.catatan && <Row label="Catatan" value={data.catatan} />}
        {Array.isArray(data.sizes) && data.sizes.length > 0 && (
          <div>
            <p className="text-xs text-aurum-text-muted mb-1">Ukuran & Warna</p>
            {data.sizes.map((sz, i) => (
              <div key={i} className="text-sm text-aurum-text mb-0.5">
                <span className="font-semibold">{sz.size}</span>
                {Array.isArray(sz.warna) && sz.warna.length > 0 && (
                  <span className="text-aurum-text">
                    {" · "}
                    {sz.warna.map((w) => `${w.warna} (${w.qty})`).join(", ")}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (action === "hpp-simpan") {
    return (
      <div className="space-y-3">
        <Row
          label="Total HPP"
          value={
            data.total_hpp != null ? `Rp ${Number(data.total_hpp).toLocaleString("id-ID")}` : "—"
          }
        />
        {before?.total_hpp != null && (
          <Row
            label="HPP Sebelumnya"
            value={`Rp ${Number(before.total_hpp).toLocaleString("id-ID")}`}
          />
        )}
        {Array.isArray(data.bahan_items) && data.bahan_items.length > 0 && (
          <div>
            <p className="text-xs text-aurum-text-muted mb-1">Item Bahan</p>
            {data.bahan_items.map((b, i) => (
              <div key={i} className="text-sm text-aurum-text mb-0.5">
                {b.nama_bahan} — {b.qty_per_baju} {b.satuan}/baju
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (action === "hpp-hapus") {
    return (
      <div className="space-y-3">
        <Row
          label="HPP Dihapus"
          value={
            data.total_hpp != null ? `Rp ${Number(data.total_hpp).toLocaleString("id-ID")}` : "—"
          }
        />
      </div>
    );
  }

  if (action === "bahan-beli" || action === "bahan-pinjam") {
    if (data.bulk != null) return <Row label="Jumlah Item" value={`${data.bulk} baris (bulk)`} />;
    return (
      <div className="space-y-3">
        {data.nama_bahan && <Row label="Nama Bahan" value={data.nama_bahan} />}
        {data.kode_bahan && <Row label="Kode Bahan" value={data.kode_bahan} />}
        {data.qty != null && <Row label="Qty" value={`${data.qty} ${data.satuan ?? ""}`} />}
        {data.total_harga != null && (
          <Row label="Total" value={`Rp ${Number(data.total_harga).toLocaleString("id-ID")}`} />
        )}
        {data.nama_supplier && <Row label="Supplier" value={data.nama_supplier} />}
        {data.nama_pemberi && <Row label="Pemberi" value={data.nama_pemberi} />}
        {data.tanggal && <Row label="Tanggal" value={data.tanggal} />}
      </div>
    );
  }

  if (action === "bahan-hapus") {
    return (
      <div className="space-y-3">
        {data.nama_bahan && <Row label="Nama Bahan" value={data.nama_bahan} />}
        {data.kode_bahan && <Row label="Kode Bahan" value={data.kode_bahan} />}
        {data.qty != null && <Row label="Qty" value={`${data.qty} ${data.satuan ?? ""}`} />}
        {data.total_harga != null && (
          <Row label="Total" value={`Rp ${Number(data.total_harga).toLocaleString("id-ID")}`} />
        )}
        {data.sumber && <Row label="Dari" value={data.sumber} />}
      </div>
    );
  }

  return (
    <pre className="text-xs text-aurum-text whitespace-pre-wrap break-all">
      {JSON.stringify(data, (key, value) => (key === "nama_produk" ? undefined : value), 2)}
    </pre>
  );
}

export default function HistoryDetailModal({
  item,
  onClose,
}: {
  item: HistoryEntry | null;
  onClose: () => void;
}) {
  useBackButtonClose(!!item, onClose);
  const docked = useWideScreen();
  if (!item) return null;
  const meta = getMeta(item.action);
  const isPelanggan = item.action?.startsWith("pelanggan-");
  const snapshot = item.snapshot as HistorySnapshot | null;
  const beforeSnapshot = item.before_snapshot as HistorySnapshot | null;

  const subtitle = isPelanggan
    ? [snapshot?.no_hp, snapshot?.alamat].filter(Boolean).join(" · ") || "—"
    : historyName(item);

  return (
    <Modal
      open
      dock
      size={docked ? "default" : "wide"}
      title={isPelanggan ? item.nama || snapshot?.nama || "—" : item.kode || "—"}
      onClose={onClose}
      footer={
        <Button variant="outline" onClick={onClose} className="w-full">
          Tutup
        </Button>
      }
    >
      <div className="mb-5 pb-4 border-b border-aurum-border">
        <span
          className={`inline-block px-2 rounded-full border font-body text-sm font-bold ${meta.badgeCls}`}
        >
          {meta.label}
        </span>
        {subtitle && <p className="mt-2 font-body text-sm text-aurum-text">{subtitle}</p>}
        <p className="mt-1 font-body text-sm text-aurum-text-muted">
          {new Date(item.changed_at).toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
          {item.user_name && <span className="ml-2 text-aurum-text">· {item.user_name}</span>}
        </p>
      </div>
      {isPelanggan && (
        <PelangganDetail action={item.action} data={snapshot} before={beforeSnapshot} />
      )}
      {!isPelanggan && (item.category === "produk" || !item.category) && (
        <ProdukDiff before={beforeSnapshot} after={snapshot} />
      )}
      {!isPelanggan && item.category === "transfer" && (
        <TransferDiff before={beforeSnapshot} after={snapshot} action={item.action} />
      )}
      {!isPelanggan && item.category === "stok" && (
        <StokDiff before={beforeSnapshot} after={snapshot} />
      )}
      {!isPelanggan && item.category === "produksi" && (
        <ProduksiDetail action={item.action} data={snapshot} before={beforeSnapshot} />
      )}
    </Modal>
  );
}
