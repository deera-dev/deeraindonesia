import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import { KasirPage } from "./features/kasir";
import { LaporanPage } from "./features/laporan";
import { PelangganPage } from "./features/pelanggan";
import { RiwayatPage } from "./features/riwayat";
import PosBottomNav from "./shared/components/PosBottomNav";
import { usePosShell } from "./shared/posShell";

function PosLayout() {
  return (
    <>
      <Outlet />
      <PosBottomNav />
    </>
  );
}

function KasirRoute() {
  const { location, setLocation, onSaleCreated } = usePosShell();
  return (
    <KasirPage location={location} onLocationChange={setLocation} onSaleCreated={onSaleCreated} />
  );
}

function LaporanRoute() {
  const { location, laporanKey } = usePosShell();
  return <LaporanPage key={laporanKey} location={location} />;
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

const laporanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/laporan",
  component: LaporanRoute,
});

const pelangganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pelanggan",
  component: PelangganPage,
});

const riwayatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/riwayat",
  component: RiwayatPage,
});

const routeTree = rootRoute.addChildren([kasirRoute, laporanRoute, pelangganRoute, riwayatRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
