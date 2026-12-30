import { Button, ConfirmDialog, Tabs } from "@deera/shared/components/aurum";
import { useInvalidateProducts, useProducts } from "@deera/shared/features/products/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { useBatches } from "../../produksi-record/hooks";
import {
  type HppFormStart,
  useDeleteHppTemplate,
  useHppConfig,
  useHppConfigRows,
  useHppTemplateFilter,
  useHppTemplates,
  useSaveHppConfig,
  useSaveHppTemplates,
} from "../hooks";
import type { HppTemplate, SaveHppTemplatePayload } from "../schema";
import { startKodes } from "../similarUtils";
import { hasHpp, kodesWithoutHpp } from "../utils";
import HargaDasarPanel from "./HargaDasarPanel";
import HPPFormScreen from "./HPPFormScreen";
import HPPShareModal from "./HPPShareModal";
import HppDetailModal from "./HppDetailModal";
import HppListTab from "./HppListTab";
import KalkulatorHPP from "./KalkulatorHPP";
import PickKodeModal from "./PickKodeModal";
import WithoutHppTab from "./WithoutHppTab";

type HppTab = "belum" | "template" | "kalkulator" | "harga-dasar";

export default function ProduksiHPPPage() {
  const loadedProducts = useProducts().products;
  const products = useMemo(() => loadedProducts ?? [], [loadedProducts]);
  const invalidateProducts = useInvalidateProducts();
  const { templates, loading: loadingTemplates } = useHppTemplates();
  const { batches, loading: loadingBatches } = useBatches();
  const loading = loadingTemplates || loadingBatches;
  const config = useHppConfig();
  const configRows = useHppConfigRows();
  const saveHppTemplates = useSaveHppTemplates();
  const deleteHppTemplate = useDeleteHppTemplate();
  const saveHppConfig = useSaveHppConfig();
  const { resetAll: resetFilters } = useHppTemplateFilter();

  const [chosenTab, setChosenTab] = useState<HppTab | null>(null);
  const [linkedSearch, setLinkedSearch] = useState("");
  const [isPicking, setIsPicking] = useState(false);
  const [form, setForm] = useState<HppFormStart | null>(null);
  const [openTpl, setDetail] = useState<HppTemplate | null>(null);
  const canDock = useWideScreen();
  // Beside the list it stays open, so it has to follow what is saved or deleted.
  const detail = (openTpl && templates.find((t) => t.kode_produk === openTpl.kode_produk)) ?? null;
  const [share, setShare] = useState<HppTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HppTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const photos = useMemo(() => new Map(products.map((p) => [p.kode, p.image ?? null])), [products]);
  const { cut, notCut } = useMemo(
    () => kodesWithoutHpp(batches, templates, products),
    [batches, templates, products],
  );
  const tab = chosenTab ?? "belum";

  // Decided once, so filling the last code doesn't move the person to another tab.
  useEffect(() => {
    if (!loading) setChosenTab((prev) => prev ?? (cut.length > 0 ? "belum" : "template"));
  }, [loading, cut.length]);

  /** A code with an HPP opens that one, so it can't be overwritten from zero by accident. */
  function fill(kode: string) {
    const tpl = templates.find((t) => t.kode_produk === kode);
    setIsPicking(false);
    setForm(tpl && hasHpp(tpl) ? { tpl } : { kodes: startKodes(kode, batches, templates) });
  }

  useSearchTarget(
    "/produksi/hpp",
    ({ tab: next, q, open, create }) => {
      if (!next) return;
      setChosenTab(next as HppTab);
      if (q) {
        resetFilters();
        setLinkedSearch(q);
      }
      if (open) fill(open);
      else if (create) setIsPicking(true);
    },
    !loading,
  );

  async function handleSave(payloads: SaveHppTemplatePayload[]) {
    await saveHppTemplates(payloads);
    invalidateProducts();
    toast.success(
      payloads.length > 1
        ? `HPP ${payloads.length} kode kesimpan.`
        : `HPP ${payloads[0]?.kode_produk} kesimpan.`,
    );
    setForm(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteHppTemplate(deleteTarget);
      toast.success(`HPP ${deleteTarget.kode_produk} kehapus.`);
      setDeleteTarget(null);
    } catch (e) {
      toast.error(friendlyError("menghapus HPP", e));
    } finally {
      setDeleting(false);
    }
  }

  const fromDetail = (next: (tpl: HppTemplate) => void) => () => {
    if (detail) next(detail);
    if (!canDock) setDetail(null);
  };

  return (
    <ProduksiLayout
      headerAction={
        (tab === "belum" || tab === "template") && (
          <Button size="sm" onClick={() => setIsPicking(true)}>
            + HPP
          </Button>
        )
      }
    >
      <div className="-mx-4 md:-mx-8 xl:-mx-10 2xl:-mx-12 -mt-4 md:-mt-6 mb-2">
        <Tabs<HppTab>
          label="Bagian HPP"
          value={tab}
          onChange={(next) => {
            setChosenTab(next);
            setLinkedSearch("");
            setDetail(null);
          }}
          tabs={[
            { value: "belum", label: "Belum ada HPP", count: cut.length },
            { value: "template", label: "Semua HPP" },
            { value: "kalkulator", label: "Kalkulator" },
            { value: "harga-dasar", label: "Harga dasar" },
          ]}
        />
      </div>

      {tab === "belum" &&
        (loading ? (
          <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
        ) : (
          <WithoutHppTab cut={cut} notCut={notCut} photos={photos} onFill={fill} />
        ))}
      {tab === "template" && (
        <HppListTab
          key={linkedSearch}
          products={products}
          photos={photos}
          initialSearch={linkedSearch}
          onOpen={setDetail}
          onEdit={(tpl) => fill(tpl.kode_produk)}
          onShare={setShare}
          onDelete={setDeleteTarget}
          selectedKode={canDock ? detail?.kode_produk : undefined}
        />
      )}
      {tab === "harga-dasar" && (
        <div className="md:max-w-4xl lg:max-w-none">
          <HargaDasarPanel
            rows={configRows.rows}
            loading={configRows.loading}
            error={configRows.error}
            onSave={saveHppConfig}
            onRetry={configRows.refetch}
          />
        </div>
      )}
      {tab === "kalkulator" && <KalkulatorHPP config={config} templates={templates} />}

      {isPicking && (
        <PickKodeModal
          title="HPP buat kode apa?"
          items={products.map((p) => {
            const tpl = templates.find((t) => t.kode_produk === p.kode);
            return {
              kode: p.kode,
              photo: p.image,
              bahan: p.bahan,
              note: hasHpp(tpl) ? "Udah ada HPP" : undefined,
            };
          })}
          onPick={fill}
          onClose={() => setIsPicking(false)}
        />
      )}
      {form && (
        <HPPFormScreen
          key={"tpl" in form ? form.tpl.id : form.kodes.join(",")}
          start={form}
          onSave={handleSave}
          onClose={() => setForm(null)}
        />
      )}
      {detail && (
        <HppDetailModal
          tpl={detail}
          photo={photos.get(detail.kode_produk)}
          // Escape inside the form above must not close this column.
          onClose={() => !form && setDetail(null)}
          onEdit={fromDetail((tpl) => fill(tpl.kode_produk))}
          onShare={fromDetail(setShare)}
          onDelete={fromDetail(setDeleteTarget)}
        />
      )}
      {share && (
        <HPPShareModal
          tpl={share}
          produk={products.find((p) => p.kode === share.kode_produk)}
          onClose={() => setShare(null)}
        />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus HPP?"
        message={`HPP ${deleteTarget?.kode_produk ?? ""} hilang dan nggak bisa dibalikin.`}
        confirmLabel="Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </ProduksiLayout>
  );
}
