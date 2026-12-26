import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const createMock = vi.fn();
vi.mock("../hooks", () => ({
  useMessageTemplatesQuery: () => ({ data: [], isLoading: false }),
  useCreateMessageTemplateMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateMessageTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteMessageTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const { default: BlastTemplatePicker } = await import("./BlastTemplatePicker");

beforeEach(() => vi.clearAllMocks());

describe("BlastTemplatePicker", () => {
  it("membuat template baru lewat Modal Aurum", async () => {
    createMock.mockResolvedValue({});
    render(<BlastTemplatePicker onPick={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Template Baru" }));
    expect(screen.getByRole("dialog", { name: "Template Baru" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nama Template"), { target: { value: "Sapa" } });
    fireEvent.change(screen.getByLabelText("Isi Pesan"), { target: { value: "Halo {nama}" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Template" }));
    await waitFor(() =>
      expect(createMock).toHaveBeenCalledWith({ nama: "Sapa", pesan: "Halo {nama}" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("menutup modal lewat tombol Tutup", () => {
    render(<BlastTemplatePicker onPick={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Template Baru" }));
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
