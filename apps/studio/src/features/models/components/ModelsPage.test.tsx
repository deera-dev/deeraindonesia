import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "denny@deera.id" } }),
  displayName: () => "DENNY",
  signOut: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useRouterState: () => "/models",
}));
vi.mock("./ModelForm", () => ({
  ModelForm: ({ onDone }) => <button type="button" data-testid="model-form" onClick={onDone} />,
}));
vi.mock("./ModelCard", () => ({
  ModelCard: ({ model }) => <div>{model.name}</div>,
}));

vi.mock("../../poses", () => ({
  ModelPoses: ({ modelName }) => <div>{`pose milik ${modelName}`}</div>,
}));

const mockUseModels = vi.fn();
vi.mock("../hooks", () => ({ useModels: () => mockUseModels() }));

import ModelsPage from "./ModelsPage";

describe("ModelsPage", () => {
  it("shows loading state", () => {
    mockUseModels.mockReturnValue({ models: [], loading: true });
    render(<ModelsPage />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("shows empty state when no models", () => {
    mockUseModels.mockReturnValue({ models: [], loading: false });
    render(<ModelsPage />);
    expect(screen.getByText(/Belum ada model/)).toBeInTheDocument();
  });

  it("shows each model with its poses below it", () => {
    mockUseModels.mockReturnValue({
      models: [
        { id: "m1", name: "Model A" },
        { id: "m2", name: "Model B" },
      ],
      loading: false,
    });
    render(<ModelsPage />);
    expect(screen.getByText("Model A")).toBeInTheDocument();
    expect(screen.getByText("Model B")).toBeInTheDocument();
    expect(screen.getByText("pose milik Model A")).toBeInTheDocument();
    expect(screen.getByText("pose milik Model B")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Model & Pose" })).toBeInTheDocument();
  });

  it("keeps the add form behind the + button", () => {
    mockUseModels.mockReturnValue({ models: [], loading: false });
    render(<ModelsPage />);
    expect(screen.queryByTestId("model-form")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Model" }));
    expect(screen.getByRole("dialog", { name: "Tambah Model" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("model-form"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
