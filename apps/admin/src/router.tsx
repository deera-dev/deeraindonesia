import { RouteProgress, routerDefaults } from "@deera/shared/components/RouteProgress";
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
import { groupHome, NAV_GROUPS, OLD_PATHS } from "./shared/nav";

export const FREQUENT_PAGES = [
  () => import("./features/beranda"),
  () => import("./features/produk"),
  () => import("./features/transfer"),
  () => import("./features/stok-opname"),
  () => import("./features/buku-potongan"),
  () => import("./features/produksi-record"),
  () => import("./features/produksi-bahan"),
  () => import("./features/produksi-jahit"),
];

function RootLayout() {
  return (
    <>
      <RouteProgress />
      <Outlet />
    </>
  );
}

const rootRoute = createRootRoute({
  component: RootLayout,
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

const hubRoutes = NAV_GROUPS.filter((g) => g.pages.length > 0).map((g) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path: g.to,
    beforeLoad: () => {
      throw redirect({ to: groupHome(g), replace: true });
    },
  }),
);

const movedRoutes = Object.entries(OLD_PATHS).map(([path, target]) =>
  createRoute({
    getParentRoute: () => rootRoute,
    path,
    beforeLoad: ({ location }) => {
      throw redirect({
        href: target.includes("?") ? target : `${target}${location.searchStr}`,
        replace: true,
      });
    },
  }),
);

const produkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/produk",
  component: protectedPage(lazyRouteComponent(() => import("./features/produk"), "AdminPage")),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: protectedPage(lazyRouteComponent(() => import("./features/beranda"), "BerandaPage")),
});

const trafikRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/laporan/katalog",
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
  path: "/laporan/riwayat",
  component: protectedPage(lazyRouteComponent(() => import("./features/history"), "HistoryPage")),
});

const transferRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/transfer",
  beforeLoad: ({ search }) => {
    if ((search as { tab?: unknown }).tab === "pengiriman") {
      throw redirect({ to: "/stok/ekspedisi", replace: true });
    }
  },
  component: protectedPage(lazyRouteComponent(() => import("./features/transfer"), "TransferPage")),
});

const pengirimanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/ekspedisi",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pengiriman"), "PengirimanPage"),
  ),
});

const stokOpnameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/hitung",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/stok-opname"), "StokOpnamePage"),
  ),
});

const benarkanStokRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/cocokkan/massal",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/benarkan-stok"), "BenarkanStokPage"),
  ),
});

const bukuPotonganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/cocokkan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/buku-potongan"), "BukuPotonganPage"),
  ),
});

const analyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/laporan/dasbor",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/analytics"), "AnalyticsPage"),
  ),
});

const bepRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/laporan/bep",
  component: protectedPage(lazyRouteComponent(() => import("./features/laporan-bep"), "BepPage")),
});

const keuanganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/laporan/keuangan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/laporan-keuangan"), "KeuanganPage"),
  ),
});

const pelangganRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/penjualan/pelanggan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pelanggan"), "PelangganPage"),
  ),
});

const pasarRestockRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stok/pasar",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pasar-restock"), "PasarRestockPage"),
  ),
});

const ngorderRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/penjualan/ngorder",
  beforeLoad: ({ search }) => {
    if ((search as { tab?: unknown }).tab === "blast") {
      throw redirect({ to: "/penjualan/wa-massal", replace: true });
    }
  },
  component: protectedPage(lazyRouteComponent(() => import("./features/ngorder"), "TokoPage")),
});

const waMassalRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/penjualan/wa-massal",
  component: protectedPage(lazyRouteComponent(() => import("./features/blast"), "WaMassalPage")),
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
  path: "/produksi/batch",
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
  path: "/produksi/rencana",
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
  path: "/produksi/vendor",
  component: protectedPage(lazyRouteComponent(() => import("./features/cmt"), "CmtPage")),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  ...hubRoutes,
  ...movedRoutes,
  produkRoute,
  indexRoute,
  trafikRoute,
  notifikasiRoute,
  historyRoute,
  transferRoute,
  pengirimanRoute,
  stokOpnameRoute,
  benarkanStokRoute,
  bukuPotonganRoute,
  analyticsRoute,
  bepRoute,
  keuanganRoute,
  pelangganRoute,
  pasarRestockRoute,
  ngorderRoute,
  waMassalRoute,
  produksiBahanRoute,
  produksiRecordRoute,
  produksiHppRoute,
  produksiSampelRoute,
  produksiJahitRoute,
  produksiCmtRoute,
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
