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
let problems: string[] = [];
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useGenerateForm: () => ({ form: { modelId: "" } }),
    useHasBackPose: () => true,
    stepProblems: (_f, _b, step) => (step === 1 ? problems : []),
  };
});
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
  GenerateProgress: ({ setId, onFinished }) => (
    <button type="button" data-testid="progress" onClick={onFinished}>
      {setId}
    </button>
  ),
}));

const { default: GeneratePage } = await import("./GeneratePage");

describe("GeneratePage", () => {
  it("starts at step 1 Produk with only the product section", () => {
    problems = [];
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent("Produk");
    expect(screen.getByTestId("ProductSection")).toBeInTheDocument();
    expect(screen.queryByTestId("ModelPoseSection")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Kembali" })).not.toBeInTheDocument();
  });

  it("walks through the 5 steps with Lanjut and Kembali", () => {
    problems = [];
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByTestId("FlatLaySection")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByTestId("ModelPoseSection")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByTestId("StyleSection")).toBeInTheDocument();
    expect(screen.getByTestId("SeriSection")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByTestId("SummarySection")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lanjut" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(screen.getByTestId("StyleSection")).toBeInTheDocument();
  });

  it("holds Lanjut and says what is missing on the current step", () => {
    problems = ["Upload foto produk tampak depan."];
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(screen.getByText("Upload foto produk tampak depan.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lanjut" })).toBeDisabled();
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
