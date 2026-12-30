import { Button, DataTable, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import { usePendingCmtSetoran, useSyncPendingCmtIntoGajian } from "../hooks";
import type { PendingCmtGroup } from "../schema";
import { TEAM_TABLE_WIDTH } from "./EntryList";
import { TeamList } from "./TeamList";

const TITLE = "Setoran CMT belum digaji";
const keyOf = (g: PendingCmtGroup) => `${g.namaVendor}__${g.hargaUpah}`;

/** CMT deposits recorded in Admin that no payroll holds yet. */
export default function SetoranCmt({ gajianId }: { gajianId: string }) {
  const { groups, loading } = usePendingCmtSetoran();
  const wide = useWideScreen(TEAM_TABLE_WIDTH);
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
  const addButton = (g: PendingCmtGroup) => (
    <Button size="sm" onClick={() => handleAdd(g)} disabled={syncing}>
      Tambahkan
    </Button>
  );
  if (wide) {
    return (
      <TeamList title={TITLE} count={groups.length} table>
        <DataTable
          caption={TITLE}
          rows={groups}
          rowKey={keyOf}
          columns={[
            {
              key: "vendor",
              label: "Vendor",
              grow: true,
              cell: (g) => <span className="font-extrabold">{g.namaVendor}</span>,
            },
            { key: "terima", label: "Terima", align: "right", cell: (g) => g.jumlahTerima },
            {
              key: "harga",
              label: "Per pcs",
              align: "right",
              cell: (g) => <span className="whitespace-nowrap">{fmtRp(g.hargaUpah)}</span>,
            },
            {
              key: "total",
              label: "Total",
              align: "right",
              cell: (g) => (
                <span className="font-extrabold whitespace-nowrap">{fmtRp(g.totalUpah)}</span>
              ),
            },
          ]}
          actions={addButton}
        />
      </TeamList>
    );
  }
  return (
    <TeamList title={TITLE} count={groups.length}>
      {groups.map((g) => (
        <PhotoRow
          key={keyOf(g)}
          showPhoto={false}
          className="pl-4"
          title={g.namaVendor}
          action={addButton(g)}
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
