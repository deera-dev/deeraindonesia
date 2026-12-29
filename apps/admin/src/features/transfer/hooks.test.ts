import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  downloadTransferSuratJalan,
  readTransferDraft,
  shareTransferSuratJalan,
  suratJalanLogoUrls,
  useTransferDraftActions,
  useTransferSuratJalan,
} from "./hooks";
import { useTransferDraftStore } from "./store";

const pdfMocks = vi.hoisted(() => ({ download: vi.fn(), share: vi.fn() }));
vi.mock("@deera/shared/lib/suratJalanPdf", () => ({
  SURAT_JALAN_LOGOS: { mark: { src: "/m.png" }, word: { src: "/w.png" } },
  downloadSuratJalanPdf: (...a) => pdfMocks.download(...a),
  shareSuratJalanPdf: (...a) => pdfMocks.share(...a),
}));

const EMPTY = {
  fromLoc: undefined,
  toLoc: undefined,
  notes: undefined,
  selected: undefined,
  useCustomToLoc: undefined,
  customToLocText: undefined,
};

beforeEach(() => {
  useTransferDraftStore.setState({ ...EMPTY });
});

describe("readTransferDraft", () => {
  it("mengembalikan snapshot state terkini tanpa hook", () => {
    useTransferDraftStore.setState({
      fromLoc: "gudang",
      selected: [{ kode: "D-01" } as never],
    } as never);

    const draft = readTransferDraft();

    expect(draft.fromLoc).toBe("gudang");
    expect(draft.selected).toEqual([{ kode: "D-01" }]);
  });

  it("mengembalikan field EMPTY saat store kosong", () => {
    const draft = readTransferDraft();
    expect(draft.fromLoc).toBeUndefined();
    expect(draft.selected).toBeUndefined();
  });
});

describe("useTransferDraftActions", () => {
  it("saveDraft menyimpan ke store", () => {
    const { result } = renderHook(() => useTransferDraftActions());

    act(() => {
      result.current.saveDraft({ fromLoc: "cideng", notes: "pindah" });
    });

    expect(useTransferDraftStore.getState().fromLoc).toBe("cideng");
    expect(useTransferDraftStore.getState().notes).toBe("pindah");
  });

  it("clearDraft menghapus semua field", () => {
    useTransferDraftStore.setState({ fromLoc: "gudang", notes: "test" });
    const { result } = renderHook(() => useTransferDraftActions());

    act(() => {
      result.current.clearDraft();
    });

    expect(useTransferDraftStore.getState().fromLoc).toBeUndefined();
    expect(useTransferDraftStore.getState().notes).toBeUndefined();
  });
});

describe("surat jalan transfer hooks", () => {
  const t = {
    transfer_no: "SJ-9",
    from_location: "gudang",
    to_location: "cideng",
    status: "pending",
    created_at: "2026-12-20T03:00:00.000Z",
    items: [
      { kode: "B", size: "Midi", qty: 1 },
      { kode: "A", size: "Midi", qty: 2 },
    ],
  };

  it("useTransferSuratJalan memakai urutan produk", () => {
    const { result } = renderHook(() =>
      useTransferSuratJalan(t as never, [{ kode: "B" }, { kode: "A" }]),
    );
    expect(result.current!.groups.map((g) => g.kode)).toEqual(["B", "A"]);
    expect(result.current!.totalQty).toBe(3);
  });

  it("useTransferSuratJalan null kalau transfer kosong", () => {
    const { result } = renderHook(() => useTransferSuratJalan(null, undefined));
    expect(result.current).toBeNull();
  });

  it("alamat logo tersedia", () => {
    expect(suratJalanLogoUrls.mark).toBeTruthy();
    expect(suratJalanLogoUrls.word).toBeTruthy();
  });

  it("unduh dan bagikan meneruskan spec ke shared", async () => {
    pdfMocks.download.mockResolvedValue("downloaded");
    pdfMocks.share.mockResolvedValue("shared");
    const { result } = renderHook(() => useTransferSuratJalan(t as never, []));
    await downloadTransferSuratJalan(result.current as never);
    expect(pdfMocks.download.mock.calls[0][1]).toBe("surat-jalan-SJ-9.pdf");
    await shareTransferSuratJalan(result.current as never);
    expect(pdfMocks.share.mock.calls[0][2]).toMatch(/^Surat Jalan DEERA\nSJ-9/);
  });
});
