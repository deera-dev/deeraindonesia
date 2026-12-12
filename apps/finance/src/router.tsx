import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from "@tanstack/react-router";
import type { ComponentType } from "react";
import { LoginPage } from "./features/auth";
import { DashboardPage } from "./features/dashboard";
import { GajianDetailPage, GajianListPage } from "./features/gajian";
import { KaryawanPage } from "./features/karyawan";
import { KasbonPage } from "./features/kasbon";
import { PengaturanPage } from "./features/pengaturan";
import { PettycashPage } from "./features/pettycash";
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

const rootRoute = createRootRoute({
  component: Outlet,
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
  component: protectedPage(DashboardPage),
});

const karyawanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/karyawan",
  component: protectedPage(KaryawanPage),
});

const gajianListRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/gajian",
  component: protectedPage(GajianListPage),
});

const gajianDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/gajian/$id",
  component: protectedPage(GajianDetailPage),
});

const kasbonRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/kasbon",
  component: protectedPage(KasbonPage),
});

const pettycashRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pettycash",
  component: protectedPage(PettycashPage),
});

const pengaturanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pengaturan",
  component: protectedPage(PengaturanPage),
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

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
