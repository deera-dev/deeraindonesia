import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useRouterState: () => "/generate",
}));
for (const name of [
  "ModelPoseSection",
  "ProductSection",
  "FlatLaySection",
  "SeriSection",
  "StyleSection",
  "SummarySection",
]) {
  vi.doMock(`./${name}`, () => ({ [name]: () => <div data-testid={name} /> }));
}
vi.mock("./GenerateProgress", () => ({
  GenerateProgress: ({ setId }) => <div data-testid="progress">{setId}</div>,
}));

const { default: GeneratePage } = await import("./GeneratePage");

describe("GeneratePage", () => {
  it("shows all form sections without a set id", () => {
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    expect(screen.getByTestId("ModelPoseSection")).toBeInTheDocument();
    expect(screen.getByTestId("SummarySection")).toBeInTheDocument();
    expect(screen.queryByTestId("progress")).not.toBeInTheDocument();
  });

  it("shows progress for a running set", () => {
    render(<GeneratePage setId="s1" onSetIdChange={vi.fn()} />);
    expect(screen.getByTestId("progress")).toHaveTextContent("s1");
    expect(screen.queryByTestId("ModelPoseSection")).not.toBeInTheDocument();
  });
});
