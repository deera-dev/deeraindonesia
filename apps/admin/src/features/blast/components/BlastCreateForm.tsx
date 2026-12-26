import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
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

  const [step, setStep] = useState(0);
  const [nama, setNama] = useState("");
  const [message, setMessage] = useState("");
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [selectedKodes, setSelectedKodes] = useState<Set<string>>(() => new Set());
  const [selectedTargets, setSelectedTargets] = useState<Map<string, BlastTargetSelection>>(
    () => new Map(),
  );
  const [error, setError] = useState("");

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
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="flex-1 overflow-hidden flex flex-col">
        {step === 0 && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold font-body text-aurum-text mb-1">
                Nama WA Massal
              </label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Mis. Perkenalan Toko ke Prospek Baru"
                className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
              />
            </div>

            <BlastTemplatePicker onPick={(pesan) => setMessage(pesan)} />

            <div>
              <label className="block text-sm font-semibold font-body text-aurum-text mb-1">
                Pesan (boleh diubah setelah memilih template)
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={8}
                placeholder="Pilih template di atas, atau tulis pesan sendiri di sini"
                className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition font-mono"
              />
              <p className="mt-1 text-sm text-aurum-text-muted">
                Tulis <code className="text-aurum-text-muted">{"{{nama}}"}</code> di pesan supaya
                otomatis diganti nama tiap penerima saat dikirim (mis. template "Konfirmasi Nomor
                WA").
              </p>
            </div>

            <div className="border border-aurum-border">
              <button
                type="button"
                onClick={() => setShowProductPicker((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2.5 text-left"
              >
                <span className="text-sm font-semibold font-body text-aurum-text">
                  + Lampirkan Produk (boleh kosong)
                  {selectedKodes.size > 0 ? ` · ${selectedKodes.size} dipilih` : ""}
                </span>
                <span className="text-aurum-text-muted text-xs">
                  {showProductPicker ? "▲" : "▼"}
                </span>
              </button>
              {showProductPicker && (
                <div className="h-64 border-t border-aurum-border">
                  <BlastProductPicker
                    products={products}
                    selectedKodes={selectedKodes}
                    onChange={setSelectedKodes}
                  />
                </div>
              )}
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
      </div>

      <div className="flex-shrink-0 border-t border-aurum-border p-4 space-y-2">
        {error && (
          <p role="alert" className="text-sm text-aurum-danger font-body">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          {step === 1 && (
            <button
              type="button"
              onClick={() => setStep(0)}
              disabled={createMutation.isPending}
              className="flex-1 py-3 font-body text-sm border-2 border-aurum-border text-aurum-text transition disabled:opacity-40"
            >
              Kembali
            </button>
          )}
          {step === 0 && (
            <button
              type="button"
              onClick={goToTarget}
              className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
            >
              Lanjut Pilih Penerima
            </button>
          )}
          {step === 1 && (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={createMutation.isPending}
              className="flex-1 py-3 font-body text-sm text-white bg-[#25D366] hover:bg-[#20bb5a] transition disabled:opacity-40"
            >
              {createMutation.isPending
                ? "Membuat..."
                : `Buat WA Massal (${selectedTargets.size} penerima)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
