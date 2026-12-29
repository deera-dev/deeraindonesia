import { NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useState } from "react";
import { useUpdateHargaUpahKirim, useUpdateQtyKirimCmtJahit } from "../hooks";
import type { KirimGroup, TandaiDibayarTarget } from "../schema";
import { calcTotalBersihKirim, statusLabel } from "../utils";
import KasbonVendorForm from "./KasbonVendorForm";

export default function CmtJahitCard({
  group,
  onSetor,
  onBatal,
  onSuratJalan,
  onInvoice,
  onEdit,
  onTandaiDibayar,
  kasbonOutstanding = 0,
  lokasiVendor = null,
  dibayar = false,
}: {
  group: KirimGroup;
  onSetor: (group: KirimGroup) => void;
  onBatal: (group: KirimGroup) => void;
  onSuratJalan: (group: KirimGroup) => void;
  onInvoice?: (group: KirimGroup) => void;
  onEdit?: (group: KirimGroup) => void;
  onTandaiDibayar?: (target: TandaiDibayarTarget) => void;
  kasbonOutstanding?: number;
  lokasiVendor?: string | null;
  dibayar?: boolean;
}) {
  const { updateHargaUpah, saving } = useUpdateHargaUpahKirim();
  const { updateQtyKirim, saving: savingQty } = useUpdateQtyKirimCmtJahit();
  const [hargaDraft, setHargaDraft] = useState(String(group.hargaUpah ?? ""));
  const [editingQty, setEditingQty] = useState(false);
  const [showKasbonForm, setShowKasbonForm] = useState(false);
  const editableRows = group.rows.filter((r) => r.status === "dikirim");
  const [qtyDraft, setQtyDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(editableRows.map((r) => [r.id, String(r.qty)])),
  );

  // Resync draft kalau harga berubah dari luar (refetch setelah simpan,
  // atau diedit dari tab/sesi lain) -- tidak mengganggu ketikan admin yg
  // sedang berjalan karena effect ini cuma fire saat group.hargaUpah
  // benar-benar berubah, bukan tiap render.
  useEffect(() => {
    setHargaDraft(String(group.hargaUpah ?? ""));
  }, [group.hargaUpah]);

  const editableRowsKey = editableRows.map((r) => `${r.id}:${r.qty}`).join(",");
  useEffect(() => {
    setQtyDraft(Object.fromEntries(editableRows.map((r) => [r.id, String(r.qty)])));
  }, [editableRowsKey]);

  const dirty = hargaDraft !== String(group.hargaUpah ?? "");
  const { totalModal, kasbonDipakai, totalBersih } = calcTotalBersihKirim(
    { ...group, hargaUpah: Number(hargaDraft) || 0 },
    kasbonOutstanding,
  );

  async function handleSaveHarga() {
    try {
      await updateHargaUpah({ kirimNo: group.kirimNo, hargaUpah: hargaDraft });
      toast.success("Upah/pcs disimpan.");
    } catch (err) {
      toast.error(friendlyError("menyimpan harga upah", err));
    }
  }

  async function handleSaveQty() {
    try {
      await updateQtyKirim({
        kirimNo: group.kirimNo,
        items: editableRows.map((r) => ({ id: r.id, qty: Number(qtyDraft[r.id]) || 0 })),
      });
      toast.success("Qty kirim diperbarui.");
      setEditingQty(false);
    } catch (err) {
      toast.error(friendlyError("menyimpan jumlah kirim", err));
    }
  }

  return (
    <div
      data-record={group.kirimNo}
      className="bg-aurum-surface border border-transparent p-3 space-y-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-aurum-text truncate">{group.namaVendor}</p>
          <p className="text-[11px] text-aurum-text-muted/70">
            {group.kirimNo} · kirim {group.tanggalKirim}
            {group.estimasiSelesai ? ` · estimasi ${group.estimasiSelesai}` : ""}
          </p>
          {lokasiVendor && (
            <p className="text-[11px] text-aurum-text-muted truncate">Lokasi: {lokasiVendor}</p>
          )}
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <span className="text-[9px] font-body px-1.5 py-0.5 border bg-aurum-surface-raised text-aurum-text-muted border-aurum-border">
            {statusLabel(group.status)}
          </span>
          {dibayar && (
            <span className="text-[9px] font-body px-1.5 py-0.5 border border-aurum-success bg-aurum-success-soft text-aurum-success">
              Sudah Dibayar
            </span>
          )}
          {group.status !== "batal" && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(group)}
              className="text-[10px] font-body text-aurum-accent"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-aurum-text-muted/70">Rincian</p>
          {editableRows.length > 0 && (
            <button
              type="button"
              onClick={() => setEditingQty((v) => !v)}
              className="text-[10px] font-body text-aurum-accent"
            >
              {editingQty ? "Batal Edit" : "Edit Qty"}
            </button>
          )}
        </div>
        {group.rows.map((r) => (
          <div key={r.id} className="flex items-center gap-2 text-[11px] text-aurum-text-muted">
            <span className="flex-1">
              {r.kode_produk} · {r.size} · {r.warna === "_" ? "(tanpa warna)" : r.warna}
              {r.qty_setor != null && ` (setor ${r.qty_setor})`}
            </span>
            {editingQty && r.status === "dikirim" ? (
              <NumberField
                kind="integer"
                min={0}
                aria-label={`qty-${r.id}`}
                data-testid={`qty-edit-${r.id}`}
                value={qtyDraft[r.id] ?? ""}
                onChange={(v) => setQtyDraft((p) => ({ ...p, [r.id]: v }))}
                className="w-16 shrink-0 border border-transparent bg-aurum-surface px-1.5 py-0.5 text-xs text-aurum-text"
              />
            ) : (
              <span className="shrink-0">{r.qty} pcs</span>
            )}
          </div>
        ))}
        {editingQty && (
          <button
            type="button"
            onClick={handleSaveQty}
            disabled={savingQty}
            className="w-full mt-1 py-1.5 text-[11px] font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {savingQty ? "Menyimpan..." : "Simpan Qty"}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <label
          htmlFor={`upah-${group.kirimNo}`}
          className="text-[11px] text-aurum-text-muted shrink-0"
        >
          Upah/pcs
        </label>
        <NumberField
          kind="money"
          id={`upah-${group.kirimNo}`}
          min={0}
          value={hargaDraft}
          onChange={setHargaDraft}
          placeholder="Belum sepakat harga? Kosongkan dulu"
          className="w-28 border border-transparent bg-aurum-surface px-2 py-1 text-xs text-aurum-text"
        />
        {dirty && (
          <button
            type="button"
            onClick={handleSaveHarga}
            disabled={saving}
            className="shrink-0 px-2.5 py-1 text-[11px] font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {saving ? "..." : "Simpan"}
          </button>
        )}
      </div>
      {totalModal > 0 && (
        <div className="text-[11px] text-aurum-text-muted space-y-0.5">
          <p>
            Perkiraan total modal:{" "}
            <span className="font-semibold text-aurum-accent">
              {totalModal.toLocaleString("id-ID")}
            </span>
          </p>
          {kasbonDipakai > 0 && (
            <>
              <p>
                Dikurangi kasbon:{" "}
                <span className="text-aurum-warning">-{kasbonDipakai.toLocaleString("id-ID")}</span>
              </p>
              <p>
                Total dibayar bersih:{" "}
                <span className="font-bold text-aurum-accent">
                  {totalBersih.toLocaleString("id-ID")}
                </span>
              </p>
            </>
          )}
        </div>
      )}

      {group.status !== "batal" && (
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-aurum-text-muted">
            Kasbon belum lunas:{" "}
            <span
              className={
                kasbonOutstanding > 0
                  ? "font-semibold text-aurum-warning"
                  : "text-aurum-text-muted/70"
              }
            >
              {kasbonOutstanding.toLocaleString("id-ID")}
            </span>
          </span>
          {!showKasbonForm && (
            <button
              type="button"
              onClick={() => setShowKasbonForm(true)}
              className="shrink-0 text-[10px] font-body text-aurum-accent"
            >
              + Kasbon
            </button>
          )}
        </div>
      )}
      {showKasbonForm && (
        <KasbonVendorForm namaVendor={group.namaVendor} onDone={() => setShowKasbonForm(false)} />
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onSuratJalan(group)}
          className="flex-1 py-2 text-xs font-body border border-aurum-border text-aurum-text"
        >
          Surat Jalan
        </button>
        {totalModal > 0 && group.status !== "batal" && (
          <button
            type="button"
            onClick={() => onInvoice?.(group)}
            className="flex-1 py-2 text-xs font-body border border-aurum-border text-aurum-text"
          >
            Invoice
          </button>
        )}
      </div>
      {group.status === "dikirim" && (
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => onSetor(group)}
            className="flex-1 py-2 text-xs font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
          >
            Terima dari CMT
          </button>
          <button
            type="button"
            onClick={() => onBatal(group)}
            className="flex-1 py-2 text-xs font-body border border-aurum-border text-aurum-text"
          >
            Batalkan
          </button>
        </div>
      )}
      {(group.status === "setor" || group.status === "selesai") && !dibayar && (
        <button
          type="button"
          onClick={() => onTandaiDibayar?.({ group, totalModal, kasbonDipakai, totalBersih })}
          className="w-full py-2 text-xs font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
        >
          Tandai Dibayar
        </button>
      )}
    </div>
  );
}
