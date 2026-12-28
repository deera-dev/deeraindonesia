import {
  Button,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  Modal,
  type TabItem,
  Tabs,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type ComponentType, type ReactNode, useState } from "react";
import ProduksiLayoutRaw from "../../../shared/components/ProduksiLayout";
import { BatchForm, type BatchPrefill } from "../../produksi-record";
import {
  useApproveRepeat,
  useCreatePlanning,
  useDeleteSampel,
  useMarkSampelDibuat,
  useMundurStep,
  useReorderPlanning,
  useSampels,
  useSaveBatchDecisions,
  useSetWoSelesai,
  useUpdatePlanning,
  useUpdateSampel,
} from "../hooks";
import type {
  BahanItemFoto,
  Decision,
  DecisionsMap,
  PlanningEntry,
  Sampel,
  SampelMap,
} from "../schema";
import {
  buildReorderUpdates,
  distinctBahan,
  filterByBahan,
  filterRencanaTab,
  groupSampelTab,
  nextPlanningUrutan,
  type ProductLike,
  type RencanaTab,
  repeatCandidates,
  repeatFotoFor,
  sortPlanningQueue,
  sortWithPinnedFirst,
} from "../utils";
import FormModal from "./FormModal";
import PlanningForm from "./PlanningForm";
import PlanningQueueList from "./PlanningQueueList";
import RepeatApproveModal from "./RepeatApproveModal";
import ReviewSampelModal from "./ReviewSampelModal";
import RiwayatModal from "./RiwayatModal";
import SampelCard, { type SampelCardHandlers } from "./SampelCard";
import SampelDetailModal from "./SampelDetailModal";
import type { SampelFormData } from "./SampelForm";
import SampelForm from "./SampelForm";
import WorkOrderModal from "./WorkOrderModal";

const ProduksiLayout = ProduksiLayoutRaw as unknown as ComponentType<{
  headerAction?: ReactNode;
  children: ReactNode;
}>;

type SampelWithBatch = Sampel & { batch_id?: string | null };

export default function ProduksiSampelPage() {
  const { sampels, loading } = useSampels();
  const updateSampel = useUpdateSampel();
  const createPlanning = useCreatePlanning();
  const reorderPlanning = useReorderPlanning();
  const markSampelDibuat = useMarkSampelDibuat();
  const mundurStep = useMundurStep();
  const [jadiTarget, setJadiTarget] = useState<Sampel | null>(null);
  const approveRepeat = useApproveRepeat();
  const setWoSelesai = useSetWoSelesai();
  const updatePlanning = useUpdatePlanning();
  const [editPlanTarget, setEditPlanTarget] = useState<Sampel | null>(null);
  const { products: rawProducts } = useProducts();
  const products = (rawProducts ?? []) as unknown as ProductLike[];
  const saveBatchDecisions = useSaveBatchDecisions();
  const deleteSampelFn = useDeleteSampel();

  const [tab, setTab] = useState<RencanaTab>("sampel");
  const [search, setSearch] = useState("");
  const [bahanSheet, setBahanSheet] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [newMode, setNewMode] = useState<"pilih" | "baru" | "ulang" | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Sampel | null>(null);
  const [bahanFilter, setBahanFilter] = useState("");
  const [repeatTarget, setRepeatTarget] = useState<Sampel | null>(null);
  const [reviewBatch, setReviewBatch] = useState<Sampel[] | null>(null);
  const [decisions, setDecisions] = useState<DecisionsMap>({});
  const [deleteTarget, setDeleteTarget] = useState<Sampel | null>(null);
  const [saving, setSaving] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<Sampel | null>(null);
  const [workOrderTarget, setWorkOrderTarget] = useState<Sampel | null>(null);
  const [potongTarget, setPotongTarget] = useState<Sampel | null>(null);
  useBackButtonClose(!!deleteTarget, () => !saving && setDeleteTarget(null));

  useSearchTarget("/produksi/rencana", ({ open, create }) => {
    if (open) setDetailId(open);
    if (create) setNewMode("pilih");
  });

  async function handleSave(data: SampelFormData, urls: string[]) {
    setSaving(true);
    try {
      await updateSampel({
        id: editTarget!.id,
        nomor: editTarget!.nomor,
        nama: data.nama,
        tanggal: data.tanggal,
        foto: urls,
      });
      toast.success("Sampel diperbarui");
      setShowForm(false);
      setEditTarget(null);
    } catch (err) {
      toast.error(friendlyError("menyimpan sampel", err));
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePlanning(
    entry: PlanningEntry,
    bahanFotoUrl: string | null,
    modelFotoUrls: string[],
    bahanItems: BahanItemFoto[],
  ) {
    setSaving(true);
    try {
      const created = await createPlanning(
        entry,
        bahanFotoUrl,
        modelFotoUrls,
        bahanItems,
        nextPlanningUrutan(sampels),
      );
      if (entry.repeat && created?.id) {
        const withRepeat = {
          ...created,
          repeat_dari_id: entry.repeat.id,
          repeat_dari_kode: entry.repeat.kode,
        };
        await approveRepeat({
          sampel: withRepeat,
          foto: repeatFotoFor(withRepeat, products),
          catatan: null,
        });
        toast.success("Produksi ulang siap dipotong");
        setTab("siap");
      } else {
        toast.success("Rencana dibuat");
        setTab("sampel");
      }
      setNewMode(null);
    } catch (err) {
      toast.error(friendlyError("menyimpan rencana", err));
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdatePlanning(
    entry: PlanningEntry,
    _bahanFoto: string | null,
    modelFotoUrls: string[],
    bahanItems: BahanItemFoto[],
  ) {
    setSaving(true);
    try {
      await updatePlanning({
        id: editPlanTarget!.id,
        nomor: editPlanTarget!.nomor,
        nama: entry.nama,
        tanggal: entry.tanggal,
        modelFotoUrls,
        bahanItems,
      });
      toast.success("Rencana diperbarui");
      setEditPlanTarget(null);
    } catch (err) {
      toast.error(friendlyError("menyimpan perubahan rencana", err));
    } finally {
      setSaving(false);
    }
  }

  async function handleReorderPlanning(orderedIds: string[]) {
    try {
      let finalIds = orderedIds;
      if (bahanFilter) {
        const shown = new Set(orderedIds);
        let k = 0;
        finalIds = sortPlanningQueue(sampels).map((sp) =>
          shown.has(sp.id) ? (orderedIds[k++] as string) : sp.id,
        );
      }
      await reorderPlanning(buildReorderUpdates(finalIds));
    } catch (err) {
      toast.error(friendlyError("menyimpan urutan", err));
    }
  }

  async function handleMundur(sampel: Sampel) {
    try {
      const step = await mundurStep(sampel);
      if (step) toast.success("Dikembalikan ke tahap sebelumnya");
    } catch (err) {
      toast.error(friendlyError("mengembalikan ke tahap sebelumnya", err));
    }
  }

  async function handleSampelJadi(data: SampelFormData, urls: string[]) {
    setSaving(true);
    try {
      await markSampelDibuat({
        id: jadiTarget!.id,
        nomor: jadiTarget!.nomor,
        nama: data.nama ?? jadiTarget!.nama,
        foto: urls,
      });
      toast.success("Sampel jadi, tinggal dinilai");
      setJadiTarget(null);
    } catch (err) {
      toast.error(friendlyError("menyimpan sampel jadi", err));
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveRepeat(catatan: string) {
    if (!repeatTarget) return;
    setSaving(true);
    try {
      await approveRepeat({
        sampel: repeatTarget,
        foto: repeatFotoFor(repeatTarget, products),
        catatan: catatan || null,
      });
      toast.success("Produksi ulang siap dipotong");
      setRepeatTarget(null);
    } catch (err) {
      toast.error(friendlyError("menyetujui produksi ulang", err));
    } finally {
      setSaving(false);
    }
  }

  function handleReviewClick(sampel: SampelWithBatch) {
    const batch =
      sampel.status === "draft" && sampel.batch_id
        ? (sampels as SampelWithBatch[]).filter(
            (s) => s.batch_id === sampel.batch_id && s.status === "draft",
          )
        : [sampel];
    setReviewBatch(batch);
    const dec: DecisionsMap = {};
    batch.forEach((s) => {
      dec[s.id] = { choice: null, catatan: "", alasan: "" };
    });
    setDecisions(dec);
  }

  function handleDecision(sampelId: string, dec: Decision) {
    setDecisions((prev) => ({ ...prev, [sampelId]: dec }));
  }

  async function handleBatchSave(decs: DecisionsMap) {
    const toProcess = Object.entries(decs).filter(([, d]) => d.choice !== null);

    if (toProcess.length === 0) {
      toast.error("Pilih salah satu keputusan dulu");
      return;
    }
    const emptyAlasan = toProcess.some(
      ([, d]) => d.choice === "reject" && !(d.alasan ?? "").trim(),
    );
    if (emptyAlasan) {
      toast.error("Isi alasan penolakan yang masih kosong");
      return;
    }

    setSaving(true);
    try {
      const sampelMap: SampelMap = {};
      reviewBatch!.forEach((s) => {
        sampelMap[s.id] = s;
      });

      await saveBatchDecisions(decs, sampelMap);

      const approved = toProcess.filter(([, d]) => d.choice === "approve").length;
      const ditahan = toProcess.filter(([, d]) => d.choice === "ditahan").length;
      const rejected = toProcess.filter(([, d]) => d.choice === "reject").length;
      const parts: string[] = [];
      if (approved) parts.push(`${approved} disetujui`);
      if (ditahan) parts.push(`${ditahan} ditahan`);
      if (rejected) parts.push(`${rejected} ditolak`);
      toast.success(parts.join(" · "));

      setReviewBatch(null);
      setDecisions({});
    } catch (err) {
      toast.error(friendlyError("menyimpan keputusan", err));
    } finally {
      setSaving(false);
    }
  }

  async function handleWoSelesai(sampel: Sampel, selesai: boolean) {
    try {
      await setWoSelesai(sampel, selesai);
      toast.success(selesai ? "Selesai, pindah ke tab Selesai" : "Dikembalikan ke Siap Potong");
    } catch (err) {
      toast.error(friendlyError("menyimpan status Work Order", err));
    }
  }

  function potongPrefill(sp: Sampel): BatchPrefill {
    const kode = sp.repeat_dari_kode ?? sp.kode_produk ?? null;
    const product = kode
      ? (products as Array<ProductLike & { warna?: string[] | null }>).find((p) => p.kode === kode)
      : undefined;
    return {
      sampelId: sp.id,
      kode,
      kodeBahan: sp.bahan_items?.find((b) => b?.kode_bahan)?.kode_bahan ?? null,
      nama: product?.nama || sp.nama,
      sizes: sp.wo_sizes ?? [],
      warna: product?.warna ?? [],
    };
  }

  async function handleBatchSaved() {
    const sp = potongTarget;
    setPotongTarget(null);
    if (!sp) return;
    try {
      await setWoSelesai(sp, true);
      setTab("selesai");
    } catch (err) {
      toast.error(friendlyError("menandai sudah dipotong", err));
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await deleteSampelFn(deleteTarget!.id);
      setDeleteTarget(null);
      toast.success("Sampel dihapus");
    } catch (err) {
      toast.error(friendlyError("menghapus sampel", err));
    } finally {
      setSaving(false);
    }
  }

  const bySearch = (list: Sampel[]) => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((s) =>
      [s.nama, s.nomor, s.repeat_dari_kode].some((v) => (v ?? "").toLowerCase().includes(q)),
    );
  };
  const tabList = (t: RencanaTab) =>
    filterByBahan(bySearch(filterRencanaTab(sampels, t)), bahanFilter);
  const tabs: TabItem<RencanaTab>[] = [
    { value: "sampel", label: "Sampel", count: filterRencanaTab(sampels, "sampel").length },
    { value: "siap", label: "Potong", count: filterRencanaTab(sampels, "siap").length },
    { value: "selesai", label: "Selesai" },
    { value: "ditahan", label: "Ditahan", count: filterRencanaTab(sampels, "ditahan").length },
    { value: "rejected", label: "Ditolak" },
  ];
  const list = tabList(tab);
  const groups = tab === "sampel" ? groupSampelTab(list) : null;
  const bahanOptions = distinctBahan(filterRencanaTab(sampels, tab));
  const historySampel = historyTarget
    ? (sampels.find((s) => s.id === historyTarget.id) ?? historyTarget)
    : null;
  const detail = detailId ? (sampels.find((s) => s.id === detailId) ?? null) : null;
  const handlers: SampelCardHandlers = {
    onOpen: (s) => setDetailId(s.id),
    onEdit: (sp) => {
      setEditTarget(sp);
      setShowForm(true);
    },
    onEditPlan: setEditPlanTarget,
    onReview: handleReviewClick,
    onDelete: setDeleteTarget,
    onWoSampel: setWorkOrderTarget,
    onSampelJadi: setJadiTarget,
    onMundur: handleMundur,
    onApproveRepeat: setRepeatTarget,
    onOpenRiwayat: setHistoryTarget,
    onWorkOrder: setWorkOrderTarget,
    onWoSelesai: handleWoSelesai,
    onPotong: setPotongTarget,
  };
  const section = (label: string, items: Sampel[]) =>
    items.length > 0 && (
      <div className="space-y-2">
        <p className="font-body text-xs font-bold text-aurum-text-muted px-1">
          {label} · {items.length}
        </p>
        <div className="space-y-2 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-2">
          {items.map((s) => (
            <SampelCard key={s.id} sampel={s} {...handlers} />
          ))}
        </div>
      </div>
    );

  return (
    <ProduksiLayout headerAction={<Button onClick={() => setNewMode("pilih")}>+ Rencana</Button>}>
      <Tabs tabs={tabs} value={tab} onChange={setTab} label="Tahap rencana" />
      <div className="px-4 pb-24 space-y-4">
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari nama atau kode"
          onOpenFilter={
            bahanOptions.length > 0 || bahanFilter ? () => setBahanSheet(true) : undefined
          }
          activeFilters={bahanFilter ? [{ key: "bahan", label: bahanFilter }] : []}
          onRemoveFilter={() => setBahanFilter("")}
          onClearFilters={() => setBahanFilter("")}
        />
        {loading ? (
          <p className="font-body text-sm text-aurum-text-muted text-center py-10">Memuat...</p>
        ) : list.length === 0 ? (
          <EmptyState
            message={tab === "sampel" ? "Belum ada rencana." : "Belum ada di tahap ini."}
            action={
              tab === "sampel"
                ? { label: "+ Rencana", onClick: () => setNewMode("pilih") }
                : undefined
            }
          />
        ) : groups ? (
          <>
            {section("Perlu dinilai", groups.nilai)}
            {section("Sedang dibuat", groups.dibuat)}
            {groups.rencana.length > 0 && (
              <div className="space-y-2">
                <p className="font-body text-xs font-bold text-aurum-text-muted px-1">
                  Rencana · {groups.rencana.length}
                </p>
                <PlanningQueueList
                  items={groups.rencana}
                  onReorder={handleReorderPlanning}
                  {...handlers}
                />
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-2">
            {sortWithPinnedFirst(list).map((s) => (
              <SampelCard key={s.id} sampel={s} {...handlers} />
            ))}
          </div>
        )}
      </div>

      <Modal open={newMode === "pilih"} title="Rencana baru" onClose={() => setNewMode(null)}>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setNewMode("baru")}
            className="w-full text-left rounded-[18px] bg-aurum-surface-raised p-4"
          >
            <span className="block font-body font-bold text-aurum-text">Model Baru</span>
            <span className="block font-body text-sm text-aurum-text-muted">Buat sampel dulu</span>
          </button>
          <button
            type="button"
            onClick={() => setNewMode("ulang")}
            className="w-full text-left rounded-[18px] bg-aurum-lime text-aurum-on-tile p-4"
          >
            <span className="block font-body font-bold">Produksi Ulang</span>
            <span className="block font-body text-sm">Pilih produk, langsung siap potong</span>
          </button>
        </div>
      </Modal>

      <Modal open={bahanSheet} title="Filter bahan" onClose={() => setBahanSheet(false)}>
        <div className="space-y-1">
          {["", ...bahanOptions].map((b) => (
            <button
              key={b || "semua"}
              type="button"
              onClick={() => {
                setBahanFilter(b);
                setBahanSheet(false);
              }}
              aria-pressed={bahanFilter === b}
              className={`w-full text-left rounded-xl px-4 py-3 font-body text-sm ${
                bahanFilter === b ? "bg-aurum-accent text-aurum-on-accent" : "text-aurum-text"
              }`}
            >
              {b || "Semua bahan"}
            </button>
          ))}
        </div>
      </Modal>

      {detail && (
        <SampelDetailModal sampel={detail} onClose={() => setDetailId(null)} {...handlers} />
      )}

      {showForm && (
        <FormModal
          title="Edit Sampel"
          onClose={() => {
            setShowForm(false);
            setEditTarget(null);
          }}
        >
          <SampelForm
            initial={editTarget}
            onSave={handleSave}
            onCancel={() => {
              setShowForm(false);
              setEditTarget(null);
            }}
            saving={saving}
          />
        </FormModal>
      )}

      {jadiTarget && (
        <FormModal title="Sampel Jadi" onClose={() => setJadiTarget(null)}>
          <SampelForm
            initial={{ ...jadiTarget, foto: [] }}
            onSave={handleSampelJadi}
            onCancel={() => setJadiTarget(null)}
            saving={saving}
          />
        </FormModal>
      )}

      {(newMode === "baru" || newMode === "ulang") && (
        <FormModal
          title={newMode === "ulang" ? "Produksi Ulang" : "Model Baru"}
          onClose={() => setNewMode(null)}
        >
          <PlanningForm
            mode={newMode}
            onSave={handleSavePlanning}
            repeatOptions={repeatCandidates(products)}
            onCancel={() => setNewMode(null)}
            saving={saving}
          />
        </FormModal>
      )}

      {editPlanTarget && (
        <FormModal title="Edit Rencana" onClose={() => setEditPlanTarget(null)}>
          <PlanningForm
            initial={editPlanTarget}
            onSave={handleUpdatePlanning}
            onCancel={() => setEditPlanTarget(null)}
            saving={saving}
          />
        </FormModal>
      )}

      {repeatTarget && (
        <RepeatApproveModal
          sampel={repeatTarget}
          fotos={repeatFotoFor(repeatTarget, products)}
          onConfirm={handleApproveRepeat}
          onClose={() => setRepeatTarget(null)}
          saving={saving}
        />
      )}

      {reviewBatch && (
        <ReviewSampelModal
          batch={reviewBatch}
          decisions={decisions}
          onDecision={handleDecision}
          onSave={handleBatchSave}
          onClose={() => {
            setReviewBatch(null);
            setDecisions({});
          }}
          loading={saving}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Rencana"
        message={`Hapus ${deleteTarget?.nama ?? ""}? Tidak bisa dibatalkan.`}
        confirmLabel="Hapus"
        danger
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => !saving && setDeleteTarget(null)}
      />

      {historySampel && (
        <RiwayatModal sampel={historySampel} onClose={() => setHistoryTarget(null)} />
      )}

      {potongTarget && (
        <FormModal title="Mulai Potong" onClose={() => setPotongTarget(null)}>
          <div className="h-full overflow-y-auto">
            <BatchForm
              prefill={potongPrefill(potongTarget)}
              onSave={handleBatchSaved}
              onCancel={() => setPotongTarget(null)}
            />
          </div>
        </FormModal>
      )}

      {workOrderTarget && (
        <WorkOrderModal sampel={workOrderTarget} onClose={() => setWorkOrderTarget(null)} />
      )}
    </ProduksiLayout>
  );
}
