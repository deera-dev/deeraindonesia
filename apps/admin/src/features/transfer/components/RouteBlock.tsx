import { Button, ChoiceChips, fieldInputClass } from "@deera/shared/components/aurum";
import { TRANSFER_LOCATIONS } from "@deera/shared/lib/marketDay";
import { useState } from "react";
import type { TransferFormState } from "../useTransferForm";
import { locLabel } from "../utils";

const OTHER = "lokasi-lain";
const places = TRANSFER_LOCATIONS.map((l) => ({ value: l, label: locLabel(l) }));
const link =
  "min-h-11 font-body text-sm font-bold text-aurum-text underline underline-offset-4 whitespace-nowrap";
const warning =
  "px-3 py-2 rounded-2xl bg-aurum-warning-soft font-body text-sm font-semibold text-aurum-warning";

export default function RouteBlock({ form }: { form: TransferFormState }) {
  const { loc, toLoc, toName, useCustomToLoc, customToLocText, notes } = form;
  const [isEditing, setIsEditing] = useState(false);
  const [showsNotes, setShowsNotes] = useState(notes !== "");
  const isOpen = isEditing || !loc || !toName || form.isSameLoc;

  return (
    <section aria-label="Rute" className="space-y-2">
      {isOpen ? (
        <div className="space-y-3 pb-1 xl:space-y-0 xl:flex xl:flex-wrap xl:items-end xl:gap-x-10 xl:gap-y-3">
          <ChoiceChips
            label="Dari"
            options={places}
            value={[loc]}
            onToggle={(next) => form.requestFrom(next)}
          />
          <ChoiceChips
            label="Ke"
            options={[...places, { value: OTHER, label: "Lokasi lain" }]}
            value={[useCustomToLoc ? OTHER : toLoc]}
            onToggle={(next) => {
              if (next !== OTHER) {
                setIsEditing(false);
                form.requestTo(next);
              } else if (!useCustomToLoc) {
                setIsEditing(true);
                form.chooseOtherPlace();
              }
            }}
          />
          {useCustomToLoc && (
            <input
              type="text"
              value={customToLocText}
              onChange={(e) => {
                setIsEditing(true);
                form.setCustomToLocText(e.target.value);
              }}
              onKeyDown={(e) => e.key === "Enter" && setIsEditing(false)}
              aria-label="Nama lokasi tujuan"
              placeholder="Cth: Reseller Bandung"
              className={fieldInputClass}
              autoFocus
            />
          )}
          {isEditing && loc && toName && !form.isSameLoc && (
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              Selesai
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4">
          <span className="flex items-center gap-1 font-body text-base font-extrabold">
            {locLabel(loc)}
            {form.canSwap ? (
              <button
                type="button"
                onClick={form.swap}
                aria-label="Tukar lokasi asal dan tujuan"
                className="w-11 h-11 rounded-full text-lg text-aurum-text hover:bg-aurum-surface-raised"
              >
                ⇄
              </button>
            ) : (
              <span aria-label="ke">→</span>
            )}
            {locLabel(toName)}
          </span>
          <button type="button" onClick={() => setIsEditing(true)} className={link}>
            Ubah
          </button>
          {!showsNotes && (
            <button type="button" onClick={() => setShowsNotes(true)} className={link}>
              + Catatan
            </button>
          )}
        </div>
      )}
      {form.isSameLoc && <p className={warning}>Lokasi asal dan tujuan tidak boleh sama.</p>}
      {useCustomToLoc && toName && (
        <p className={warning}>
          Lokasi ini di luar sistem, jadi stoknya tidak bertambah di sana. Hanya stok di{" "}
          {locLabel(loc)} yang berkurang saat disetujui.
        </p>
      )}
      {showsNotes && (
        <input
          type="text"
          value={notes}
          onChange={(e) => form.setNotes(e.target.value)}
          aria-label="Catatan"
          placeholder="Catatan (opsional)"
          className={fieldInputClass}
        />
      )}
    </section>
  );
}
