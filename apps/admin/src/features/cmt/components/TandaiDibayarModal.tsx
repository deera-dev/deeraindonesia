import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useTandaiCmtJahitDibayarLangsung } from "../hooks";
import type { TandaiDibayarTarget } from "../schema";

export default function TandaiDibayarModal({
  group,
  totalModal,
  kasbonDipakai,
  totalBersih,
  onClose,
}: TandaiDibayarTarget & { onClose: () => void }) {
  useBackButtonClose(true, onClose);
  const { user } = useAuth();
  const { tandaiDibayar, submitting } = useTandaiCmtJahitDibayarLangsung();

  async function handleConfirm() {
    try {
      await tandaiDibayar({
        kirimNo: group.kirimNo,
        namaVendor: group.namaVendor,
        ids: group.rows.filter((r) => r.status !== "batal").map((r) => r.id),
        totalModal,
        user,
      });
      toast.success("Ditandai sudah dibayar.");
      onClose();
    } catch (err) {
      toast.error(friendlyError("menandai sudah dibayar", err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <h2 className="font-display text-aurum-accent text-lg">
            Tandai Dibayar — {group.namaVendor}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-aurum-text-muted text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <p className="text-xs text-aurum-text-muted">
            Dipakai utk vendor yang dibayar langsung (mis. cash di tempat), di luar siklus Gajian
            mingguan Finance — jumlah ini TIDAK ikut kehitung di total Gajian minggu ini.
          </p>
          <div className="bg-aurum-surface-raised p-3 space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-aurum-text">Perkiraan Total Modal</span>
              <span className="text-aurum-text font-semibold">
                {totalModal.toLocaleString("id-ID")}
              </span>
            </div>
            {kasbonDipakai > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-aurum-text">Dikurangi Kasbon {group.namaVendor}</span>
                <span className="text-aurum-warning font-semibold">
                  -{kasbonDipakai.toLocaleString("id-ID")}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm border-t border-aurum-border pt-1.5">
              <span className="text-aurum-text font-bold tracking-wide text-xs">
                Total Dibayar Bersih
              </span>
              <span className="text-aurum-accent font-bold">
                {totalBersih.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 text-sm font-body border-2 border-aurum-border text-aurum-text"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="flex-1 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : "Konfirmasi Dibayar"}
          </button>
        </div>
      </div>
    </div>
  );
}
