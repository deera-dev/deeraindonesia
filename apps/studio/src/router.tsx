import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  useNavigate,
} from "@tanstack/react-router";
import { LoginPage } from "./features/auth";
import { ContentPage } from "./features/content";
import { DashboardPage } from "./features/dashboard";
import { FreeformPage } from "./features/freeform";
import { GeneratePage } from "./features/generate";
import { GenerationSetPage, HistoryPage } from "./features/history";
import { ModelsPage } from "./features/models";
import { PosesPage } from "./features/poses";
import { PresetsPage } from "./features/presets";
import ProtectedRoute from "./shared/components/ProtectedRoute";

function RootComponent() {
  return <Outlet />;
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
  component: () => (
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  ),
});

const modelsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/models",
  component: () => (
    <ProtectedRoute>
      <ModelsPage />
    </ProtectedRoute>
  ),
});

const posesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/poses",
  component: () => (
    <ProtectedRoute>
      <PosesPage />
    </ProtectedRoute>
  ),
});

const presetsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/presets",
  component: () => (
    <ProtectedRoute>
      <PresetsPage />
    </ProtectedRoute>
  ),
});

const historyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hasil-foto",
  component: () => (
    <ProtectedRoute>
      <HistoryPage />
    </ProtectedRoute>
  ),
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
  component: () => (
    <ProtectedRoute>
      <FreeformPage />
    </ProtectedRoute>
  ),
});

const contentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/content",
  component: () => (
    <ProtectedRoute>
      <ContentPage />
    </ProtectedRoute>
  ),
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  modelsRoute,
  posesRoute,
  presetsRoute,
  generateRoute,
  freeformRoute,
  historyRoute,
  generationSetRoute,
  oldHistoryRoute,
  contentRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
