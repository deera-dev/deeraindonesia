import { ConfirmDialog } from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type ComponentType, type ReactNode, useState } from "react";
import ProduksiLayoutRaw from "../../../shared/components/ProduksiLayout";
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
  filterByTab,
  fmtDate,
  nextPlanningUrutan,
  type ProductLike,
  repeatCandidates,
  repeatFotoFor,
  sortPlanningQueue,
  sortWithPinnedFirst,
} from "../utils";
import PlanningForm from "./PlanningForm";
import PlanningQueueList from "./PlanningQueueList";
import RepeatApproveModal from "./RepeatApproveModal";
import RiwayatModal from "./RiwayatModal";
import SampelCard from "./SampelCard";
import type { SampelFormData } from "./SampelForm";
import SampelForm from "./SampelForm";
import WorkOrderModal from "./WorkOrderModal";

const ProduksiLayout = ProduksiLayoutRaw as unknown as ComponentType<{
  headerAction?: ReactNode;
  children: ReactNode;
}>;

type SampelWithBatch = Sampel & { batch_id?: string | null };

function FormModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useBackButtonClose(true, onClose);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[92dvh] flex flex-col border-2 border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-aurum-border">
          <h2 className="font-body text-sm text-aurum-text">{title}</h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none transition"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-hidden">{children}</div>
      </div>
    </div>
  );
}

function DecisionCard({
  sampel,
  decision,
  onDecision,
}: {
  sampel: Sampel;
  decision: Decision;
  onDecision: (dec: Decision) => void;
}) {
  const fotos = sampel.foto ?? [];
  const inputCls =
    "w-full px-3 py-2 bg-aurum-surface border border-aurum-border text-sm font-body text-aurum-text placeholder:text-aurum-text-muted/70 focus:outline-none transition resize-none";

  return (
    <div
      className={`border-2 transition ${
        decision.choice === "approve"
          ? "border-aurum-success/40"
          : decision.choice === "reject"
            ? "border-aurum-danger/40"
            : decision.choice === "ditahan"
              ? "border-aurum-warning/40"
              : "border-aurum-border"
      }`}
    >
      <div className="flex items-start gap-3 p-3">
        {fotos[0] && (
          <div className="shrink-0 w-10 h-14 border border-aurum-border overflow-hidden">
            <img
              src={cldUrl(fotos[0], { width: 80, height: 112, crop: "fill" })}
              className="w-full h-full object-cover"
              alt=""
            />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-sm text-aurum-text leading-snug">{sampel.nama}</p>
            {decision.choice && (
              <button
                onClick={() => onDecision({ choice: null, catatan: "", alasan: "" })}
                className="shrink-0 text-[10px] text-aurum-text-muted hover:text-aurum-text font-body underline transition"
              >
                Ubah
              </button>
            )}
          </div>
          <p className="text-[10px] text-aurum-text-muted mt-0.5">
            {sampel.nomor} · {fmtDate(sampel.tanggal)}
          </p>
          {decision.choice === "approve" && (
            <p className="text-[10px] text-aurum-success mt-0.5">✓ Diterima</p>
          )}
          {decision.choice === "reject" && (
            <p className="text-[10px] text-aurum-danger mt-0.5">✗ Ditolak</p>
          )}
          {decision.choice === "ditahan" && (
            <p className="text-[10px] text-aurum-warning mt-0.5">⏸ Ditahan</p>
          )}
        </div>
      </div>

      {!decision.choice && (
        <div className="grid grid-cols-3 gap-2 px-3 pb-3">
          <button
            onClick={() => onDecision({ ...decision, choice: "approve" })}
            className="py-2.5 flex items-center justify-center gap-1 border border-aurum-success/40 text-aurum-success text-xs font-body hover:bg-aurum-success/10 transition"
          >
            ✓ Terima
          </button>
          <button
            onClick={() => onDecision({ ...decision, choice: "ditahan" })}
            className="py-2.5 flex items-center justify-center gap-1 border border-aurum-warning/40 text-aurum-warning text-xs font-body hover:bg-aurum-warning/10 transition"
          >
            ⏸ Tahan
          </button>
          <button
            onClick={() => onDecision({ ...decision, choice: "reject" })}
            className="py-2.5 flex items-center justify-center gap-1 border border-aurum-danger/40 text-aurum-danger text-xs font-body hover:bg-aurum-danger/10 transition"
          >
            ✗ Tolak
          </button>
        </div>
      )}

      {decision.choice === "approve" && (
        <div className="px-3 pb-3 space-y-1.5">
          <label className="font-body text-[10px] text-aurum-text-muted">Catatan Perubahan</label>
          <textarea
            rows={2}
            value={decision.catatan ?? ""}
            onChange={(e) => onDecision({ ...decision, catatan: e.target.value })}
            placeholder="Kosongkan jika sesuai referensi..."
            className={inputCls + " focus:border-aurum-accent"}
          />
        </div>
      )}

      {decision.choice === "reject" && (
        <div className="px-3 pb-3 space-y-1.5">
          <label className="font-body text-[10px] text-aurum-text-muted">Alasan Penolakan *</label>
          <textarea
            rows={2}
            value={decision.alasan ?? ""}
            onChange={(e) => onDecision({ ...decision, alasan: e.target.value })}
            placeholder="Tuliskan alasan..."
            className={inputCls + " focus:border-aurum-danger"}
          />
        </div>
      )}

      {decision.choice === "ditahan" && (
        <div className="px-3 pb-3 space-y-1.5">
          <label className="font-body text-[10px] text-aurum-text-muted">Catatan (opsional)</label>
          <textarea
            rows={2}
            value={decision.catatan ?? ""}
            onChange={(e) => onDecision({ ...decision, catatan: e.target.value })}
            placeholder="cth. tunggu konfirmasi bahan tambahan..."
            className={inputCls + " focus:border-aurum-warning"}
          />
        </div>
      )}
    </div>
  );
}

function BatchApprovalModal({
  batch,
  decisions,
  onDecision,
  onSave,
  onClose,
  loading,
}: {
  batch: Sampel[];
  decisions: DecisionsMap;
  onDecision: (sampelId: string, dec: Decision) => void;
  onSave: (decs: DecisionsMap) => void;
  onClose: () => void;
  loading: boolean;
}) {
  useBackButtonClose(true, onClose);
  const [sharing, setSharing] = useState(false);

  const decidedCount = Object.values(decisions).filter((d) => d.choice !== null).length;
  const rejectWithoutAlasan = Object.values(decisions).some(
    (d) => d.choice === "reject" && !(d.alasan ?? "").trim(),
  );

  async function handleShare() {
    setSharing(true);
    const text =
      `📋 Permintaan Approval Sampel\n\n` +
      batch
        .map((s, i) => `${i + 1}. *${s.nama}*\n   ${s.nomor} · ${fmtDate(s.tanggal)}`)
        .join("\n") +
      `\n\nMohon konfirmasi setiap sampel:\n` +
      `✅ Approve → lanjut proses pemotongan\n` +
      `❌ Tolak → dikembalikan dengan catatan`;

    try {
      const files: File[] = [];
      for (const s of batch) {
        if (s.foto?.[0]) {
          try {
            const resp = await fetch(cldUrl(s.foto[0], { width: 800 }));
            const blob = await resp.blob();
            const ext = blob.type.includes("png") ? "png" : "jpg";
            files.push(new File([blob], `sampel-${s.nomor}.${ext}`, { type: blob.type }));
          } catch {}
        }
      }

      if (files.length > 0 && navigator.canShare?.({ files })) {
        await navigator.share({ title: "Approval Sampel", text, files });
      } else if (navigator.share) {
        await navigator.share({ title: "Approval Sampel", text });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") toast.error(friendlyError("membagikan", err));
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[92dvh] flex flex-col border-2 border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-aurum-border">
          <div>
            <h2 className="font-body text-sm text-aurum-text">
              Review Sampel <span className="text-aurum-text-muted">({batch.length})</span>
            </h2>
            {decidedCount > 0 && (
              <p className="text-[10px] text-aurum-text-muted mt-0.5">
                {decidedCount}/{batch.length} diputuskan
              </p>
            )}
          </div>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text text-xl leading-none transition"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {batch.map((sampel) => (
            <DecisionCard
              key={sampel.id}
              sampel={sampel}
              decision={decisions[sampel.id] ?? { choice: null, catatan: "", alasan: "" }}
              onDecision={(dec) => onDecision(sampel.id, dec)}
            />
          ))}

          <button
            onClick={handleShare}
            disabled={sharing}
            className="w-full flex items-center justify-center gap-2 py-3 border-2 border-aurum-success/40 text-aurum-success text-sm font-body hover:bg-aurum-success/10 disabled:opacity-50 transition"
          >
            {sharing ? (
              <span className="text-xs">Menyiapkan foto...</span>
            ) : (
              <>
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                Bagikan untuk Approval
              </>
            )}
          </button>
        </div>

        <div className="shrink-0 px-4 py-4 border-t border-aurum-border space-y-2">
          {decidedCount < batch.length && decidedCount > 0 && (
            <p className="text-[10px] text-aurum-text-muted text-center font-body">
              {batch.length - decidedCount} sampel belum diputuskan · akan tetap menunggu
            </p>
          )}
          {rejectWithoutAlasan && (
            <p className="text-[10px] text-aurum-danger text-center font-body">
              ⚠ Isi alasan penolakan yang masih kosong
            </p>
          )}
          <button
            onClick={() => onSave(decisions)}
            disabled={loading}
            className="w-full py-3.5 bg-aurum-accent text-aurum-on-accent font-body text-sm hover:bg-aurum-accent-hover disabled:opacity-50 transition"
          >
            {loading
              ? "Menyimpan..."
              : decidedCount > 0
                ? `Simpan ${decidedCount} Keputusan`
                : "Pilih terima atau tolak dulu"}
          </button>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { key: "planning", label: "Rencana" },
  { key: "draft", label: "Sampel" },
  { key: "approved", label: "Work Order" },
  { key: "selesai", label: "Selesai" },
];
const OTHER_TABS = [
  { key: "ditahan", label: "Ditahan" },
  { key: "rejected", label: "Ditolak" },
];

export default function ProduksiSampelPage() {
  const { user } = useAuth();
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

  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [showPlanningForm, setShowPlanningForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Sampel | null>(null);
  const [bahanFilter, setBahanFilter] = useState("");
  const [repeatTarget, setRepeatTarget] = useState<Sampel | null>(null);
  const [reviewBatch, setReviewBatch] = useState<Sampel[] | null>(null);
  const [decisions, setDecisions] = useState<DecisionsMap>({});
  const [deleteTarget, setDeleteTarget] = useState<Sampel | null>(null);
  const [saving, setSaving] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<Sampel | null>(null);
  const [workOrderTarget, setWorkOrderTarget] = useState<Sampel | null>(null);
  useBackButtonClose(!!deleteTarget, () => !saving && setDeleteTarget(null));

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
      toast.success("Sampel diperbarui ✓");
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
      await createPlanning(
        entry,
        bahanFotoUrl,
        modelFotoUrls,
        bahanItems,
        nextPlanningUrutan(sampels),
      );
      toast.success("Planning dibuat ✓");
      setShowPlanningForm(false);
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
      toast.success("Planning diperbarui ✓");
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
      if (step) toast.success("Dikembalikan ke step sebelumnya ✓");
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
      toast.success("Sampel jadi ✓ — menunggu approval");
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
      toast.success("Produksi ulang disetujui ✓ — siap dibuatkan Work Order");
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

      await saveBatchDecisions(decs, sampelMap, user?.email);

      const approved = toProcess.filter(([, d]) => d.choice === "approve").length;
      const ditahan = toProcess.filter(([, d]) => d.choice === "ditahan").length;
      const rejected = toProcess.filter(([, d]) => d.choice === "reject").length;
      const parts: string[] = [];
      if (approved) parts.push(`${approved} disetujui`);
      if (ditahan) parts.push(`${ditahan} ditahan`);
      if (rejected) parts.push(`${rejected} ditolak`);
      toast.success(parts.join(" · ") + " ✓");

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
      toast.success(
        selesai ? "Work Order selesai ✓ — dipindah ke tab Selesai" : "Dikembalikan ke Disetujui",
      );
    } catch (err) {
      toast.error(friendlyError("menyimpan status Work Order", err));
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

  const tabItems = filterByTab(sampels, filter);
  const bahanOptions = distinctBahan(tabItems);
  const filteredRaw = filterByBahan(tabItems, bahanFilter);
  const isPlanningTab = filter === "planning";
  const planningQueue = isPlanningTab ? filterByBahan(sortPlanningQueue(sampels), bahanFilter) : [];
  const filtered = isPlanningTab ? filteredRaw : sortWithPinnedFirst(filteredRaw);

  const historySampel = historyTarget
    ? (sampels.find((s) => s.id === historyTarget.id) ?? historyTarget)
    : null;

  const addBtn = (
    <button
      onClick={() => setShowPlanningForm(true)}
      className="px-4 py-2 bg-aurum-accent text-aurum-on-accent text-xs font-body hover:bg-aurum-accent-hover transition"
    >
      + Planning
    </button>
  );

  return (
    <ProduksiLayout headerAction={addBtn}>
      {(() => {
        const activeIdx = STEPS.findIndex((s) => s.key === filter);
        const allOn = filter === "all";
        return (
          <div className="flex flex-col-reverse md:flex-row md:items-stretch mb-3 bg-aurum-surface border border-aurum-border rounded-2xl p-2 gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              aria-pressed={allOn}
              className={`md:w-36 flex md:flex-col items-center justify-center gap-1 px-3 py-2.5 rounded-xl border transition active:scale-[0.97] ${
                allOn
                  ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent shadow-sm"
                  : "bg-aurum-bg border-aurum-border text-aurum-text hover:border-aurum-accent"
              }`}
            >
              <span className="text-sm font-semibold">Semua</span>
              <span className="text-[11px] leading-none">
                {filterByTab(sampels, "all").length} sampel
              </span>
            </button>
            <ol className="flex-1 flex items-stretch gap-1" aria-label="Tahapan sampel">
              {STEPS.map((t, i) => {
                const count = filterByTab(sampels, t.key).length;
                const active = filter === t.key;
                const done = activeIdx > i;
                return (
                  <li key={t.key} className="flex-1 min-w-0 relative">
                    {i > 0 && (
                      <span
                        aria-hidden="true"
                        className={`absolute top-[26px] right-1/2 w-full h-0.5 ${activeIdx >= i ? "bg-aurum-accent" : "bg-aurum-border"}`}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setFilter(t.key)}
                      aria-current={active ? "step" : undefined}
                      className={`relative z-10 w-full flex flex-col items-center gap-1 px-1 py-2.5 rounded-xl transition active:scale-[0.97] ${
                        active
                          ? "bg-aurum-accent-soft ring-1 ring-aurum-accent"
                          : "hover:bg-aurum-surface-raised"
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition ${
                          active
                            ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent shadow-md"
                            : done
                              ? "bg-aurum-accent-soft border-aurum-accent text-aurum-accent"
                              : "bg-aurum-surface border-aurum-border text-aurum-text-muted"
                        }`}
                      >
                        {done ? "✓" : i + 1}
                      </span>
                      <span
                        className={`text-sm font-semibold leading-tight ${active ? "text-aurum-accent" : "text-aurum-text"}`}
                      >
                        {t.label}
                      </span>
                      <span
                        className={`text-[11px] leading-none ${active ? "text-aurum-accent" : "text-aurum-text-muted"}`}
                      >
                        {count} sampel
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })()}

      <div
        className="flex flex-wrap items-center gap-2 mb-3 empty:hidden"
        role="group"
        aria-label="Tampilan lain"
      >
        {OTHER_TABS.filter((t) => t.key === filter || filterByTab(sampels, t.key).length > 0).map(
          (t) => {
            const on = filter === t.key;
            const n = filterByTab(sampels, t.key).length;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                aria-pressed={on}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition active:scale-95 ${
                  on
                    ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent shadow-sm"
                    : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-accent hover:text-aurum-accent"
                }`}
              >
                <span>{t.label}</span>
                {n > 0 && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${on ? "bg-black/20" : "bg-aurum-surface-raised text-aurum-text-muted"}`}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          },
        )}
      </div>

      {(bahanOptions.length > 0 || bahanFilter) && (
        <div className="flex items-center gap-2 mb-3">
          <label htmlFor="filter-bahan" className="text-[10px] font-body text-aurum-text-muted">
            Bahan
          </label>
          <select
            id="filter-bahan"
            value={bahanFilter}
            onChange={(e) => setBahanFilter(e.target.value)}
            className="bg-aurum-surface border border-aurum-border px-2.5 py-1.5 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
          >
            <option value="">Semua bahan</option>
            {bahanOptions.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
            {bahanFilter && !bahanOptions.includes(bahanFilter) && (
              <option value={bahanFilter}>{bahanFilter}</option>
            )}
          </select>
          {bahanFilter && (
            <button
              type="button"
              onClick={() => setBahanFilter("")}
              className="text-[10px] font-body text-aurum-text-muted hover:text-aurum-danger underline"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-16">Memuat...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 space-y-2">
          <p className="text-sm text-aurum-text-muted">
            {filter === "all" ? "Belum ada sampel." : "Belum ada di tahap ini."}
          </p>
          {filter === "all" && (
            <button
              onClick={() => setShowPlanningForm(true)}
              className="text-xs text-aurum-accent hover:underline font-body"
            >
              Buat planning pertama
            </button>
          )}
        </div>
      ) : isPlanningTab ? (
        <PlanningQueueList
          items={planningQueue}
          onReorder={handleReorderPlanning}
          onEdit={(sp) => {
            setEditTarget(sp);
            setShowForm(true);
          }}
          onEditPlan={setEditPlanTarget}
          onReview={handleReviewClick}
          onDelete={setDeleteTarget}
          onWoSampel={setWorkOrderTarget}
          onSampelJadi={setJadiTarget}
          onApproveRepeat={setRepeatTarget}
          onOpenRiwayat={setHistoryTarget}
        />
      ) : (
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 lg:gap-3 lg:items-stretch">
          {filtered.map((s) => (
            <div key={s.id} className="lg:h-full [&>*]:lg:h-full">
              <SampelCard
                sampel={s}
                onEdit={(sp) => {
                  setEditTarget(sp);
                  setShowForm(true);
                }}
                onEditPlan={setEditPlanTarget}
                onReview={handleReviewClick}
                onDelete={setDeleteTarget}
                onWoSampel={setWorkOrderTarget}
                onSampelJadi={setJadiTarget}
                onMundur={handleMundur}
                onApproveRepeat={setRepeatTarget}
                onOpenRiwayat={setHistoryTarget}
                onWorkOrder={setWorkOrderTarget}
                onWoSelesai={handleWoSelesai}
              />
            </div>
          ))}
        </div>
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
        <FormModal title="Sampel Sudah Jadi" onClose={() => setJadiTarget(null)}>
          <SampelForm
            initial={{ ...jadiTarget, foto: [] }}
            onSave={handleSampelJadi}
            onCancel={() => setJadiTarget(null)}
            saving={saving}
          />
        </FormModal>
      )}

      {showPlanningForm && (
        <FormModal title="Planning Baru" onClose={() => setShowPlanningForm(false)}>
          <PlanningForm
            onSave={handleSavePlanning}
            repeatOptions={repeatCandidates(products)}
            onCancel={() => setShowPlanningForm(false)}
            saving={saving}
          />
        </FormModal>
      )}

      {editPlanTarget && (
        <FormModal title="Edit Planning" onClose={() => setEditPlanTarget(null)}>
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
        <BatchApprovalModal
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
        title="Hapus Sampel"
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

      {workOrderTarget && (
        <WorkOrderModal sampel={workOrderTarget} onClose={() => setWorkOrderTarget(null)} />
      )}
    </ProduksiLayout>
  );
}
