import { GroupLabel, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { useNavigate } from "@tanstack/react-router";
import { planFotos, planTitle, sortPlans, stageOf, useSampels } from "../../produksi-sampel/hooks";

const MAX_PLANS = 6;
const PLAN_PAGE = "/produksi/rencana";

/** Plans that are ready to cut. A tap opens the cutting form of that plan. */
export default function PlanStart() {
  const { sampels } = useSampels();
  const { setTarget } = useSearchDialog();
  const navigate = useNavigate();
  const ready = sortPlans(sampels.filter((s) => stageOf(s) === "siap"));
  if (ready.length === 0) return null;

  function open(id?: string) {
    if (id) setTarget({ page: PLAN_PAGE, open: id });
    void navigate({ to: PLAN_PAGE });
  }

  return (
    <section aria-label="Rencana siap potong" className="mb-4">
      <GroupLabel
        aside={
          ready.length > MAX_PLANS && (
            <button
              type="button"
              onClick={() => open()}
              className="min-h-11 -my-3 font-bold text-aurum-accent underline underline-offset-2"
            >
              Lihat semua, {ready.length}
            </button>
          )
        }
      >
        Rencana siap potong
      </GroupLabel>
      <PhotoGrid>
        {ready.slice(0, MAX_PLANS).map((s) => (
          <PhotoTile
            key={s.id}
            photo={planFotos(s)[0]}
            title={planTitle(s)}
            meta="Potong ini"
            openLabel={`Potong ${planTitle(s)}`}
            onOpen={() => open(s.id)}
          />
        ))}
      </PhotoGrid>
      <GroupLabel>Atau potong tanpa rencana</GroupLabel>
    </section>
  );
}
