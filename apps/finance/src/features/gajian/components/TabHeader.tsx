import { Button } from "@deera/shared/components/aurum";
export default function TabHeader({ title, onAdd }: { title: string; onAdd?: () => void }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-body text-xs tracking-[0.2em] uppercase text-aurum-text-muted">
        {title}
      </h3>
      {onAdd && (
        <Button variant="outline" size="sm" onClick={onAdd}>
          + Tambah
        </Button>
      )}
    </div>
  );
}
