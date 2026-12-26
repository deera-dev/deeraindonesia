import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: vi.fn(() => ({ user: null, loading: false })),
}));

import { useAuth } from "@deera/shared/features/auth/hooks";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";
import ProtectedRoute from "./ProtectedRoute";

function wrap(ui, path = "/") {
  return renderWithRouter({
    initialPath: path,
    routes: { [path]: () => ui, "/login": () => <div>LOGIN</div> },
  });
}

describe("ProtectedRoute", () => {
  it("renders children when user is authenticated", async () => {
    vi.mocked(useAuth).mockReturnValue({ user: { email: "u@u.com" }, loading: false } as never);
    await wrap(
      <ProtectedRoute>
        <div>SECRET</div>
      </ProtectedRoute>,
    );
    expect(screen.getByText("SECRET")).toBeInTheDocument();
  });

  it("returns null while loading", async () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, loading: true });
    const { container } = await wrap(
      <ProtectedRoute>
        <div>SECRET</div>
      </ProtectedRoute>,
    );
    expect(container.textContent).toBe("");
  });

  it("redirects to /login when user is null and not loading", async () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, loading: false });
    await wrap(
      <ProtectedRoute>
        <div>SECRET</div>
      </ProtectedRoute>,
    );
    expect(screen.queryByText("SECRET")).not.toBeInTheDocument();
    expect(await screen.findByText("LOGIN")).toBeInTheDocument();
  });
});
