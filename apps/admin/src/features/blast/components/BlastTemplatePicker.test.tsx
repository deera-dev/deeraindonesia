import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

let templates: unknown[] = [];
const createMock = vi.fn();
vi.mock("../hooks", () => ({
  useMessageTemplatesQuery: () => ({ data: templates, isLoading: false }),
  useCreateMessageTemplateMutation: () => ({ mutateAsync: createMock, isPending: false }),
  useUpdateMessageTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteMessageTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

const { default: BlastTemplatePicker } = await import("./BlastTemplatePicker");

beforeEach(() => {
  vi.clearAllMocks();
  templates = [];
});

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

  it("tap template mengirim isi pesan dan namanya, Ubah dan Hapus ada di menu", () => {
    templates = [{ id: "a", nama: "Sapa", pesan: "Halo {{nama}}" }];
    const onPick = vi.fn();
    render(<BlastTemplatePicker onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: /^Sapa/ }));
    expect(onPick).toHaveBeenCalledWith("Halo {{nama}}", "Sapa");
    expect(screen.getByText("Dipakai")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Menu template Sapa" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ubah" }));
    expect(screen.getByLabelText("Isi Pesan")).toHaveValue("Halo {{nama}}");
  });
});
