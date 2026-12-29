import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@deera/shared/features/products/hooks", () => ({ useProducts: () => ({ products: [] }) }));
const createMock = vi.fn();
vi.mock("../hooks", () => ({
  useCreateCampaignMutation: () => ({ mutateAsync: createMock, isPending: false }),
}));
vi.mock("./BlastTemplatePicker", () => ({
  default: ({ onPick }) => (
    <button type="button" onClick={() => onPick("Halo {{nama}} ", "Sapa")}>
      Template Sapa
    </button>
  ),
}));
const TARGET = { key: "toko:a", source: "toko", contactId: "a", nama: "Toko A", noHp: "0811" };
vi.mock("./BlastTargetPicker", () => ({
  default: ({ onSelectMany }) => (
    <button type="button" onClick={() => onSelectMany([TARGET])}>
      Pilih semua
    </button>
  ),
}));

const { default: BlastCreateForm } = await import("./BlastCreateForm");

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  createMock.mockResolvedValue({ id: "baru" });
});

describe("BlastCreateForm", () => {
  it("template, lanjut, semua, buat: 4 tap tanpa mengetik nama", async () => {
    const onCreated = vi.fn();
    render(<BlastCreateForm onCreated={onCreated} />);
    click("Template Sapa");
    const nama = (screen.getByLabelText("Nama di riwayat") as HTMLInputElement).value;
    expect(nama).toMatch(/^Sapa \d/);
    click("Lanjut Pilih Penerima");
    click("Pilih semua");
    expect(screen.getByText("1 penerima")).toBeInTheDocument();
    click("Buat");
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith({ id: "baru" }));
    expect(createMock).toHaveBeenCalledWith({
      nama,
      productKodes: [],
      message: "Halo {{nama}}",
      targets: [TARGET],
    });
  });

  it("nama yang sudah diketik sendiri tidak ditimpa template", () => {
    render(<BlastCreateForm />);
    fireEvent.change(screen.getByLabelText("Nama di riwayat"), { target: { value: "Promo" } });
    click("Template Sapa");
    expect(screen.getByLabelText("Nama di riwayat")).toHaveValue("Promo");
  });

  it("tanpa pesan atau penerima tetap ditolak dengan pesan yang jelas", () => {
    render(<BlastCreateForm />);
    fireEvent.change(screen.getByLabelText("Nama di riwayat"), { target: { value: "Promo" } });
    click("Lanjut Pilih Penerima");
    expect(screen.getByRole("alert")).toHaveTextContent("Pesan wajib diisi");
    click("Template Sapa");
    click("Lanjut Pilih Penerima");
    click("Buat");
    expect(screen.getByRole("alert")).toHaveTextContent("Pilih minimal satu penerima.");
    expect(createMock).not.toHaveBeenCalled();
  });
});
