import { RouteProgress, routerDefaults } from "@deera/shared/components/RouteProgress";
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Navigate,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import type { ComponentType } from "react";
import { LoginPage } from "./features/auth";
import ProtectedRoute from "./shared/components/ProtectedRoute";

const DashboardPage = lazyRouteComponent(() => import("./features/dashboard"), "DashboardPage");
const ModelsPage = lazyRouteComponent(() => import("./features/models"), "ModelsPage");
const PresetsPage = lazyRouteComponent(() => import("./features/presets"), "PresetsPage");
const HistoryPage = lazyRouteComponent(() => import("./features/history"), "HistoryPage");
const GenerationSetPage = lazyRouteComponent(
  () => import("./features/history"),
  "GenerationSetPage",
);
const GeneratePage = lazyRouteComponent(() => import("./features/generate"), "GeneratePage");
const FreeformPage = lazyRouteComponent(() => import("./features/freeform"), "FreeformPage");
const ContentPage = lazyRouteComponent(() => import("./features/content"), "ContentPage");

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
  () => import("./features/generate"),
  () => import("./features/history"),
  () => import("./features/models"),
  () => import("./features/presets"),
];

function RootComponent() {
  return (
    <>
      <RouteProgress />
      <Outlet />
    </>
  );
}

const rootRoute = createRootRoute({
  component: RootComponent,
  notFoundComponent: () => <Navigate to="/" replace />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: protectedPage(DashboardPage),
});

const modelsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/models",
  component: protectedPage(ModelsPage),
});

const oldPosesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/poses",
  component: () => <Navigate to="/models" replace />,
});

const presetsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/presets",
  component: protectedPage(PresetsPage),
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hasil-foto",
  component: protectedPage(HistoryPage),
});

const generationSetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hasil-foto/$setId",
  component: GenerationSetRouteComponent,
});

function GenerationSetRouteComponent() {
  const { setId } = generationSetRoute.useParams();
  return (
    <ProtectedRoute>
      <GenerationSetPage setId={setId} />
    </ProtectedRoute>
  );
}

const oldHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: () => <Navigate to="/hasil-foto" replace />,
});

const generateRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/generate",
  validateSearch: (search: Record<string, unknown>): { set?: string } =>
    typeof search.set === "string" && search.set ? { set: search.set } : {},
  component: GenerateRouteComponent,
});

function GenerateRouteComponent() {
  const { set } = generateRoute.useSearch();
  const navigate = useNavigate();
  return (
    <ProtectedRoute>
      <GeneratePage
        setId={set ?? null}
        onSetIdChange={(id) => navigate({ to: "/generate", search: id ? { set: id } : {} })}
      />
    </ProtectedRoute>
  );
}

const freeformRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/generate-bebas",
  component: protectedPage(FreeformPage),
});

const contentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/content",
  component: protectedPage(ContentPage),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  modelsRoute,
  oldPosesRoute,
  presetsRoute,
  generateRoute,
  freeformRoute,
  historyRoute,
  generationSetRoute,
  oldHistoryRoute,
  contentRoute,
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
