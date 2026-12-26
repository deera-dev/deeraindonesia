import { RouteProgress, routerDefaults } from "@deera/shared/components/RouteProgress";
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import type { ComponentType } from "react";
import { LoginPage } from "./features/auth";
import ProtectedRoute from "./shared/components/ProtectedRoute";

function protectedPage(Page: ComponentType) {
  return function ProtectedPage() {
    return (
      <ProtectedRoute>
        <Page />
      </ProtectedRoute>
    );
  };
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

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/dashboard"), "DashboardPage"),
  ),
});

const karyawanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/karyawan",
  component: protectedPage(lazyRouteComponent(() => import("./features/karyawan"), "KaryawanPage")),
});

const gajianListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/gajian",
  component: protectedPage(lazyRouteComponent(() => import("./features/gajian"), "GajianListPage")),
});

const gajianDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/gajian/$id",
  validateSearch: (search: Record<string, unknown>): { bagian?: string } =>
    typeof search.bagian === "string" ? { bagian: search.bagian } : {},
  component: protectedPage(
    lazyRouteComponent(() => import("./features/gajian"), "GajianDetailPage"),
  ),
});

const kasbonRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/kasbon",
  component: protectedPage(lazyRouteComponent(() => import("./features/kasbon"), "KasbonPage")),
});

const pettycashRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pettycash",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pettycash"), "PettycashPage"),
  ),
});

const pengaturanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pengaturan",
  component: protectedPage(
    lazyRouteComponent(() => import("./features/pengaturan"), "PengaturanPage"),
  ),
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  dashboardRoute,
  karyawanRoute,
  gajianListRoute,
  gajianDetailRoute,
  kasbonRoute,
  pettycashRoute,
  pengaturanRoute,
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
