import { RouteProgress, routerDefaults } from "@deera/shared/components/RouteProgress";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { usePageTracking } from "./features/analytics";
import { FavoritesPage } from "./features/favorites";
import { MarketPage } from "./features/market";
import { CatalogPage } from "./features/product-catalog";
import { ProductDetailPage } from "./features/product-detail";

function RootComponent() {
  usePageTracking();
  return (
    <>
      <RouteProgress />
      <Outlet />
    </>
  );
}

const rootRoute = createRootRoute({
  component: RootComponent,
  notFoundComponent: () => <Navigate to="/catalog" replace />,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/catalog" });
  },
});

const qrRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/q/$kode",
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/code/$kode", params: { kode: params.kode } });
  },
});

const strukRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/s",
  beforeLoad: () => {
    throw redirect({ to: "/catalog" });
  },
});

const kartuJahitRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/j/$id",
  beforeLoad: () => {
    throw redirect({ to: "/catalog" });
  },
});

const shortLinkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/t/$code",
  beforeLoad: () => {
    throw redirect({ to: "/catalog" });
  },
});

const catalogRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/catalog",
  component: CatalogPage,
});

const productDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/code/$kode",
  component: ProductDetailPage,
});

const marketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/pasar/$slug",
  component: MarketPage,
});

const favoritRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/favorit",
  component: FavoritesPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  qrRoute,
  strukRoute,
  kartuJahitRoute,
  shortLinkRoute,
  catalogRoute,
  productDetailRoute,
  marketRoute,
  favoritRoute,
]);

export const router = createRouter({
  routeTree,
  ...routerDefaults,
  // The catalog keeps one position, so its "back" links return there too, not only the back button.
  getScrollRestorationKey: ({ pathname, state, href }) =>
    pathname === "/catalog" ? pathname : (state.__TSR_key ?? href),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
