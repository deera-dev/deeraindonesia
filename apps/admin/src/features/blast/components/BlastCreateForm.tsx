import {
  Button,
  Fold,
  fieldInputClass,
  fieldLabelClass,
  StickyActions,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useRef, useState } from "react";
import { useCreateCampaignMutation } from "../hooks";
import type { BlastCampaign, CreateCampaignInput } from "../schema";
import { composeBlastMessage } from "../utils";
import BlastProductPicker from "./BlastProductPicker";
import type { BlastTargetSelection } from "./BlastTargetPicker";
import BlastTargetPicker from "./BlastTargetPicker";
import BlastTemplatePicker from "./BlastTemplatePicker";

export default function BlastCreateForm({
  onCreated,
}: {
  onCreated?: (campaign: BlastCampaign) => void;
}) {
  const { products = [] } = useProducts();
  const createMutation = useCreateCampaignMutation();

  // Room for a third column, so the product list needs no tap to open.
  const showProducts = useWideScreen(1536);
  const isWide = useWideScreen(TABLE_WIDTH);
  const [step, setStep] = useState(0);
  const [nama, setNama] = useState("");
  const [message, setMessage] = useState("");
  const [selectedKodes, setSelectedKodes] = useState<Set<string>>(() => new Set());
  const [selectedTargets, setSelectedTargets] = useState<Map<string, BlastTargetSelection>>(
    () => new Map(),
  );
  const [error, setError] = useState("");
  const autoNama = useRef("");

  function pickTemplate(pesan: string, templateNama: string) {
    setMessage(pesan);
    const suggested = `${templateNama} ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`;
    if (!nama.trim() || nama === autoNama.current) setNama(suggested);
    autoNama.current = suggested;
  }

  function toggleTarget(t: BlastTargetSelection) {
    setSelectedTargets((prev) => {
      const next = new Map(prev);
      if (next.has(t.key)) next.delete(t.key);
      else next.set(t.key, t);
      return next;
    });
  }

  function selectManyTargets(list: BlastTargetSelection[]) {
    setSelectedTargets((prev) => {
      const next = new Map(prev);
      list.forEach((t) => next.set(t.key, t));
      return next;
    });
  }

  function goToTarget() {
    if (!nama.trim()) {
      setError("Nama WA massal wajib diisi.");
      return;
    }
    if (!message.trim()) {
      setError("Pesan wajib diisi. Pilih template atau tulis sendiri.");
      return;
    }
    setError("");
    setStep(1);
  }

  async function handleSubmit() {
    if (selectedTargets.size === 0) {
      setError("Pilih minimal satu penerima.");
      return;
    }
    try {
      const finalMessage = composeBlastMessage(message);
      const campaign = await createMutation.mutateAsync({
        nama,
        productKodes: [...selectedKodes],
        message: finalMessage,
        targets: [...selectedTargets.values()] as unknown as CreateCampaignInput["targets"],
      });
      toast.success(`WA massal "${nama}" dibuat untuk ${selectedTargets.size} penerima.`);
      onCreated?.(campaign);
    } catch (err: unknown) {
      setError(friendlyError("membuat WA massal", err));
    }
  }

  return (
    <div>
      {step === 0 && (
        <div className="px-4 pt-2 pb-4 space-y-5 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] 2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,5fr)] lg:gap-6 lg:items-start">
          <BlastTemplatePicker onPick={pickTemplate} />

          <div className="space-y-5 2xl:contents">
            <div className="space-y-5">
              <div>
                <label htmlFor="blast-pesan" className={fieldLabelClass}>
                  Pesan
                </label>
                <textarea
                  id="blast-pesan"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={7}
                  placeholder={`Pilih template di ${isWide ? "kiri" : "atas"}, atau tulis pesan sendiri di sini`}
                  className={`${fieldInputClass} py-3 lg:min-h-[300px]`}
                />
                <p className="mt-1 text-sm text-aurum-text-muted">
                  Tulis <code>{"{{nama}}"}</code> di pesan supaya diganti nama tiap penerima.
                </p>
              </div>

              <div>
                <label htmlFor="blast-nama" className={fieldLabelClass}>
                  Nama di riwayat
                </label>
                <input
                  id="blast-nama"
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Mis. Perkenalan toko baru"
                  className={fieldInputClass}
                />
              </div>
            </div>

            <Fold
              defaultOpen={showProducts}
              title="Lampirkan produk"
              summary={selectedKodes.size > 0 ? `${selectedKodes.size} dipilih` : "Boleh kosong"}
            >
              <div className="h-72 2xl:h-[540px] -mx-4">
                <BlastProductPicker
                  products={products}
                  selectedKodes={selectedKodes}
                  onChange={setSelectedKodes}
                />
              </div>
            </Fold>
          </div>
        </div>
      )}

      {step === 1 && (
        <BlastTargetPicker
          selected={selectedTargets}
          onToggle={toggleTarget}
          onSelectMany={selectManyTargets}
        />
      )}

      {error && (
        <p
          role="alert"
          className="px-4 pb-2 lg:text-right text-sm font-semibold text-aurum-danger font-body"
        >
          {error}
        </p>
      )}
      {step === 0 ? (
        <StickyActions>
          <Button variant="highlight" onClick={goToTarget}>
            Lanjut Pilih Penerima
          </Button>
        </StickyActions>
      ) : (
        <StickyActions summary={nama} total={`${selectedTargets.size} penerima`}>
          <Button variant="outline" onClick={() => setStep(0)} disabled={createMutation.isPending}>
            Kembali
          </Button>
          <Button variant="highlight" onClick={handleSubmit} loading={createMutation.isPending}>
            Buat
          </Button>
        </StickyActions>
      )}
    </div>
  );
}
