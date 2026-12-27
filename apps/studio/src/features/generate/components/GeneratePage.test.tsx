import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useRouterState: () => "/generate",
  useNavigate: () => mockNavigate,
}));
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, useGenerateForm: () => ({ form: { modelId: "" } }) };
});
for (const name of [
  "ModelPoseSection",
  "ProductSection",
  "FlatLaySection",
  "OptionsSection",
  "GenerateBar",
]) {
  vi.doMock(`./${name}`, () => ({ [name]: () => <div data-testid={name} /> }));
}
vi.mock("./GenerateProgress", () => ({
  GenerateProgress: ({ setId, onFinished }) => (
    <button type="button" data-testid="progress" onClick={onFinished}>
      {setId}
    </button>
  ),
}));

const { default: GeneratePage } = await import("./GeneratePage");

describe("GeneratePage", () => {
  it("shows every part on one page without steps", () => {
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    for (const id of [
      "ProductSection",
      "FlatLaySection",
      "ModelPoseSection",
      "OptionsSection",
      "GenerateBar",
    ]) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "Lanjut" })).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Langkah generate" })).not.toBeInTheDocument();
  });

  it("shows progress for a running set and opens its result when finished", () => {
    render(<GeneratePage setId="s1" onSetIdChange={vi.fn()} />);
    expect(screen.getByTestId("progress")).toHaveTextContent("s1");
    expect(screen.queryByTestId("ProductSection")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("progress"));
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/hasil-foto/$setId",
      params: { setId: "s1" },
      replace: true,
    });
  });
});
