import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import type { ComponentType } from "react";
import { LoginPage } from "./features/auth";
import ProtectedRoute from "./shared/components/ProtectedRoute";

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: () => <Navigate to="/" replace />,
});

function protectedPage(Page: ComponentType) {
  return function ProtectedPage() {
    return (
      <ProtectedRoute>
        <Page />
      </ProtectedRoute>
    );
  };
}

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const produksiRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi",
  beforeLoad: () => {
    throw redirect({ to: "/produksi/sampel", replace: true });
  },
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: protectedPage(lazyRouteComponent(() => import("./features/produk"), "AdminPage")),
});

const trafikRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trafik",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/trafik-katalog"), "TrafikKatalogPage"),
  ),
});

const notifikasiRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/notifikasi",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/notifikasi"), "NotifikasiPage"),
  ),
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: protectedPage(lazyRouteComponent(() => import("./features/history"), "HistoryPage")),
});

const transferRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/transfer",
  component: protectedPage(lazyRouteComponent(() => import("./features/transfer"), "TransferPage")),
});

const stokOpnameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok-opname",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/stok-opname"), "StokOpnamePage"),
  ),
});

const benarkanStokRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok-opname/benarkan-stok",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/benarkan-stok"), "BenarkanStokPage"),
  ),
});

const bukuPotonganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/buku-potongan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/buku-potongan"), "BukuPotonganPage"),
  ),
});

const analyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/analytics",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/analytics"), "AnalyticsPage"),
  ),
});

const pelangganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pelanggan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pelanggan"), "PelangganPage"),
  ),
});

const pasarRestockRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pasar-restock",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pasar-restock"), "PasarRestockPage"),
  ),
});

const calonCustomerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calon-customer",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/calon-customer"), "CalonCustomerPage"),
  ),
});

const ngorderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ngorder",
  component: protectedPage(lazyRouteComponent(() => import("./features/ngorder"), "TokoPage")),
});

const produksiBahanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/bahan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/produksi-bahan"), "ProduksiBahanPage"),
  ),
});

const produksiRecordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/record",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/produksi-record"), "ProduksiRecordPage"),
  ),
});

const produksiHppRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/hpp",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/produksi-hpp"), "ProduksiHPPPage"),
  ),
});

const produksiSampelRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/sampel",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/produksi-sampel"), "ProduksiSampelPage"),
  ),
});

const produksiJahitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/jahit",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/produksi-jahit"), "ProduksiJahitPage"),
  ),
});

const produksiCmtRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/cmt",
  component: protectedPage(lazyRouteComponent(() => import("./features/cmt"), "CmtPage")),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  produksiRoute,
  indexRoute,
  trafikRoute,
  notifikasiRoute,
  historyRoute,
  transferRoute,
  stokOpnameRoute,
  benarkanStokRoute,
  bukuPotonganRoute,
  analyticsRoute,
  pelangganRoute,
  pasarRestockRoute,
  calonCustomerRoute,
  ngorderRoute,
  produksiBahanRoute,
  produksiRecordRoute,
  produksiHppRoute,
  produksiSampelRoute,
  produksiJahitRoute,
  produksiCmtRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
