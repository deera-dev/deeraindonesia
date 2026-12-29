import { Button, Modal } from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useTandaiCmtJahitDibayarLangsung } from "../hooks";
import type { TandaiDibayarTarget } from "../schema";
import { fmtRp } from "../utils";
import MoneyLines from "./MoneyLines";

export default function TandaiDibayarModal({
  group,
  totalModal,
  kasbonDipakai,
  totalBersih,
  onClose,
}: TandaiDibayarTarget & { onClose: () => void }) {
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
      toast.success(`${group.namaVendor} ditandai udah dibayar.`);
      onClose();
    } catch (err) {
      toast.error(friendlyError("menandai sudah dibayar", err));
    }
  }

  return (
    <Modal
      open
      closeOnBack
      title={`${group.namaVendor} udah dibayar?`}
      subtitle={group.kirimNo}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button className="flex-1" loading={submitting} onClick={() => void handleConfirm()}>
            Udah, {fmtRp(totalBersih)}
          </Button>
        </>
      }
    >
      <MoneyLines
        vendor={group.namaVendor}
        totalModal={totalModal}
        kasbonDipakai={kasbonDipakai}
        totalBersih={totalBersih}
      />
      <p className="mt-4 font-body text-sm text-aurum-text-muted">
        Khusus vendor yang dibayar langsung, misalnya tunai di tempat. Jumlah ini nggak ikut
        dihitung di Gajian minggu ini.
      </p>
    </Modal>
  );
}
