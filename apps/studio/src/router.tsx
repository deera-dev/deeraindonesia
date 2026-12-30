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
import { LoginPage } from "./features/auth";
import { AppShell } from "./shared/components/AppShell";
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

function AppLayout() {
  return (
    <ProtectedRoute>
      <AppShell>
        <Outlet />
      </AppShell>
    </ProtectedRoute>
  );
}

export const FREQUENT_PAGES = [
  () => import("./features/dashboard"),
  () => import("./features/generate"),
  () => import("./features/history"),
  () => import("./features/models"),
  () => import("./features/presets"),
];

function textParam<K extends string>(search: Record<string, unknown>, key: K) {
  const value = search[key];
  return (typeof value === "string" && value ? { [key]: value } : {}) as { [P in K]?: string };
}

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

const indexRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  component: DashboardPage,
});

const modelsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/models",
  component: ModelsPage,
});

const oldPosesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/poses",
  component: () => <Navigate to="/models" replace />,
});

const presetsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/presets",
  component: PresetsPage,
});

const historyRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/hasil-foto",
  component: HistoryPage,
});

const generationSetRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/hasil-foto/$setId",
  validateSearch: (search: Record<string, unknown>): { bagian?: string } =>
    textParam(search, "bagian"),
  component: GenerationSetRouteComponent,
});

function GenerationSetRouteComponent() {
  const { setId } = generationSetRoute.useParams();
  const { bagian } = generationSetRoute.useSearch();
  return <GenerationSetPage setId={setId} tab={bagian} />;
}

const oldHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/history",
  component: () => <Navigate to="/hasil-foto" replace />,
});

const generateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/generate",
  validateSearch: (search: Record<string, unknown>): { set?: string; produk?: string } => ({
    ...textParam(search, "set"),
    ...textParam(search, "produk"),
  }),
  component: GenerateRouteComponent,
});

function GenerateRouteComponent() {
  const { set, produk } = generateRoute.useSearch();
  const navigate = useNavigate();
  return (
    <GeneratePage
      setId={set ?? null}
      productKode={produk ?? null}
      onSetIdChange={(id) => navigate({ to: "/generate", search: id ? { set: id } : {} })}
    />
  );
}

const freeformRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/generate-bebas",
  component: FreeformPage,
});

const contentRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/content",
  validateSearch: (search: Record<string, unknown>): { produk?: string } =>
    textParam(search, "produk"),
  component: ContentRouteComponent,
});

function ContentRouteComponent() {
  const { produk } = contentRoute.useSearch();
  return <ContentPage productKode={produk ?? null} />;
}

const routeTree = rootRoute.addChildren([
  loginRoute,
  oldPosesRoute,
  oldHistoryRoute,
  appRoute.addChildren([
    indexRoute,
    modelsRoute,
    presetsRoute,
    historyRoute,
    generationSetRoute,
    generateRoute,
    freeformRoute,
    contentRoute,
  ]),
]);

export const router = createRouter({ routeTree, ...routerDefaults });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
