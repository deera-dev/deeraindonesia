import { useState } from "react";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import { buildTokoWaHref, parseSosmed } from "../hooks";
import type { Trip, TripOpenRow } from "../schema";
import type { GroupedTripTokoItem } from "../utils";

const PRIO_CLS: Record<string, string> = {
  A: "bg-emerald-500/20 text-emerald-500 border-emerald-500/40",
  B: "bg-amber-500/20 text-amber-500 border-amber-500/40",
  C: "bg-aurum-surface-raised text-aurum-text-muted border-aurum-border",
};

function NoHpEditor({
  toko,
  onSave,
}: {
  toko: GroupedTripTokoItem;
  onSave: (tokoId: string, value: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(toko.no_hp ?? "");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(toko.toko_id, value);
      setEditing(false);
    } catch {
      setEditing(true);
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(toko.no_hp ?? "");
          setEditing(true);
        }}
        className="text-xs text-aurum-text-muted underline"
      >
        {toko.no_hp ? `☎ ${toko.no_hp} · ubah` : "+ Nomor toko"}
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-1.5 flex-wrap">
      <input
        type="tel"
        inputMode="tel"
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="08xxxxxxxxxx"
        aria-label={`Nomor ${toko.nama}`}
        className="w-36 bg-aurum-bg border border-aurum-border px-2 py-1 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
      />
      <button
        type="submit"
        disabled={saving}
        className="text-xs px-2 py-1 bg-aurum-accent text-aurum-on-accent disabled:opacity-50"
      >
        Simpan
      </button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        className="text-xs text-aurum-text-muted underline"
      >
        Batal
      </button>
    </form>
  );
}

export default function TripTokoRow({
  trip,
  toko: t,
  info,
  onToggle,
  onRemove,
  onSaveNoHp,
}: {
  trip: Pick<Trip, "id">;
  toko: GroupedTripTokoItem;
  info?: TripOpenRow | null;
  onToggle: () => void;
  onRemove: () => void;
  onSaveNoHp?: (tokoId: string, value: string) => Promise<void>;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-3">
      <button
        type="button"
        onClick={onToggle}
        aria-label="Tandai dikunjungi"
        className={`flex-shrink-0 w-7 h-7 border-2 flex items-center justify-center text-sm font-bold ${
          t.dikunjungi
            ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
            : "border-aurum-border text-transparent"
        }`}
      >
        ✓
      </button>
      <span className="flex-shrink-0 w-6 text-center text-xs font-bold text-aurum-text-muted tabular-nums">
        #{t.rank}
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p
            className={`text-sm font-medium ${t.dikunjungi ? "text-aurum-text-muted line-through" : "text-aurum-text"}`}
          >
            {t.nama}
          </p>
          {info ? (
            <span
              className="flex-shrink-0 text-xs px-1.5 py-0.5 bg-emerald-500/20 text-emerald-500 border border-emerald-500/40"
              title={info.produk?.length ? `Produk dilihat: ${info.produk.join(", ")}` : ""}
            >
              ✓ Dibuka{info.produk?.length ? ` · ${info.produk.length} produk` : ""}
            </span>
          ) : (
            <span className="flex-shrink-0 text-xs px-1.5 py-0.5 bg-aurum-surface-raised text-aurum-text-muted border border-aurum-border">
              Belum dibuka
            </span>
          )}
        </div>
        <SosmedLinks items={parseSosmed(t.media_sosial as string | null, t.nama)} children={null} />
        {t.skor != null && <p className="text-xs text-aurum-text-muted">Skor {t.skor}</p>}
        {onSaveNoHp && <NoHpEditor toko={t} onSave={onSaveNoHp} />}
        <a
          href={buildTokoWaHref(trip, t)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Bagikan katalog ke ${t.nama}`}
          className="block text-xs text-aurum-success underline"
        >
          {t.no_hp ? "Kirim katalog ke WA toko" : "Bagikan katalog"}
        </a>
      </div>
      {t.prioritas && (
        <span
          className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 border ${PRIO_CLS[t.prioritas] ?? PRIO_CLS.C}`}
          aria-label={`Prioritas ${t.prioritas}`}
        >
          {t.prioritas}
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Keluarkan ${t.nama} dari jadwal`}
        className="flex-shrink-0 text-aurum-text-muted hover:text-aurum-danger text-xl leading-none px-1"
      >
        ×
      </button>
    </div>
  );
}
