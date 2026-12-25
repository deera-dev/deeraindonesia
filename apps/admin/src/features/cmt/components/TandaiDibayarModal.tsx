import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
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
      toast.error("Gagal: " + (err as Error).message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-skin-card w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt flex-shrink-0">
          <h2 className="font-headline text-skin-accent-text text-lg">
            Tandai Dibayar — {group.namaVendor}
          </h2>
          <button type="button" onClick={onClose} className="text-skin-text3 text-xl leading-none">
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <p className="text-xs text-skin-text3">
            Dipakai utk vendor yang dibayar langsung (mis. cash di tempat), di luar siklus Gajian
            mingguan Finance — jumlah ini TIDAK ikut kehitung di total Gajian minggu ini.
          </p>
          <div className="bg-skin-raised p-3 space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="text-skin-text2">Perkiraan Total Modal</span>
              <span className="text-skin-text font-semibold">
                {totalModal.toLocaleString("id-ID")}
              </span>
            </div>
            {kasbonDipakai > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-skin-text2">Dikurangi Kasbon {group.namaVendor}</span>
                <span className="text-amber-600 font-semibold">
                  -{kasbonDipakai.toLocaleString("id-ID")}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm border-t border-skin-bdr-lt pt-1.5">
              <span className="text-skin-text font-bold uppercase tracking-wide text-xs">
                Total Dibayar Bersih
              </span>
              <span className="text-skin-accent-text font-bold">
                {totalBersih.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-skin-bdr p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 text-sm font-editorial tracking-[0.15em] uppercase border-2 border-skin-bdr text-skin-text2"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="flex-1 py-3 text-sm font-editorial tracking-[0.15em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
          >
            {submitting ? "Menyimpan..." : "Konfirmasi Dibayar"}
          </button>
        </div>
      </div>
    </div>
  );
}
