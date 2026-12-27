import { ChipNav } from "@deera/shared/components/aurum";
import { QueryClientContext } from "@tanstack/react-query";
import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useContext } from "react";
import { isGroupActive, isPageActive, NAV_GROUPS, useNavBadges } from "../nav";

export default function GroupChips() {
  const router = useRouter({ warn: false });
  const queryClient = useContext(QueryClientContext);
  return router && queryClient ? <Chips /> : null;
}

function Chips() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const router = useRouter();
  const badges = useNavBadges();
  const group = NAV_GROUPS.find((g) => g.pages.length > 0 && isGroupActive(g, pathname));
  if (!group) return null;
  const current = group.pages.find((p) => isPageActive(p, pathname));

  return (
    <div className="md:hidden">
      <ChipNav
        label={`Halaman ${group.label}`}
        value={current?.to ?? null}
        onChange={(to) => navigate({ to })}
        onIntent={(to) => {
          router.preloadRoute({ to }).catch(() => {});
        }}
        items={group.pages.map((p) => ({
          value: p.to,
          label: p.label,
          count: p.badgeKey ? badges[p.badgeKey] : undefined,
        }))}
      />
    </div>
  );
}
