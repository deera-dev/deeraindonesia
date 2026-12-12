import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import type { ComponentType } from "react";
import { AnalyticsPage } from "./features/analytics";
import { LoginPage } from "./features/auth";
import { BukuPotonganPage } from "./features/buku-potongan";
import { CalonCustomerPage } from "./features/calon-customer";
import { CmtPage } from "./features/cmt";
import { HistoryPage } from "./features/history";
import { TokoPage } from "./features/ngorder";
import { NotifikasiPage } from "./features/notifikasi";
import { PasarRestockPage } from "./features/pasar-restock";
import { PelangganPage } from "./features/pelanggan";
import { AdminPage } from "./features/produk";
import { ProduksiBahanPage } from "./features/produksi-bahan";
import { ProduksiHPPPage } from "./features/produksi-hpp";
import { ProduksiJahitPage } from "./features/produksi-jahit";
import { ProduksiRecordPage } from "./features/produksi-record";
import { ProduksiSampelPage } from "./features/produksi-sampel";
import { StokOpnamePage } from "./features/stok-opname";
import { TrafikKatalogPage } from "./features/trafik-katalog";
import { TransferPage } from "./features/transfer";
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
  component: protectedPage(AdminPage),
});

const trafikRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trafik",
  component: protectedPage(TrafikKatalogPage),
});

const notifikasiRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/notifikasi",
  component: protectedPage(NotifikasiPage),
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: protectedPage(HistoryPage),
});

const transferRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/transfer",
  component: protectedPage(TransferPage),
});

const stokOpnameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok-opname",
  component: protectedPage(StokOpnamePage),
});

const bukuPotonganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/buku-potongan",
  component: protectedPage(BukuPotonganPage),
});

const analyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/analytics",
  component: protectedPage(AnalyticsPage),
});

const pelangganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pelanggan",
  component: protectedPage(PelangganPage),
});

const pasarRestockRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pasar-restock",
  component: protectedPage(PasarRestockPage),
});

const calonCustomerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calon-customer",
  component: protectedPage(CalonCustomerPage),
});

const ngorderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ngorder",
  component: protectedPage(TokoPage),
});

const produksiBahanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/bahan",
  component: protectedPage(ProduksiBahanPage),
});

const produksiRecordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/record",
  component: protectedPage(ProduksiRecordPage),
});

const produksiHppRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/hpp",
  component: protectedPage(ProduksiHPPPage),
});

const produksiSampelRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/sampel",
  component: protectedPage(ProduksiSampelPage),
});

const produksiJahitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/jahit",
  component: protectedPage(ProduksiJahitPage),
});

const produksiCmtRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/produksi/cmt",
  component: protectedPage(CmtPage),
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
