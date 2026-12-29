import { AppShell } from "@deera/shared/components/aurum";
import { RouteProgress, routerDefaults } from "@deera/shared/components/RouteProgress";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { PenjualanPage } from "./features/daftar-penjualan";
import { KasirPage } from "./features/kasir";
import { LaporanPage } from "./features/laporan";
import { PelangganPage } from "./features/pelanggan";
import { RiwayatPage } from "./features/riwayat";
import { PosSearch } from "./features/search";
import PendingSalesBanner from "./shared/components/PendingSalesBanner";
import PosHeader from "./shared/components/PosHeader";
import { PosBottomNav, PosSidebar } from "./shared/components/PosNav";
import { usePosShell } from "./shared/posShell";

function PosLayout() {
  return (
    <AppShell bottomNav={<PosBottomNav />}>
      <RouteProgress />
      <div className="flex">
        <PosSidebar />
        <div className="flex-1 min-w-0 h-[calc(100dvh-var(--aurum-kb-h,calc(5rem_+_env(safe-area-inset-bottom))))] md:h-[calc(100dvh-var(--aurum-kb-h,0px))]">
          {/* The column already ends above the menu and keyboard, so sticky bars inside sit at 0. */}
          <div className="h-full flex flex-col overflow-hidden [--aurum-kb-h:0px] [--aurum-nav-h:0px]">
            <PendingSalesBanner />
            <PosHeader />
            <Outlet />
          </div>
        </div>
      </div>
      <PosSearch />
    </AppShell>
  );
}

function KasirRoute() {
  const { location, setLocation, onSaleCreated } = usePosShell();
  return (
    <KasirPage location={location} onLocationChange={setLocation} onSaleCreated={onSaleCreated} />
  );
}

function PenjualanRoute() {
  const { laporanKey } = usePosShell();
  return <PenjualanPage key={laporanKey} />;
}

function LaporanRoute() {
  const { location, laporanKey } = usePosShell();
  const navigate = useNavigate();
  return (
    <LaporanPage
      key={laporanKey}
      location={location}
      onOpenPenjualan={() => navigate({ to: "/penjualan" })}
    />
  );
}

const rootRoute = createRootRoute({
  component: PosLayout,
  notFoundComponent: () => <Navigate to="/" replace />,
});

const kasirRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: KasirRoute,
});

const penjualanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/penjualan",
  component: PenjualanRoute,
});

const pelangganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pelanggan",
  component: PelangganPage,
});

const laporanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/laporan",
  component: LaporanRoute,
});

const riwayatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/riwayat",
  component: RiwayatPage,
});

const routeTree = rootRoute.addChildren([
  kasirRoute,
  penjualanRoute,
  pelangganRoute,
  laporanRoute,
  riwayatRoute,
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
