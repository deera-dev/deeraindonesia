import { Button, EmptyState, Tabs } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import type { Sampel } from "../schema";
import { needsAction, STAGES, type StageKey, sortPlans, stageOf } from "../utils";
import PlanCard, { type PlanCardProps } from "./PlanCard";

const DONE_LIMIT = 10;
const WIDE = "(min-width: 1024px)";

type CardHandlers = Pick<PlanCardProps, "onOpen" | "onStep">;
type ListTab = "perlu" | StageKey;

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
  limited,
  stacked,
  busyId,
  ...handlers
}: CardHandlers & {
  list: Sampel[];
  limited?: boolean;
  stacked?: boolean;
  busyId: string | null;
}) {
  const [all, setAll] = useState(false);
  const shown = limited && !all ? list.slice(0, DONE_LIMIT) : list;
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
  busyId,
  onNew,
  ...handlers
}: CardHandlers & { plans: Sampel[]; busyId: string | null; onNew: () => void }) {
  const wide = useWide();
  const [tab, setTab] = useState<ListTab>("perlu");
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
              <Cards
                list={list}
                stacked
                limited={st.key === "potong"}
                busyId={busyId}
                {...handlers}
              />
            </section>
          );
        })}
      </div>
    );
  }

  const active = sortPlans(plans.filter((s) => needsAction(s)));
  const list = tab === "perlu" ? active : inStage(tab);
  return (
    <>
      <div className="-mx-4">
        <Tabs<ListTab>
          label="Tahap"
          value={tab}
          onChange={setTab}
          tabs={[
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
          message={tab === "perlu" ? "Nggak ada yang nunggu kamu." : "Belum ada di tahap ini."}
          action={{ label: "+ Rencana", onClick: onNew }}
        />
      ) : (
        <Cards key={tab} list={list} limited={tab === "potong"} busyId={busyId} {...handlers} />
      )}
    </>
  );
}
