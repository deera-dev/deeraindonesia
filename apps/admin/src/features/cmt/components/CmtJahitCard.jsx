import { useEffect, useState } from "react";
import { toast } from "@deera/shared/features/toast/hooks";
import { useUpdateHargaUpahKirim, useUpdateQtyKirimCmtJahit } from "../hooks";
import { calcTotalBersihKirim, statusLabel } from "../utils";
import KasbonVendorForm from "./KasbonVendorForm";

// REVISI (Desember 2026 — admin: "ini bisa di edit dong, terus sync
// harusnya sama jumlah produksi"): baris masih "dikirim" (belum disetor)
// sekarang bisa dikoreksi qty-nya langsung di kartu ini -- dulu cuma bisa
// diedit tidak langsung lewat batalkan+kirim ulang. Qty juga sudah ikut
// disamakan OTOMATIS ke jumlah produksi terbaru kalau batch-nya diedit di
// Produksi (selama kartu jahit sumbernya belum diambil penjahit internal --
// lihat createJahitCardsForBatch di produksi-jahit/api.js) -- tombol Edit
// ini jalur manual utk kasus itu tidak berlaku (mis. kartu sumber sudah
// diambil penjahit internal duluan) atau koreksi lain yang memang perlu
// diisi tangan.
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
}) {
  const { updateHargaUpah, saving } = useUpdateHargaUpahKirim();
  const { updateQtyKirim, saving: savingQty } = useUpdateQtyKirimCmtJahit();
  const [hargaDraft, setHargaDraft] = useState(String(group.hargaUpah ?? ""));
  const [editingQty, setEditingQty] = useState(false);
  const [showKasbonForm, setShowKasbonForm] = useState(false);
  const editableRows = group.rows.filter((r) => r.status === "dikirim");
  const [qtyDraft, setQtyDraft] = useState(() =>
    Object.fromEntries(editableRows.map((r) => [r.id, String(r.qty)])),
  );

  // Resync draft kalau harga berubah dari luar (refetch setelah simpan,
  // atau diedit dari tab/sesi lain) -- tidak mengganggu ketikan admin yg
  // sedang berjalan karena effect ini cuma fire saat group.hargaUpah
  // benar-benar berubah, bukan tiap render.
  useEffect(() => {
    setHargaDraft(String(group.hargaUpah ?? ""));
  }, [group.hargaUpah]);

  // Sama seperti di atas, tapi utk qty -- kunci effect-nya gabungan
  // id+qty tiap baris supaya resync persis saat datanya berubah dari luar
  // (mis. auto-sync dari produksi, atau refetch setelah simpan), tanpa
  // mengganggu ketikan admin yg sedang berjalan.
  const editableRowsKey = editableRows.map((r) => `${r.id}:${r.qty}`).join(",");
  useEffect(() => {
    setQtyDraft(Object.fromEntries(editableRows.map((r) => [r.id, String(r.qty)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      toast.error("Gagal: " + err.message);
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
      toast.error("Gagal: " + err.message);
    }
  }

  return (
    <div className="bg-skin-card border border-skin-bdr p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-sm text-skin-text truncate">{group.namaVendor}</p>
          <p className="text-[11px] text-skin-text4">
            {group.kirimNo} · kirim {group.tanggalKirim}
            {group.estimasiSelesai ? ` · estimasi ${group.estimasiSelesai}` : ""}
          </p>
          {lokasiVendor && (
            <p className="text-[11px] text-skin-text3 truncate">Lokasi: {lokasiVendor}</p>
          )}
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <span className="text-[9px] font-editorial tracking-[0.08em] uppercase px-1.5 py-0.5 border bg-skin-raised text-skin-text3 border-skin-bdr">
            {statusLabel(group.status)}
          </span>
          {dibayar && (
            <span className="text-[9px] font-editorial tracking-[0.08em] uppercase px-1.5 py-0.5 border border-emerald-600 bg-emerald-50 text-emerald-700">
              Sudah Dibayar
            </span>
          )}
          {group.status !== "batal" && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(group)}
              className="text-[10px] font-editorial tracking-[0.08em] uppercase text-skin-accent-text"
            >
              Edit
            </button>
          )}
        </div>
      </div>

      <div className="space-y-0.5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-skin-text4 uppercase tracking-[0.06em]">Rincian</p>
          {editableRows.length > 0 && (
            <button
              type="button"
              onClick={() => setEditingQty((v) => !v)}
              className="text-[10px] font-editorial tracking-[0.08em] uppercase text-skin-accent-text"
            >
              {editingQty ? "Batal Edit" : "Edit Qty"}
            </button>
          )}
        </div>
        {group.rows.map((r) => (
          <div key={r.id} className="flex items-center gap-2 text-[11px] text-skin-text3">
            <span className="flex-1">
              {r.kode_produk} · {r.size} · {r.warna === "_" ? "(tanpa warna)" : r.warna}
              {r.qty_setor != null && ` (setor ${r.qty_setor})`}
            </span>
            {editingQty && r.status === "dikirim" ? (
              <input
                type="number"
                min="0"
                aria-label={`qty-${r.id}`}
                data-testid={`qty-edit-${r.id}`}
                value={qtyDraft[r.id] ?? ""}
                onChange={(e) => setQtyDraft((p) => ({ ...p, [r.id]: e.target.value }))}
                className="w-16 shrink-0 border border-skin-bdr bg-skin-card px-1.5 py-0.5 text-xs text-skin-text"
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
            className="w-full mt-1 py-1.5 text-[11px] font-editorial tracking-[0.08em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
          >
            {savingQty ? "Menyimpan..." : "Simpan Qty"}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={`upah-${group.kirimNo}`} className="text-[11px] text-skin-text3 shrink-0">
          Upah/pcs
        </label>
        <input
          id={`upah-${group.kirimNo}`}
          type="number"
          min="0"
          value={hargaDraft}
          onChange={(e) => setHargaDraft(e.target.value)}
          placeholder="Belum sepakat harga? Kosongkan dulu"
          className="w-28 border border-skin-bdr bg-skin-card px-2 py-1 text-xs text-skin-text"
        />
        {dirty && (
          <button
            type="button"
            onClick={handleSaveHarga}
            disabled={saving}
            className="shrink-0 px-2.5 py-1 text-[11px] font-editorial tracking-[0.08em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
          >
            {saving ? "..." : "Simpan"}
          </button>
        )}
      </div>
      {totalModal > 0 && (
        <div className="text-[11px] text-skin-text3 space-y-0.5">
          <p>
            Perkiraan total modal:{" "}
            <span className="font-semibold text-skin-accent-text">
              {totalModal.toLocaleString("id-ID")}
            </span>
          </p>
          {kasbonDipakai > 0 && (
            <>
              <p>
                Dikurangi kasbon:{" "}
                <span className="text-amber-600">-{kasbonDipakai.toLocaleString("id-ID")}</span>
              </p>
              <p>
                Total dibayar bersih:{" "}
                <span className="font-bold text-skin-accent-text">
                  {totalBersih.toLocaleString("id-ID")}
                </span>
              </p>
            </>
          )}
        </div>
      )}

      {group.status !== "batal" && (
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-skin-text3">
            Kasbon belum lunas:{" "}
            <span
              className={kasbonOutstanding > 0 ? "font-semibold text-amber-600" : "text-skin-text4"}
            >
              {kasbonOutstanding.toLocaleString("id-ID")}
            </span>
          </span>
          {!showKasbonForm && (
            <button
              type="button"
              onClick={() => setShowKasbonForm(true)}
              className="shrink-0 text-[10px] font-editorial tracking-[0.08em] uppercase text-skin-accent-text"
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
          className="flex-1 py-2 text-xs font-editorial tracking-[0.1em] uppercase border border-skin-bdr text-skin-text2"
        >
          Surat Jalan
        </button>
        {totalModal > 0 && group.status !== "batal" && (
          <button
            type="button"
            onClick={() => onInvoice(group)}
            className="flex-1 py-2 text-xs font-editorial tracking-[0.1em] uppercase border border-skin-bdr text-skin-text2"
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
            className="flex-1 py-2 text-xs font-editorial tracking-[0.1em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition"
          >
            Setor
          </button>
          <button
            type="button"
            onClick={() => onBatal(group)}
            className="flex-1 py-2 text-xs font-editorial tracking-[0.1em] uppercase border border-skin-bdr text-skin-text2"
          >
            Batalkan
          </button>
        </div>
      )}
      {(group.status === "setor" || group.status === "selesai") && !dibayar && (
        <button
          type="button"
          onClick={() => onTandaiDibayar({ group, totalModal, kasbonDipakai, totalBersih })}
          className="w-full py-2 text-xs font-editorial tracking-[0.1em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition"
        >
          Tandai Dibayar
        </button>
      )}
    </div>
  );
}
