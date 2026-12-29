import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { Modal } from "./aurum/Modal";
import { scrollOnNewPageOnly } from "./RouteProgress";

function List() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        open sheet
      </button>
      <Modal open={open} title="Detail" closeOnBack onClose={() => setOpen(false)} />
    </>
  );
}

afterEach(() => vi.restoreAllMocks());

it("stays in place when a sheet opens and closes, and starts a new page at the top", async () => {
  const root = createRootRoute({ component: () => <Outlet /> });
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: "/", component: List }),
      createRoute({ getParentRoute: () => root, path: "/next", component: () => <p>next page</p> }),
    ]),
    scrollRestoration: scrollOnNewPageOnly(),
  });
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  render(<RouterProvider router={router as never} />);
  await screen.findByText("open sheet");
  const settle = () => act(() => new Promise((r) => setTimeout(r, 50)));
  await settle();
  scrollTo.mockClear();

  await userEvent.click(screen.getByText("open sheet"));
  await settle();
  await userEvent.click(screen.getByLabelText("Tutup"));
  await settle();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(scrollTo).not.toHaveBeenCalled();

  await act(() => router.navigate({ to: "/next" as never }));
  await screen.findByText("next page");
  await settle();
  expect(scrollTo).toHaveBeenCalled();
});
