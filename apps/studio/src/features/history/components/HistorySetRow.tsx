import { PhotoTile } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import {
  coverImage,
  displayLabel,
  formatShortDate,
  type GenerationSet,
  type SetTab,
  setTodo,
} from "../hooks";

export function HistorySetRow({ set, tab }: { set: GenerationSet; tab?: SetTab }) {
  return (
    <Link
      to="/hasil-foto/$setId"
      params={{ setId: set.id }}
      search={tab ? { bagian: tab } : {}}
      className="block min-w-0 rounded-[18px] transition-transform active:scale-[0.98]"
    >
      <PhotoTile
        photo={coverImage(set)}
        title={displayLabel(set)}
        label={set.ai_generations.length === 0 ? "Belum ada foto" : setTodo(set)}
        meta={
          set.published_at
            ? `Terpasang ${formatShortDate(set.published_at)}`
            : `Dibuat ${formatShortDate(set.created_at)}`
        }
        width={400}
      />
    </Link>
  );
}
