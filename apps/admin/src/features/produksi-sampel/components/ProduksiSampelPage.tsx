import {
  Button,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  OverflowMenu,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { type ComponentType, type ReactNode, useMemo, useRef, useState } from "react";
import ProduksiLayoutRaw from "../../../shared/components/ProduksiLayout";
import { type ProduksiBatch, useBatches } from "../../produksi-record";
import { usePlanActions, useSampels } from "../hooks";
import type { Decision, NewPlan, Sampel } from "../schema";
import { type NextStepKey, type ProductLike, planTitle, searchPlans, stageOf } from "../utils";
import EditPlanScreen from "./EditPlanScreen";
import NewPlanScreen from "./NewPlanScreen";
import PlanCard from "./PlanCard";
import PlanDetail from "./PlanDetail";
import PlanLists, { type ListTab } from "./PlanLists";
import PlanScreen from "./PlanScreen";
import { buildPlanMenu } from "./planMenu";
import RiwayatModal from "./RiwayatModal";
import WorkOrderEditor from "./WorkOrderEditor";

const ProduksiLayout = ProduksiLayoutRaw as unknown as ComponentType<{
  headerAction?: ReactNode;
  children: ReactNode;
}>;

type Screen =
  | { kind: "list" }
  | { kind: "new" }
  | { kind: "archive" }
  | { kind: "detail" | "edit" | "wo"; id: string };

export default function ProduksiSampelPage() {
  const { sampels, loading } = useSampels();
  const { products: rawProducts } = useProducts();
  const products = (rawProducts ?? []) as unknown as ProductLike[];
  const { batches } = useBatches();
  const actions = usePlanActions();
  const { busyId } = actions;

  const [screen, setScreen] = useState<Screen>({ kind: "list" });
  const [tab, setTab] = useState<ListTab>("semua");
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Sampel | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Sampel | null>(null);
  const [created, setCreated] = useState<Sampel | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const photoTarget = useRef<Sampel | null>(null);

  useSearchTarget("/produksi/rencana", ({ tab: next, open: id, create }) => {
    if (next === "perlu") setTab(next);
    if (id) setScreen({ kind: "detail", id });
    if (create) setScreen({ kind: "new" });
  });

  const newestByKode = useMemo(() => {
    const map: Record<string, ProduksiBatch> = {};
    for (const b of batches) {
      const kept = map[b.kode_produk];
      if (!kept || (b.created_at ?? "") > (kept.created_at ?? "")) map[b.kode_produk] = b;
    }
    return map;
  }, [batches]);
  const lastSizes = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(newestByKode).map(([k, b]) => [k, (b.sizes ?? []).map((s) => s.size)]),
      ),
    [newestByKode],
  );

  const current =
    "id" in screen ? ([...sampels, created].find((s) => s?.id === screen.id) ?? null) : null;
  const goList = () => setScreen({ kind: "list" });
  const open = (s: Sampel) => setScreen({ kind: "detail", id: s.id });

  async function handleStep(key: NextStepKey, s: Sampel) {
    if (key === "nilai" || key === "potong") open(s);
    else if (key === "mulai") await actions.start(s);
    else if (key === "siap") await actions.readyToCut(s);
    else {
      photoTarget.current = s;
      fileRef.current?.click();
    }
  }

  async function handleSampelPhotos(files: File[]) {
    const s = photoTarget.current;
    if (s && files.length > 0 && (await actions.sampelDone(s, files))) open(s);
  }

  async function handleDecide(s: Sampel, decision: Decision) {
    if ((await actions.decide(s, decision)) && decision.choice !== "approve") goList();
  }

  async function handleCreate(plan: NewPlan) {
    const row = await actions.create(plan);
    if (!row) return;
    setCreated(row);
    setScreen({ kind: plan.repeat ? "wo" : "detail", id: row.id });
  }

  const found = searchPlans(sampels, search);
  const archived = found.filter((s) => stageOf(s) === null);
  const goNew = () => setScreen({ kind: "new" });
  const listProps = {
    onOpen: open,
    onStep: (key: NextStepKey, s: Sampel) => void handleStep(key, s),
  };

  return (
    <ProduksiLayout
      headerAction={
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            aria-label="+ Rencana"
            className="max-[419px]:w-11 max-[419px]:!px-0"
            onClick={goNew}
          >
            +<span className="max-[419px]:hidden">Rencana</span>
          </Button>
          <OverflowMenu
            items={[
              {
                key: "arsip",
                label: "Lihat yang ditolak",
                onClick: () => setScreen({ kind: "archive" }),
              },
            ]}
          />
        </div>
      }
    >
      <div className="space-y-4">
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari kode, bahan, atau rencana"
        />
        {loading ? (
          <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
        ) : sampels.length === 0 ? (
          <EmptyState
            message="Belum ada rencana."
            action={{ label: "+ Rencana", onClick: goNew }}
          />
        ) : (
          <PlanLists
            plans={found}
            tab={tab}
            onTab={setTab}
            busyId={busyId}
            onNew={goNew}
            {...listProps}
          />
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        aria-label="Foto sampel jadi"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void handleSampelPhotos(files);
        }}
      />

      {screen.kind === "new" && (
        <NewPlanScreen
          products={products}
          sampels={sampels}
          lastSizes={lastSizes}
          saving={busyId === "new"}
          onSave={(plan) => void handleCreate(plan)}
          onClose={goList}
        />
      )}
      {screen.kind === "archive" && (
        <PlanScreen title="Ditolak" onBack={goList}>
          {archived.length === 0 ? (
            <EmptyState message="Belum ada yang ditolak." />
          ) : (
            <div className="space-y-2 max-w-2xl lg:max-w-none lg:space-y-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(330px,1fr))] lg:gap-2 lg:items-start">
              {archived.map((s) => (
                <PlanCard key={s.id} sampel={s} {...listProps} />
              ))}
            </div>
          )}
        </PlanScreen>
      )}
      {screen.kind === "detail" && current && (
        <PlanDetail
          key={current.id}
          sampel={current}
          products={products}
          lastBatch={newestByKode[current.repeat_dari_kode ?? current.kode_produk ?? ""] ?? null}
          busy={busyId === current.id}
          menu={buildPlanMenu(current, actions, {
            onEdit: (s) => setScreen({ kind: "edit", id: s.id }),
            onHistory: setHistoryTarget,
            onDelete: setDeleteTarget,
          })}
          onBack={goList}
          onStep={listProps.onStep}
          onDecide={(s, d) => void handleDecide(s, d)}
          onCut={(s, input) => void actions.cut(s, input).then((ok) => ok && goList())}
          onOpenWo={(s) => setScreen({ kind: "wo", id: s.id })}
        />
      )}
      {screen.kind === "edit" && current && (
        <EditPlanScreen
          key={current.id}
          sampel={current}
          saving={busyId === current.id}
          onSave={(edit) => void actions.edit(current, edit).then((ok) => ok && open(current))}
          onClose={() => open(current)}
        />
      )}
      {screen.kind === "wo" && current && (
        <WorkOrderEditor key={current.id} sampel={current} onClose={() => open(current)} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus rencana?"
        message={`${deleteTarget ? planTitle(deleteTarget) : ""} hilang dan nggak bisa dibalikin.`}
        confirmLabel="Hapus"
        danger
        loading={!!deleteTarget && busyId === deleteTarget.id}
        onConfirm={() => {
          const s = deleteTarget;
          if (!s) return;
          void actions.remove(s).then((ok) => {
            setDeleteTarget(null);
            if (ok) goList();
          });
        }}
        onCancel={() => setDeleteTarget(null)}
      />
      {historyTarget && (
        <RiwayatModal sampel={historyTarget} onClose={() => setHistoryTarget(null)} />
      )}
    </ProduksiLayout>
  );
}
