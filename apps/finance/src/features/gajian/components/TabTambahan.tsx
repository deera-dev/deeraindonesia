import { Button, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useEffect, useRef, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import { useRingkasanValues, useSaveGajianRequest } from "../hooks";
import type { GajianMinggu, TambahanItem } from "../schema";
import { BELI_GAS_AMOUNT, buildKasbonDeductionsPayload, cleanTambahan } from "../utils";
import RingkasanTotals from "./RingkasanTotals";

export default function TabTambahan({
  gajianId,
  gajian,
}: {
  gajianId: string;
  gajian: GajianMinggu;
}) {
  const v = useRingkasanValues(gajianId, gajian);
  const saveGajianRequest = useSaveGajianRequest();
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const {
    isFinal,
    kasbon,
    pettycashEnabled,
    setPettycashEnabled,
    pettycashTerpakai,
    loadingPettycashTerpakai,
    beliGasEnabled,
    setBeliGasEnabled,
    atkInput,
    setAtkInput,
    atkPrevJumlah,
    tambahan,
    setTambahan,
    kasbonDeds,
    setKasbonDeds,
    fullTambahan,
    pettycash,
    totalRequest,
    hasDraft,
    draftSnapshot,
    clearDraftIfUnchanged,
  } = v;

  const setTamb = (i: number, k: keyof TambahanItem, val: string) =>
    setTambahan((p) => p.map((it, idx) => (idx === i ? { ...it, [k]: val } : it)));

  const payload = {
    pettycash: Number(pettycash) || 0,
    tambahan: cleanTambahan(fullTambahan),
    kasbonDeductions: buildKasbonDeductionsPayload(kasbon, kasbonDeds),
    totalRequest,
  };
  const payloadKey = JSON.stringify(payload);
  const latest = useRef(payload);
  latest.current = payload;

  async function saveNow() {
    const snapshot = draftSnapshot();
    setSaveState("saving");
    try {
      await saveGajianRequest(gajianId, latest.current);
      clearDraftIfUnchanged(snapshot);
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      toast.error(errorText("Tambahan belum tersimpan.", err));
    }
  }

  useEffect(() => {
    if (!hasDraft || isFinal) return;
    const t = setTimeout(saveNow, 1200);
    return () => clearTimeout(t);
  }, [payloadKey, hasDraft, isFinal]);

  if (isFinal) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-aurum-text-muted">Sudah final, tidak bisa diubah.</p>
        <RingkasanTotals gajian={gajian} v={v} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_340px] lg:grid-cols-2 items-start">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Pettycash</label>
            <div className="flex items-center gap-2">
              <span className="font-body text-xs text-aurum-text-muted">Tambahkan?</span>
              <button
                type="button"
                role="switch"
                aria-checked={pettycashEnabled}
                onClick={() => setPettycashEnabled((p) => !p)}
                className={`w-10 h-6 rounded-full flex items-center transition-colors ${pettycashEnabled ? "bg-aurum-accent" : "bg-aurum-border"}`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${pettycashEnabled ? "translate-x-[18px]" : "translate-x-0.5"}`}
                />
              </button>
            </div>
          </div>
          {pettycashEnabled && (
            <div className="flex items-center justify-between bg-aurum-surface-raised border border-aurum-border px-3 py-2.5">
              <span className="font-body text-xs text-aurum-text-muted">Petty Cash</span>
              <span className="font-body tabular-nums text-sm font-semibold text-aurum-accent">
                {loadingPettycashTerpakai ? "..." : fmtRp(pettycashTerpakai)}
              </span>
            </div>
          )}
        </div>

        <label className="flex items-center justify-between bg-aurum-surface-raised border border-aurum-border px-3 py-2.5 cursor-pointer">
          <span className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={beliGasEnabled}
              onChange={(e) => setBeliGasEnabled(e.target.checked)}
              className="w-4 h-4 accent-aurum-accent"
            />
            <span className={labelCls + " mb-0"}>Beli Gas</span>
          </span>
          <span className="font-body tabular-nums text-sm font-semibold text-aurum-accent">
            {fmtRp(BELI_GAS_AMOUNT)}
          </span>
        </label>

        <div className="space-y-1">
          <label htmlFor="persiapan-atk-input" className={labelCls}>
            Persiapan ATK
          </label>
          <NumberField
            id="persiapan-atk-input"
            kind="money"
            min={0}
            value={atkInput}
            onChange={setAtkInput}
            placeholder={String(atkPrevJumlah || "0")}
            className={inputCls}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className={labelCls}>Tambahan Lain</label>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTambahan((p) => [...p, { label: "", jumlah: "" }])}
            >
              + Tambah
            </Button>
          </div>
          <div className="space-y-2">
            {tambahan.map((it, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text"
                  value={it.label}
                  onChange={(e) => setTamb(i, "label", e.target.value)}
                  placeholder="Keterangan"
                  className={inputCls + " min-w-0 flex-1"}
                />
                <NumberField
                  kind="money"
                  allowNegative
                  value={it.jumlah ?? ""}
                  onChange={(v) => setTamb(i, "jumlah", v)}
                  placeholder="Rp"
                  className={inputCls.replace("w-full", "w-28 shrink-0")}
                />
                <button
                  type="button"
                  onClick={() => setTambahan((p) => p.filter((_, idx) => idx !== i))}
                  className="shrink-0 text-aurum-danger text-sm px-1"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        {kasbon.length > 0 && (
          <div>
            <label className={labelCls}>Potongan Kasbon</label>
            <div className="space-y-2 mt-2">
              {kasbon.map((kb) => (
                <div key={kb.id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm text-aurum-text">{kb.karyawan?.nama ?? "—"}</p>
                    <p className="font-body text-[11px] text-aurum-text-muted/70">
                      Sisa: <span className="font-body tabular-nums">{fmtRp(kb.sisa)}</span>
                    </p>
                  </div>
                  <NumberField
                    kind="money"
                    min={0}
                    max={kb.sisa}
                    value={kasbonDeds[kb.id] ?? ""}
                    onChange={(v) => setKasbonDeds((p) => ({ ...p, [kb.id]: v }))}
                    placeholder="0"
                    className={inputCls.replace("w-full", "w-28 shrink-0")}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          data-testid="status-simpan"
          className="flex items-center justify-between gap-3 min-h-9"
        >
          <p className="font-body text-sm text-aurum-text-muted">
            {saveState === "saving" || (hasDraft && saveState !== "error")
              ? "Menyimpan..."
              : saveState === "error"
                ? "Belum tersimpan."
                : "Tersimpan otomatis."}
          </p>
          {saveState === "error" && (
            <Button variant="outline" size="sm" onClick={saveNow}>
              Coba Lagi
            </Button>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 xl:col-span-1 xl:sticky xl:top-20">
        <RingkasanTotals gajian={gajian} v={v} />
      </div>
    </div>
  );
}
