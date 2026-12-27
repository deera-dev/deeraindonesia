import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { Decision, DecisionsMap, Sampel } from "../schema";
import { fmtDate } from "../utils";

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
            <p className="text-[10px] text-aurum-success mt-0.5">Diterima</p>
          )}
          {decision.choice === "reject" && (
            <p className="text-[10px] text-aurum-danger mt-0.5">Ditolak</p>
          )}
          {decision.choice === "ditahan" && (
            <p className="text-[10px] text-aurum-warning mt-0.5">Ditahan</p>
          )}
        </div>
      </div>

      {!decision.choice && (
        <div className="grid grid-cols-3 gap-2 px-3 pb-3">
          <button
            onClick={() => onDecision({ ...decision, choice: "approve" })}
            className="py-2.5 flex items-center justify-center gap-1 border border-aurum-success/40 text-aurum-success text-xs font-body hover:bg-aurum-success/10 transition"
          >
            Terima
          </button>
          <button
            onClick={() => onDecision({ ...decision, choice: "ditahan" })}
            className="py-2.5 flex items-center justify-center gap-1 border border-aurum-warning/40 text-aurum-warning text-xs font-body hover:bg-aurum-warning/10 transition"
          >
            Tahan
          </button>
          <button
            onClick={() => onDecision({ ...decision, choice: "reject" })}
            className="py-2.5 flex items-center justify-center gap-1 border border-aurum-danger/40 text-aurum-danger text-xs font-body hover:bg-aurum-danger/10 transition"
          >
            Tolak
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

export default function ReviewSampelModal({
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
      <div className="relative bg-aurum-surface w-full max-w-lg h-[92dvh] flex flex-col border border-aurum-border shadow-xl">
        <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-aurum-border">
          <div>
            <h2 className="font-body text-sm text-aurum-text">
              Nilai Sampel <span className="text-aurum-text-muted">({batch.length})</span>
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
              Isi alasan penolakan yang masih kosong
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
