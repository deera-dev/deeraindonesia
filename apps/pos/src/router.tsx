import { AppShell } from "@deera/shared/components/aurum";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { KasirPage } from "./features/kasir";
import { LaporanPage } from "./features/laporan";
import { PelangganPage } from "./features/pelanggan";
import { RiwayatPage } from "./features/riwayat";
import PosHeader from "./shared/components/PosHeader";
import { PosBottomNav, PosSidebar } from "./shared/components/PosNav";
import { usePosShell } from "./shared/posShell";

function PosLayout() {
  return (
    <AppShell sidebar={<PosSidebar />} bottomNav={<PosBottomNav />}>
      <div className="h-[calc(100dvh-5rem)] md:h-[100dvh] flex flex-col overflow-hidden">
        <PosHeader />
        <Outlet />
      </div>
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
  const { location, laporanKey } = usePosShell();
  return <LaporanPage key={laporanKey} location={location} mode="penjualan" />;
}

function LaporanRoute() {
  const { location, laporanKey } = usePosShell();
  const navigate = useNavigate();
  return (
    <LaporanPage
      key={laporanKey}
      location={location}
      mode="laporan"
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

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
