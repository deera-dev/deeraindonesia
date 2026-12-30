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
import { LoginPage } from "./features/auth";
import { AdminSearch } from "./features/search";
import AdminBottomNav from "./shared/components/AdminBottomNav";
import AdminSidebar from "./shared/components/AdminSidebar";
import ProtectedRoute from "./shared/components/ProtectedRoute";
import TransferNotice from "./shared/components/TransferNotice";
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

function AppLayout() {
  return (
    <ProtectedRoute>
      <Outlet />
      <AdminSidebar />
      <AdminBottomNav />
      <AdminSearch />
      <TransferNotice />
    </ProtectedRoute>
  );
}

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  component: AppLayout,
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
  getParentRoute: () => appRoute,
  path: "/stok/produk",
  component: lazyRouteComponent(() => import("./features/produk"), "AdminPage"),
});

const indexRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  component: lazyRouteComponent(() => import("./features/beranda"), "BerandaPage"),
});

const trafikRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/laporan/katalog",
  component: lazyRouteComponent(() => import("./features/trafik-katalog"), "TrafikKatalogPage"),
});

const notifikasiRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/notifikasi",
  component: lazyRouteComponent(() => import("./features/notifikasi"), "NotifikasiPage"),
});

const historyRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/laporan/riwayat",
  component: lazyRouteComponent(() => import("./features/history"), "HistoryPage"),
});

const transferRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/stok/transfer",
  beforeLoad: ({ search }) => {
    if ((search as { tab?: unknown }).tab === "pengiriman") {
      throw redirect({ to: "/stok/ekspedisi", replace: true });
    }
  },
  component: lazyRouteComponent(() => import("./features/transfer"), "TransferPage"),
});

const pengirimanRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/stok/ekspedisi",
  component: lazyRouteComponent(() => import("./features/pengiriman"), "PengirimanPage"),
});

const stokOpnameRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/stok/hitung",
  component: lazyRouteComponent(() => import("./features/stok-opname"), "StokOpnamePage"),
});

const benarkanStokRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/stok/cocokkan/massal",
  component: lazyRouteComponent(() => import("./features/benarkan-stok"), "BenarkanStokPage"),
});

const bukuPotonganRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/stok/cocokkan",
  component: lazyRouteComponent(() => import("./features/buku-potongan"), "BukuPotonganPage"),
});

const analyticsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/laporan/dasbor",
  component: lazyRouteComponent(() => import("./features/analytics"), "AnalyticsPage"),
});

const bepRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/laporan/bep",
  component: lazyRouteComponent(() => import("./features/laporan-bep"), "BepPage"),
});

const keuanganRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/laporan/keuangan",
  component: lazyRouteComponent(() => import("./features/laporan-keuangan"), "KeuanganPage"),
});

const pelangganRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/penjualan/pelanggan",
  component: lazyRouteComponent(() => import("./features/pelanggan"), "PelangganPage"),
});

const pasarRestockRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/stok/pasar",
  component: lazyRouteComponent(() => import("./features/pasar-restock"), "PasarRestockPage"),
});

const ngorderRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/penjualan/ngorder",
  beforeLoad: ({ search }) => {
    if ((search as { tab?: unknown }).tab === "blast") {
      throw redirect({ to: "/penjualan/wa-massal", replace: true });
    }
  },
  component: lazyRouteComponent(() => import("./features/ngorder"), "TokoPage"),
});

const waMassalRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/penjualan/wa-massal",
  component: lazyRouteComponent(() => import("./features/blast"), "WaMassalPage"),
});

const produksiBahanRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/produksi/bahan",
  component: lazyRouteComponent(() => import("./features/produksi-bahan"), "ProduksiBahanPage"),
});

const produksiRecordRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/produksi/batch",
  component: lazyRouteComponent(() => import("./features/produksi-record"), "ProduksiRecordPage"),
});

const produksiHppRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/produksi/hpp",
  component: lazyRouteComponent(() => import("./features/produksi-hpp"), "ProduksiHPPPage"),
});

const produksiSampelRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/produksi/rencana",
  component: lazyRouteComponent(() => import("./features/produksi-sampel"), "ProduksiSampelPage"),
});

const produksiJahitRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/produksi/jahit",
  component: lazyRouteComponent(() => import("./features/produksi-jahit"), "ProduksiJahitPage"),
});

const produksiCmtRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/produksi/vendor",
  component: lazyRouteComponent(() => import("./features/cmt"), "CmtPage"),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  ...hubRoutes,
  ...movedRoutes,
  appRoute.addChildren([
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
  ]),
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
