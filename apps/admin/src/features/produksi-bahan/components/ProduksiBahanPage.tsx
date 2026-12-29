import {
  Button,
  ConfirmDialog,
  OverflowMenu,
  type OverflowMenuItem,
  Tabs,
} from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { useBahanItems, useBills, useDeleteBahan, useMarkPaid, useSaveBahan } from "../hooks";
import type { BahanItemRow, BahanTable, StatusBayar, TagihanGroup } from "../schema";
import { findRelatedPinjamRows, groupTagihanPerBulan } from "../utils";
import BahanForm from "./BahanForm";
import BahanListTab from "./BahanListTab";
import MergeDupeModal from "./MergeDupeModal";
import PembelianScreen from "./PembelianScreen";
import PinjamScreen from "./PinjamScreen";
import StokPanel from "./StokPanel";
import SuratJalanPinjamModal from "./SuratJalanPinjamModal";
import TagihanShareModal from "./TagihanShareModal";
import TagihanTab from "./TagihanTab";

type BahanTab = "tagihan" | "pembelian" | "pinjam" | "stok";
type Opened = { table: BahanTable; row: BahanItemRow };

const tabKey = (table: BahanTable) => (table === "bahan_pinjam" ? "pinjam" : "pembelian");

export default function ProduksiBahanPage() {
  const { user } = useAuth();
  const { unpaid, loading } = useBills();
  const [chosenTab, setChosenTab] = useState<BahanTab | null>(null);
  const tab = chosenTab ?? "tagihan";
  const table: BahanTable = tab === "pinjam" ? "bahan_pinjam" : "bahan_pembelian";

  const [linkedSearch, setLinkedSearch] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Opened | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [suratJalan, setSuratJalan] = useState<BahanItemRow[] | null>(null);
  const [share, setShare] = useState<TagihanGroup[] | null>(null);
  const [isMerging, setIsMerging] = useState(false);

  const pembelian = useBahanItems("bahan_pembelian").items;
  const pinjam = useBahanItems("bahan_pinjam").items;
  const items = tab === "pinjam" ? pinjam : pembelian;
  const savePembelian = useSaveBahan("bahan_pembelian");
  const savePinjam = useSaveBahan("bahan_pinjam");
  const deletePembelian = useDeleteBahan("bahan_pembelian");
  const deletePinjam = useDeleteBahan("bahan_pinjam");
  const { toggle } = useMarkPaid();
  // The form stays open after marking it paid, so the row has to follow the list.
  const rows = opened?.table === "bahan_pinjam" ? pinjam : pembelian;
  const current = opened && {
    ...opened,
    row: rows.find((r) => r.id === opened.row.id) ?? opened.row,
  };

  // Decided once, so paying the last bill doesn't move the person to another tab.
  useEffect(() => {
    if (!loading) setChosenTab((prev) => prev ?? (unpaid.length > 0 ? "tagihan" : "pembelian"));
  }, [loading, unpaid.length]);

  useSearchTarget("/produksi/bahan", ({ tab: next, q, create }) => {
    if (!next) return;
    setChosenTab(next as BahanTab);
    setLinkedSearch(q ?? "");
    if (create) setIsNew(true);
  });

  async function handleSave(
    payload: Partial<BahanItemRow> | Partial<BahanItemRow>[],
    to: BahanTable,
    editing: BahanItemRow | null,
  ) {
    const meta = {
      created_by: user?.email,
      created_by_name: user?.user_metadata?.full_name ?? user?.email,
    };
    const save = to === "bahan_pinjam" ? savePinjam : savePembelian;
    await save(payload, editing, meta, tabKey(to));
    toast.success(editing ? `${editing.nama_bahan} kesimpan.` : "Bahan kesimpan.");
    setIsNew(false);
    setOpened(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const { table: from, row } = deleteTarget;
    setDeleting(true);
    try {
      await (from === "bahan_pinjam" ? deletePinjam : deletePembelian)(row, tabKey(from));
      toast.success(`${row.nama_bahan} kehapus.`);
      setDeleteTarget(null);
      setOpened(null);
    } catch (err) {
      toast.error(friendlyError("menghapus data bahan", err));
    } finally {
      setDeleting(false);
    }
  }

  function rowMenu({ table: from, row }: Opened): OverflowMenuItem[] {
    return [
      {
        key: "lunas",
        label: row.status_bayar === "lunas" ? "Tandai belum lunas" : "Tandai lunas",
        onClick: () => void toggle(from, row),
      },
      ...(from === "bahan_pinjam"
        ? [
            {
              key: "surat",
              label: "Surat jalan",
              onClick: () => setSuratJalan(findRelatedPinjamRows(pinjam, row)),
            },
          ]
        : []),
      {
        key: "hapus",
        label: "Hapus",
        destructive: true,
        onClick: () => setDeleteTarget({ table: from, row }),
      },
    ];
  }

  const shareItem = (key: string, label: string, status: StatusBayar): OverflowMenuItem[] => {
    const groups =
      tab === "tagihan"
        ? groupTagihanPerBulan(
            unpaid.map((b) => b.row),
            status,
          )
        : groupTagihanPerBulan(items, status);
    return groups.length > 0 ? [{ key, label, onClick: () => setShare(groups) }] : [];
  };
  const pageMenu: OverflowMenuItem[] =
    tab === "stok"
      ? []
      : tab === "tagihan"
        ? shareItem("share", "Bagikan tagihan", "belum")
        : [
            ...shareItem("share", "Bagikan yang belum lunas", "belum"),
            ...shareItem("share-lunas", "Bagikan yang udah lunas", "lunas"),
            { key: "merge", label: "Gabung duplikat", onClick: () => setIsMerging(true) },
          ];

  return (
    <ProduksiLayout
      headerAction={
        tab === "stok" ? null : (
          <div className="flex items-center gap-1">
            <Button size="sm" onClick={() => setIsNew(true)}>
              {tab === "pinjam" ? "+ Pinjam" : "+ Beli"}
            </Button>
            <OverflowMenu items={pageMenu} />
          </div>
        )
      }
    >
      <div className="-mx-4 md:-mx-8 xl:-mx-10 2xl:-mx-12 -mt-4 md:-mt-6 mb-2">
        <Tabs<BahanTab>
          label="Bagian Bahan"
          value={tab}
          onChange={(next) => {
            setChosenTab(next);
            setLinkedSearch("");
          }}
          tabs={[
            { value: "tagihan", label: "Tagihan", count: unpaid.length },
            { value: "pembelian", label: "Pembelian" },
            { value: "pinjam", label: "Pinjam" },
            { value: "stok", label: "Stok" },
          ]}
        />
      </div>

      {tab === "tagihan" && <TagihanTab onOpen={(from, row) => setOpened({ table: from, row })} />}
      {(tab === "pembelian" || tab === "pinjam") && (
        <BahanListTab
          key={`${table}-${linkedSearch}`}
          table={table}
          initialSearch={linkedSearch}
          onNew={() => setIsNew(true)}
          onOpen={(from, row) => setOpened({ table: from, row })}
        />
      )}
      {tab === "stok" && <StokPanel />}

      {isNew && tab === "pinjam" && (
        <PinjamScreen
          onSave={(payload) => handleSave(payload, "bahan_pinjam", null)}
          onClose={() => setIsNew(false)}
        />
      )}
      {isNew && tab !== "pinjam" && (
        <PembelianScreen
          onSave={(payload) => handleSave(payload, "bahan_pembelian", null)}
          onClose={() => setIsNew(false)}
        />
      )}
      {current && (
        <BahanForm
          key={current.row.id}
          mode={tabKey(current.table)}
          initial={current.row}
          menu={rowMenu(current)}
          onSave={(payload) => handleSave(payload, current.table, current.row)}
          onClose={() => setOpened(null)}
        />
      )}
      {isMerging && <MergeDupeModal table={table} onClose={() => setIsMerging(false)} />}
      {suratJalan && (
        <SuratJalanPinjamModal items={suratJalan} onClose={() => setSuratJalan(null)} />
      )}
      {share && <TagihanShareModal groups={share} onClose={() => setShare(null)} />}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus data bahan?"
        message={`${deleteTarget?.row.nama_bahan ?? ""} hilang dan nggak bisa dibalikin.`}
        confirmLabel="Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </ProduksiLayout>
  );
}
