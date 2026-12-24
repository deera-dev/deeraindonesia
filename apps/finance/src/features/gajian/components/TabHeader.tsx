export default function TabHeader({ title, onAdd }: { title: string; onAdd?: () => void }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-body text-xs tracking-[0.2em] uppercase text-aurum-text-muted">
        {title}
      </h3>
      {onAdd && (
        <button
          onClick={onAdd}
          className="font-body text-xs tracking-[0.15em] uppercase text-aurum-accent hover:text-aurum-accent transition"
        >
          + Tambah
        </button>
      )}
    </div>
  );
}
