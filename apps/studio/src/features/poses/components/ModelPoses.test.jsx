import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./PoseForm", () => ({
  PoseForm: ({ modelId }) => <div data-testid={`form-${modelId}`} />,
}));
vi.mock("./PoseCard", () => ({ PoseCard: ({ pose }) => <div>{pose.name}</div> }));

const mockUsePoses = vi.fn();
vi.mock("../hooks", () => ({ usePoses: (id) => mockUsePoses(id) }));

import { ModelPoses } from "./ModelPoses";

describe("ModelPoses", () => {
  it("lists the poses of the model with a count", () => {
    mockUsePoses.mockReturnValue({ poses: [{ id: "p1", name: "Pose A" }], loading: false });
    render(<ModelPoses modelId="m1" modelName="Aisyah" />);
    expect(mockUsePoses).toHaveBeenCalledWith("m1");
    expect(screen.getByRole("heading", { name: "Pose Aisyah (1)" })).toBeInTheDocument();
    expect(screen.getByText("Pose A")).toBeInTheDocument();
  });

  it("shows loading and empty states", () => {
    mockUsePoses.mockReturnValue({ poses: [], loading: true });
    const { rerender } = render(<ModelPoses modelId="m1" modelName="Aisyah" />);
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
    mockUsePoses.mockReturnValue({ poses: [], loading: false });
    rerender(<ModelPoses modelId="m1" modelName="Aisyah" />);
    expect(screen.getByText("Belum ada pose untuk model ini.")).toBeInTheDocument();
  });

  it("opens and closes the add-pose form for this model", () => {
    mockUsePoses.mockReturnValue({ poses: [], loading: false });
    render(<ModelPoses modelId="m1" modelName="Aisyah" />);
    expect(screen.queryByTestId("form-m1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tambah Pose" }));
    expect(screen.getByTestId("form-m1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByTestId("form-m1")).toBeNull();
  });
});
