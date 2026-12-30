import { Button, EmptyState, RowList, Tabs } from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import { useKaryawanAktif } from "../../karyawan/hooks";
import CicilanModal from "../components/CicilanModal";
import KasbonCard from "../components/KasbonCard";
import KasbonDetail from "../components/KasbonDetail";
import KasbonForm from "../components/KasbonForm";
import KasbonTable from "../components/KasbonTable";
import RiwayatEditModal from "../components/RiwayatEditModal";
import { useDeleteKasbon, useKasbonList } from "../hooks";
import type { Kasbon, KasbonRiwayat } from "../schema";

export default function KasbonPage() {
  const { rows, loading: kasbonLoading } = useKasbonList();
  const { karyawan: karyawanList, loading: karyawanLoading } = useKaryawanAktif();
  const loading = kasbonLoading || karyawanLoading;
  const deleteKasbon = useDeleteKasbon();

  const wide = useWideScreen(TABLE_WIDTH);
  /** Kasbon whose history stands beside the table on a laptop. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Kasbon | null>(null);
  const [cicilanTarget, setCicilanTarget] = useState<Kasbon | null>(null);
  const [riwayatEditTarget, setRiwayatEditTarget] = useState<{
    kasbon: Kasbon;
    jenis: string;
    index: number;
    entry: KasbonRiwayat;
  } | null>(null);
  const [filterStatus, setFilterStatus] = useState<"belum" | "lunas" | "semua">("belum");

  useSearchTarget("/kasbon", ({ tab, open, create }) => {
    if (create) setShowForm(true);
    if (!open) return;
    setFilterStatus(tab === "lunas" ? "lunas" : "belum");
    highlightRecord(open);
  });

  const askConfirm = useConfirm();

  async function handleDelete(id: string) {
    if (
      !(await askConfirm({
        title: "Hapus kasbon ini?",
        confirmLabel: "Ya, Hapus",
        danger: true,
      }))
    )
      return;
    try {
      await deleteKasbon(id);
      toast.success("Kasbon dihapus.");
    } catch (err) {
      toast.error(errorText("Kasbon belum terhapus.", err));
    }
  }

  const filtered = filterStatus === "semua" ? rows : rows.filter((r) => r.status === filterStatus);
  const totalSisa = rows.filter((r) => r.status === "belum").reduce((s, r) => s + (r.sisa || 0), 0);

  const belum = rows.filter((r) => r.status === "belum");
  const opened = wide ? rows.find((r) => r.id === openId) : undefined;

  return (
    <FinanceLayout title="Kasbon">
      <BarPage
        summary={`Sisa dari ${belum.length} orang`}
        total={fmtRp(totalSisa)}
        bar={
          <Button variant="highlight" onClick={() => setShowForm(true)}>
            + Kasbon Baru
          </Button>
        }
      >
        <div className="mb-3">
          <Tabs
            label="Status kasbon"
            value={filterStatus}
            onChange={setFilterStatus}
            tabs={[
              {
                value: "belum",
                label: "Belum Lunas",
                count: belum.length,
              },
              { value: "lunas", label: "Lunas" },
              { value: "semua", label: "Semua" },
            ]}
          />
        </div>

        {loading ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada kasbon." />
        ) : wide ? (
          <KasbonTable
            rows={filtered}
            openId={openId}
            onOpen={(k) => setOpenId(k.id)}
            onCicilan={setCicilanTarget}
          />
        ) : (
          <RowList>
            {filtered.map((k) => (
              <KasbonCard
                key={k.id}
                k={k}
                onEdit={setEditTarget}
                onCicilan={setCicilanTarget}
                onDelete={handleDelete}
                onEditRiwayat={(kasbon, jenis, index, entry) =>
                  setRiwayatEditTarget({ kasbon, jenis, index, entry })
                }
              />
            ))}
          </RowList>
        )}
      </BarPage>

      {opened && (
        <KasbonDetail
          k={opened}
          onClose={() => setOpenId(null)}
          onEdit={() => setEditTarget(opened)}
          onCicilan={() => setCicilanTarget(opened)}
          onDelete={() => handleDelete(opened.id)}
          onEditRiwayat={(entry) =>
            setRiwayatEditTarget({ kasbon: opened, jenis: entry.jenis, index: entry.index, entry })
          }
        />
      )}

      {showForm && (
        <KasbonForm
          karyawanList={karyawanList}
          existingRows={rows}
          onClose={() => setShowForm(false)}
          onSave={() => setShowForm(false)}
        />
      )}
      {editTarget && (
        <KasbonForm
          initial={editTarget}
          karyawanList={karyawanList}
          existingRows={rows}
          onClose={() => setEditTarget(null)}
          onSave={() => setEditTarget(null)}
        />
      )}
      {cicilanTarget && (
        <CicilanModal
          kasbon={cicilanTarget}
          rows={rows}
          onClose={() => setCicilanTarget(null)}
          onSave={() => setCicilanTarget(null)}
        />
      )}
      {riwayatEditTarget && (
        <RiwayatEditModal
          kasbon={riwayatEditTarget.kasbon}
          jenis={riwayatEditTarget.jenis}
          index={riwayatEditTarget.index}
          entry={riwayatEditTarget.entry}
          onClose={() => setRiwayatEditTarget(null)}
          onSave={() => setRiwayatEditTarget(null)}
        />
      )}
    </FinanceLayout>
  );
}
