import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterBar,
  GroupLabel,
  RowList,
} from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { useState } from "react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import Struk from "../../../shared/components/Struk";
import { saleWords } from "../../kasir/suggest";
import {
  buildKeepStruk,
  groupKeeps,
  useKeepFulfillment,
  useKeepOrdersQuery,
  usePayKeep,
} from "../hooks";
import type { KeepOrder, KeepStruk } from "../schema";
import KeepRow, { type KeepRowProps } from "./KeepRow";
import KeepTable from "./KeepTable";

type ConfirmType = "edit" | "kirim" | "bayar" | "batal";

export default function KeepList({
  onPaid,
  onEdit,
  cartHasItems = false,
  editingKeepId = null,
  inSheet = false,
}: {
  onPaid?: () => void;
  onEdit?: (keep: KeepOrder) => void;
  cartHasItems?: boolean;
  editingKeepId?: string | null;
  /** Too narrow for a table. */
  inSheet?: boolean;
}) {
  const { data: allList = [], isLoading, isError } = useKeepOrdersQuery();
  const { kirimKeep, batalkanKeep, processingId } = useKeepFulfillment();
  const { payKeep, payingId } = usePayKeep();
  const [confirm, setConfirm] = useState<{ type: ConfirmType; keep: KeepOrder } | null>(null);
  const [struk, setStruk] = useState<KeepStruk | null>(null);
  const [search, setSearch] = useState("");
  const photoOf = useProductPhotos();
  const wide = useWideScreen(TABLE_WIDTH) && !inSheet;

  useBackButtonClose(!!confirm, () => setConfirm(null));

  const q = search.trim().toLowerCase();
  const list = q
    ? allList.filter(
        (k) =>
          (k.buyer_name ?? "").toLowerCase().includes(q) ||
          (k.items ?? []).some((it) => (it.kode ?? "").toLowerCase().includes(q)),
      )
    : allList;

  const groups = groupKeeps(list);
  const lastIds = new Set(
    groups
      .flatMap((g) => g.keeps)
      .slice(-2)
      .map((k) => k.id),
  );

  function handleEdit(keep: KeepOrder) {
    if (cartHasItems && keep.id !== editingKeepId) setConfirm({ type: "edit", keep });
    else onEdit?.(keep);
  }

  const rowOf = (keep: KeepOrder): KeepRowProps => ({
    keep,
    photo: photoOf(keep.items?.[0]?.kode),
    busy: processingId === keep.id || payingId === keep.id,
    menuUp: list.length > 3 && lastIds.has(keep.id),
    onShip: () => setConfirm({ type: "kirim", keep }),
    onPay: () => setConfirm({ type: "bayar", keep }),
    onStruk: () => setStruk(buildKeepStruk(keep)),
    onEdit: onEdit && (() => handleEdit(keep)),
    onCancel: () => setConfirm({ type: "batal", keep }),
  });

  async function handleConfirm() {
    if (!confirm) return;
    const { type, keep } = confirm;
    setConfirm(null);
    if (type === "edit") {
      onEdit?.(keep);
    } else if (type === "kirim") {
      await kirimKeep(keep);
    } else if (type === "bayar") {
      const result = await payKeep(keep);
      if (result) {
        setStruk(result);
        onPaid?.();
      }
    } else {
      await batalkanKeep(keep);
    }
  }

  return (
    <>
      <div className="flex flex-col min-h-0 flex-1">
        {allList.length > 0 && (
          <div className="shrink-0 pb-1">
            <FilterBar
              search={search}
              onSearch={setSearch}
              placeholder="Cari pembeli atau kode"
              words={saleWords(allList)}
            />
          </div>
        )}

        <div className="flex-1 min-h-[300px] overflow-y-auto pb-4">
          {isLoading && (
            <p className="py-10 text-center font-body text-base text-aurum-text-muted">Memuat...</p>
          )}
          {isError && (
            <ErrorState message="Keep belum bisa dimuat. Cek internet, lalu coba lagi." />
          )}
          {!isLoading && !isError && list.length === 0 && (
            <EmptyState
              message={
                allList.length === 0
                  ? "Tidak ada keep yang belum dibayar."
                  : `Tidak ada keep yang cocok dengan "${search}".`
              }
            />
          )}
          {wide && groups.length > 0 && <KeepTable groups={groups} rowOf={rowOf} />}
          {!wide &&
            groups.map((group) => (
              <section key={group.key}>
                <GroupLabel aside={group.keeps.length}>{group.label}</GroupLabel>
                <RowList className="!gap-1.5">
                  {group.keeps.map((k) => (
                    <div key={k.id} data-record={k.id} className="rounded-[22px]">
                      <KeepRow {...rowOf(k)} />
                    </div>
                  ))}
                </RowList>
              </section>
            ))}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm ? CONFIRM_TITLE[confirm.type] : ""}
        message={confirm ? confirmMessage(confirm.type, confirm.keep) : ""}
        confirmLabel={confirm ? CONFIRM_LABEL[confirm.type] : ""}
        cancelLabel="Kembali"
        danger={confirm?.type === "batal"}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />

      {struk && <Struk sale={struk} onClose={() => setStruk(null)} />}
    </>
  );
}

const CONFIRM_TITLE: Record<ConfirmType, string> = {
  edit: "Ubah keep ini di kasir?",
  kirim: "Tandai keep sudah dikirim?",
  bayar: "Bayar keep?",
  batal: "Batalkan keep?",
};

const CONFIRM_LABEL: Record<ConfirmType, string> = {
  edit: "Ya, Ubah",
  kirim: "Ya, Kirim",
  bayar: "Ya, Bayar",
  batal: "Ya, Batalkan",
};

function confirmMessage(type: ConfirmType, keep: KeepOrder): string {
  const siapa = keep.buyer_name ? `keep ${keep.buyer_name}` : "keep ini";
  if (type === "edit") return `Keranjang diganti isi ${siapa}.`;
  if (type === "kirim") return "Stok langsung berkurang walau belum dibayar.";
  if (type === "bayar")
    return `Bayar Rp ${formatHarga(keep.total)}${keep.buyer_name ? ` dari ${keep.buyer_name}` : ""}.`;
  if (keep.status === "terkirim") return "Stok akan dikembalikan.";
  return "Tidak ada stok yang berubah.";
}
