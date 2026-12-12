import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

export function createTestRouter(initialEntries: string[] = ["/"]) {
  const rootRoute = createRootRoute();
  const splatRoute = createRoute({ getParentRoute: () => rootRoute, path: "$" });
  return createRouter({
    routeTree: rootRoute.addChildren([splatRoute]),
    history: createMemoryHistory({ initialEntries }),
  });
}

export function TestRouter({
  children,
  initialEntries,
}: {
  children: ReactNode;
  initialEntries?: string[];
}) {
  const [router] = useState(() => createTestRouter(initialEntries));
  return <RouterContextProvider router={router as never}>{children}</RouterContextProvider>;
}
