export interface BlastTargetContact {
  id: string;
  nama: string;
  no_hp?: string | null;
  daerah?: string | null;
  status_approach?: string | null;
}

export default function BlastTargetRow({
  contact: c,
  isToko,
  selected,
  onToggle,
}: {
  contact: BlastTargetContact;
  isToko: boolean;
  selected: boolean;
  onToggle: () => void;
}) {
  const sudah = c.status_approach === "sudah";
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition lg:rounded-[22px] ${
        selected
          ? "bg-aurum-accent/10"
          : "hover:bg-aurum-bg lg:bg-aurum-surface lg:hover:bg-aurum-surface-raised"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex-shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center text-xs font-bold ${
          selected
            ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
            : "border-aurum-border text-transparent"
        }`}
      >
        ✓
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-body text-base font-semibold text-aurum-text truncate">
          {c.nama}
        </span>
        <span className="block text-sm text-aurum-text-muted truncate">
          {c.no_hp || "Belum ada no HP"}
          {isToko && c.daerah ? ` · ${c.daerah}` : ""}
        </span>
      </span>
      {isToko && (
        <span
          className={`flex-shrink-0 text-sm font-body px-2 py-0.5 rounded-full border ${
            sudah
              ? "border-aurum-success text-aurum-success bg-aurum-success-soft"
              : "border-aurum-border text-aurum-text-muted"
          }`}
        >
          {sudah ? "Sudah didatangi" : "Belum didatangi"}
        </span>
      )}
    </button>
  );
}
