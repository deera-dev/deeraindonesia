import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockNavigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));

const products = [
  { kode: "D-118-RTW", warna: ["HITAM", "NAVY"], image: "a.jpg" },
  { kode: "D-90-SFN", warna: ["MAROON"], image: "b.jpg" },
];
const mockStart = vi.fn();
const mockUpload = vi.hoisted(() => vi.fn());
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: mockUpload,
  friendlyMediaErrorMessage: () => "Upload gagal.",
}));
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const search = (term: string) => products.filter((p) => p.kode.includes(term));
  return {
    ...actual,
    useProductSearch: (term: string) => ({
      products: search(term),
      searching: false,
      error: null,
    }),
    useProductByKode: (kode: string | null) => {
      const product = products.find((p) => p.kode === kode) ?? null;
      return { product, missing: !!kode && !product, error: null };
    },
    useStartGenerate: () => ({ start: mockStart, starting: false }),
    useHasBackPose: () => true,
  };
});
vi.mock("../../history", () => ({
  filterUngenerated: (list: { kode: string }[], q: string) =>
    list.filter((p) => p.kode.includes(q)),
  useUngeneratedProducts: () => ({ products: [{ kode: "D-90-SFN", image: "b.jpg" }] }),
}));
vi.mock("../../reuse", () => ({
  ReuseCard: ({ kode }: { kode: string }) => <div data-testid="reuse">{kode}</div>,
}));
vi.mock("./LookCard", () => ({ LookCard: () => <div data-testid="look" /> }));
vi.mock("./GenerateProgress", () => ({
  GenerateProgress: ({ setId, onFinished }) => (
    <button type="button" data-testid="progress" onClick={onFinished}>
      {setId}
    </button>
  ),
}));

import GeneratePage from "./GeneratePage";

beforeEach(() => vi.clearAllMocks());

describe("GeneratePage", () => {
  it("starts with product photos, the ones without AI photos first", () => {
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    const waiting = screen.getByRole("region", { name: "Belum punya foto" });
    expect(waiting).toHaveTextContent("D-90-SFN");
    expect(waiting).not.toHaveTextContent("D-118-RTW");
    expect(screen.getByRole("region", { name: "Semua produk" })).toHaveTextContent("D-118-RTW");
    expect(screen.queryByRole("button", { name: "Generate" })).not.toBeInTheDocument();
  });

  it("shows the photo board for a tapped product and lets the user change it", () => {
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "D-118-RTW" }));
    expect(screen.getByText("2 warna")).toBeInTheDocument();
    expect(screen.getByTestId("reuse")).toHaveTextContent("D-118-RTW");
    expect(screen.getByLabelText("Foto Depan")).toBeInTheDocument();
    expect(screen.queryByLabelText("Foto Depan NAVY")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "HITAM" }));
    fireEvent.click(screen.getByRole("button", { name: "Tambah warna" }));
    fireEvent.click(screen.getByRole("button", { name: "NAVY" }));
    expect(screen.getByLabelText("Foto Depan NAVY")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Ganti produk" }));
    fireEvent.click(screen.getByRole("button", { name: "Batal ganti" }));
    expect(screen.getAllByText("D-118-RTW")).not.toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Ganti produk" }));
    fireEvent.click(screen.getByRole("button", { name: "D-90-SFN" }));
    expect(screen.getByText("1 warna")).toBeInTheDocument();
  });

  it("keeps photos through a cancelled change and empties them for another product", async () => {
    mockUpload.mockResolvedValue({ url: "https://img/front.jpg" });
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    const change = () => fireEvent.click(screen.getByRole("button", { name: "Ganti produk" }));
    const upload = () =>
      fireEvent.change(screen.getByLabelText("Foto Depan"), {
        target: { files: [new File(["x"], "f.jpg", { type: "image/jpeg" })] },
      });

    fireEvent.click(screen.getByRole("button", { name: "Sampel, belum ada kode" }));
    upload();
    expect(screen.getByRole("button", { name: "Ganti produk" })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("button", { name: "Ganti produk" })).toBeEnabled());
    change();
    fireEvent.click(screen.getByRole("button", { name: "Batal ganti" }));
    expect(screen.getByText("Belum ada kode produk")).toBeInTheDocument();
    expect(screen.getByAltText("Depan")).toBeInTheDocument();

    change();
    fireEvent.click(screen.getByRole("button", { name: "D-118-RTW" }));
    expect(screen.getByAltText("Depan")).toBeInTheDocument();
    change();
    expect(screen.getByText(/foto D-118-RTW yang udah masuk dikosongin/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "D-90-SFN" }));
    expect(screen.queryByAltText("Depan")).not.toBeInTheDocument();
  });

  it("opens with the product from the link without starting anything", () => {
    render(<GeneratePage setId={null} productKode="D-118-RTW" onSetIdChange={vi.fn()} />);
    expect(screen.getByText("2 warna")).toBeInTheDocument();
    expect(mockStart).not.toHaveBeenCalled();
  });

  it("says when the code from the link does not exist", () => {
    render(<GeneratePage setId={null} productKode="D-999" onSetIdChange={vi.fn()} />);
    expect(screen.getByText(/Kode D-999 nggak ketemu/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "D-118-RTW" })).toBeInTheDocument();
  });

  it("works for a sample without a code", () => {
    render(<GeneratePage setId={null} onSetIdChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Sampel, belum ada kode" }));
    expect(screen.getByText("Belum ada kode produk")).toBeInTheDocument();
    expect(screen.getByLabelText("Warna foto utama")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ganti produk" }));
    expect(screen.getByRole("button", { name: "D-118-RTW" })).toBeInTheDocument();
  });

  it("shows progress for a running set and opens its result when finished", () => {
    render(<GeneratePage setId="s1" onSetIdChange={vi.fn()} />);
    expect(screen.getByTestId("progress")).toHaveTextContent("s1");
    expect(screen.queryByTestId("look")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("progress"));
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/hasil-foto/$setId",
      params: { setId: "s1" },
      replace: true,
    });
  });
});
