import { RouteProgress, routerDefaults } from "@deera/shared/components/RouteProgress";
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import { LoginPage } from "./features/auth";
import { FinanceSearch } from "./features/search";
import FinanceShell from "./shared/components/FinanceShell";
import ProtectedRoute from "./shared/components/ProtectedRoute";

function AppLayout() {
  return (
    <ProtectedRoute>
      <FinanceShell>
        <Outlet />
        <FinanceSearch />
      </FinanceShell>
    </ProtectedRoute>
  );
}

export const FREQUENT_PAGES = [
  () => import("./features/dashboard"),
  () => import("./features/gajian"),
  () => import("./features/kasbon"),
  () => import("./features/pettycash"),
  () => import("./features/karyawan"),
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

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "app",
  component: AppLayout,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  component: lazyRouteComponent(() => import("./features/dashboard"), "DashboardPage"),
});

const karyawanRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/karyawan",
  component: lazyRouteComponent(() => import("./features/karyawan"), "KaryawanPage"),
});

const gajianListRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/gajian",
  component: lazyRouteComponent(() => import("./features/gajian"), "GajianListPage"),
});

const gajianDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/gajian/$id",
  validateSearch: (search: Record<string, unknown>): { bagian?: string } =>
    typeof search.bagian === "string" ? { bagian: search.bagian } : {},
  component: lazyRouteComponent(() => import("./features/gajian"), "GajianDetailPage"),
});

const kasbonRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/kasbon",
  component: lazyRouteComponent(() => import("./features/kasbon"), "KasbonPage"),
});

const pettycashRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/pettycash",
  component: lazyRouteComponent(() => import("./features/pettycash"), "PettycashPage"),
});

const pengaturanRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/pengaturan",
  component: lazyRouteComponent(() => import("./features/pengaturan"), "PengaturanPage"),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([
    dashboardRoute,
    karyawanRoute,
    gajianListRoute,
    gajianDetailRoute,
    kasbonRoute,
    pettycashRoute,
    pengaturanRoute,
  ]),
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
