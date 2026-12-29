import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import { usePendingCmtSetoran, useSyncPendingCmtIntoGajian } from "../hooks";
import type { PendingCmtGroup } from "../schema";
import { TeamList } from "./TeamList";

/** CMT deposits recorded in Admin that no payroll holds yet. */
export default function SetoranCmt({ gajianId }: { gajianId: string }) {
  const { groups, loading } = usePendingCmtSetoran();
  const { syncPendingCmt, syncing } = useSyncPendingCmtIntoGajian();

  async function handleAdd(group: PendingCmtGroup) {
    try {
      await syncPendingCmt({ gajianId, group });
      toast.success(`${group.namaVendor}: ditambahkan ke Gajian minggu ini.`);
    } catch (err) {
      toast.error(errorText("Setoran CMT belum masuk ke gajian.", err));
    }
  }

  if (loading || groups.length === 0) return null;
  return (
    <TeamList title="Setoran CMT belum digaji" count={groups.length}>
      {groups.map((g) => (
        <PhotoRow
          key={`${g.namaVendor}__${g.hargaUpah}`}
          showPhoto={false}
          className="pl-4"
          title={g.namaVendor}
          action={
            <Button size="sm" onClick={() => handleAdd(g)} disabled={syncing}>
              Tambahkan
            </Button>
          }
        >
          <RowMeta>
            Terima {g.jumlahTerima} pcs x {fmtRp(g.hargaUpah)}
          </RowMeta>
          <RowMeta tone="strong">{fmtRp(g.totalUpah)}</RowMeta>
        </PhotoRow>
      ))}
    </TeamList>
  );
}
