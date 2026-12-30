import { Button, EmptyState, Tabs } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import type { Sampel } from "../schema";
import { needsAction, STAGES, type StageKey, sortPlans, stageOf } from "../utils";
import PlanCard, { type PlanCardProps } from "./PlanCard";

const DONE_LIMIT = 10;
const WIDE = "(min-width: 1024px)";

const EMPTY: Partial<Record<ListTab, string>> = {
  semua: "Nggak ada rencana di sini.",
  perlu: "Nggak ada yang nunggu kamu.",
};

type CardHandlers = Pick<PlanCardProps, "onOpen" | "onStep">;
export type ListTab = "semua" | "perlu" | StageKey;

export function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia?.(WIDE).matches ?? false);
  useEffect(() => {
    const query = window.matchMedia?.(WIDE);
    if (!query) return;
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

function Cards({
  list,
  stacked,
  busyId,
  ...handlers
}: CardHandlers & {
  list: Sampel[];
  stacked?: boolean;
  busyId: string | null;
}) {
  const [all, setAll] = useState(false);
  // Only cut plans wait behind the button: everything still to do stays in view.
  const older = all ? [] : list.filter((s) => stageOf(s) === "potong").slice(DONE_LIMIT);
  const shown = list.filter((s) => !older.includes(s));
  return (
    <div className="space-y-2">
      {shown.map((s) => (
        <PlanCard key={s.id} sampel={s} stacked={stacked} busy={busyId === s.id} {...handlers} />
      ))}
      {shown.length < list.length && (
        <Button variant="ghost" className="w-full" onClick={() => setAll(true)}>
          Tampilkan semua, {list.length}
        </Button>
      )}
    </div>
  );
}

export default function PlanLists({
  plans,
  tab,
  onTab,
  busyId,
  onNew,
  ...handlers
}: CardHandlers & {
  plans: Sampel[];
  tab: ListTab;
  onTab: (tab: ListTab) => void;
  busyId: string | null;
  onNew: () => void;
}) {
  const wide = useWide();
  const inStage = (key: StageKey) => sortPlans(plans.filter((s) => stageOf(s) === key));

  if (wide) {
    return (
      <div className="flex items-start gap-3">
        {STAGES.map((st) => {
          const list = inStage(st.key);
          return (
            <section key={st.key} aria-label={st.label} className="flex-1 min-w-0">
              <h2
                className={`flex justify-between px-4 py-2.5 mb-2 rounded-2xl font-body text-sm font-bold text-aurum-on-tile ${st.tile}`}
              >
                <span>{st.label}</span>
                <span className="tabular-nums">{list.length}</span>
              </h2>
              <Cards list={list} stacked busyId={busyId} {...handlers} />
            </section>
          );
        })}
      </div>
    );
  }

  const active = sortPlans(plans.filter((s) => needsAction(s)));
  const everything = sortPlans(plans.filter((s) => stageOf(s) !== null));
  const list = tab === "semua" ? everything : tab === "perlu" ? active : inStage(tab);
  return (
    <>
      <div className="-mx-4">
        <Tabs<ListTab>
          label="Tahap"
          value={tab}
          onChange={onTab}
          tabs={[
            { value: "semua", label: "Semua" },
            { value: "perlu", label: "Perlu dikerjain", count: active.length },
            ...STAGES.map((st) => ({
              value: st.key,
              label: st.label,
              count: st.key === "potong" ? undefined : inStage(st.key).length,
            })),
          ]}
        />
      </div>
      {list.length === 0 ? (
        <EmptyState
          message={EMPTY[tab] ?? "Belum ada di tahap ini."}
          action={{ label: "+ Rencana", onClick: onNew }}
        />
      ) : (
        <Cards key={tab} list={list} busyId={busyId} {...handlers} />
      )}
    </>
  );
}
