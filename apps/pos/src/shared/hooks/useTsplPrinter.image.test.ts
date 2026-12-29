import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/tsplImage", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  dataUrlToGray: vi.fn(async () => ({ gray: new Uint8Array(16 * 4).fill(255), w: 16, h: 4 })),
}));

import { dataUrlToGray } from "../lib/tsplImage";
import {
  disconnectPrinter,
  FAST_CHUNK_START,
  useTsplPrinter,
  writeBleFast,
} from "./useTsplPrinter";

function makeChar(props = { writeWithoutResponse: true, write: true }, failOver = Infinity) {
  const writes = [];
  const fn = vi.fn(async (chunk) => {
    if (chunk.length > failOver) throw new Error("GATT: value too long");
    writes.push(chunk.length as never);
  });
  return {
    properties: props,
    writeValueWithoutResponse: fn,
    writeValueWithResponse: fn,
    writeValue: fn,
    writes,
    fn,
  };
}

describe("writeBleFast", () => {
  it("memakai write-without-response dengan paket besar, seluruh data terkirim", async () => {
    const c = makeChar();
    const data = new Uint8Array(1000).fill(7);
    await writeBleFast(c, data);
    expect(c.writes[0]).toBe(FAST_CHUNK_START);
    expect(c.writes.reduce((a, b) => a + b, 0)).toBe(1000);
  });

  it("paket ditolak -> ukuran dibagi dua sampai diterima, tanpa kehilangan byte", async () => {
    const c = makeChar({ writeWithoutResponse: true } as never, 50);
    await writeBleFast(c, new Uint8Array(500));
    expect(Math.max(...c.writes)).toBeLessThanOrEqual(50);
    expect(c.writes.reduce((a, b) => a + b, 0)).toBe(500);
  });

  it("gagal bahkan di 20 byte -> lempar error", async () => {
    const c = makeChar({ writeWithoutResponse: true } as never, 5);
    await expect(writeBleFast(c, new Uint8Array(100))).rejects.toThrow("too long");
  });

  it("tanpa writeWithoutResponse jatuh ke write-with-response", async () => {
    const withResp = vi.fn(async () => {});
    const c = { properties: { write: true }, writeValueWithResponse: withResp };
    await writeBleFast(c, new Uint8Array(10));
    expect(withResp).toHaveBeenCalled();
  });

  it("default tanpa jeda: tidak memanggil setTimeout", async () => {
    const spy = vi.spyOn(globalThis, "setTimeout");
    const c = makeChar();
    await writeBleFast(c, new Uint8Array(1000));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("onProgress dipanggil hingga 1", async () => {
    const c = makeChar();
    const seen = [];
    await writeBleFast(c, new Uint8Array(400), { onProgress: (p) => seen.push(p as never) });
    expect(seen.at(-1)).toBe(1);
  });

  it("forceResponse: true -> pakai writeValueWithResponse meski writeWithoutResponse tersedia", async () => {
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const c = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    await writeBleFast(c, new Uint8Array(50), { forceResponse: true });
    expect(withResp).toHaveBeenCalled();
    expect(withoutResp).not.toHaveBeenCalled();
  });

  it("forceResponse: false (default) -> tetap pakai write-without-response kalau tersedia", async () => {
    const c = makeChar();
    await writeBleFast(c, new Uint8Array(50));
    expect(c.fn).toHaveBeenCalled();
  });

  it("ackEvery: N -> sebagian besar paket write-without-response, tiap paket ke-N pakai write-with-response", async () => {
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const c = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    // chunk 20 (minimum) x 16 byte data -> 4 paket; ackEvery:2 -> paket ke-2 & ke-4 pakai ack
    await writeBleFast(c, new Uint8Array(80), { chunk: 20, ackEvery: 2 });
    expect(withoutResp).toHaveBeenCalledTimes(2);
    expect(withResp).toHaveBeenCalledTimes(2);
  });

  it("ackEvery: 0 (default) -> tidak pernah pakai write-with-response sama sekali selama writeWithoutResponse tersedia", async () => {
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const c = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    await writeBleFast(c, new Uint8Array(80), { chunk: 20 });
    expect(withoutResp).toHaveBeenCalledTimes(4);
    expect(withResp).not.toHaveBeenCalled();
  });

  it("ackEvery dgn delay -> jeda TIDAK dipakai pada paket sinkron (writeValueWithResponse sudah nunggu ack-nya sendiri)", async () => {
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const c = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    await writeBleFast(c, new Uint8Array(80), { chunk: 20, ackEvery: 2, delay: 5 });
    // 4 paket, 2 fire-and-forget (ke-1 & ke-3) -> jeda cuma stlh paket
    // fire-and-forget yg BUKAN paket terakhir (ke-1), ke-3 jg bukan terakhir.
    expect(setTimeoutSpy.mock.calls.filter(([, ms]) => ms === 5)).toHaveLength(2);
    setTimeoutSpy.mockRestore();
  });
});

describe("useTsplPrinter.printImageBle", () => {
  const origBt = (navigator as any).bluetooth;
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    if (origBt === undefined) delete (navigator as any).bluetooth;
    else (navigator as any).bluetooth = origBt;
    vi.restoreAllMocks();
  });

  it("tanpa Web Bluetooth -> error & false", async () => {
    delete (navigator as any).bluetooth;
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc");
    });
    expect(ok).toBe(false);
    expect(result.current.error).toMatch(/Bluetooth belum bisa dipakai/);
  });

  it("alur lengkap: connect, kirim stream TSPL BITMAP, koneksi disimpan lalu diputus saat idle", async () => {
    const char = makeChar();
    const disconnect = vi.fn();
    const server = {
      device: { gatt: { disconnect } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        paperWidthMm: "78",
        algorithm: "binary",
      });
    });
    expect(ok).toBe(true);
    const sent = char.writes.reduce((a, b) => a + b, 0);
    expect(sent).toBeGreaterThan(8);
    expect(disconnect).not.toHaveBeenCalled();
    disconnectPrinter();
    expect(disconnect).toHaveBeenCalled();
    expect(result.current.error).toBeNull();
    expect(result.current.timing).toMatch(/kirim/);
  });

  it("cetak kedua memakai koneksi yang sama (tanpa dialog pilih perangkat lagi)", async () => {
    const char = makeChar();
    const server = {
      device: { id: "dev-1", gatt: { connected: true, disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    const requestDevice = vi.fn(async () => ({
      id: "dev-1",
      gatt: { connect: async () => server },
    }));
    (navigator as any).bluetooth = { requestDevice };
    const { result } = renderHook(() => useTsplPrinter());
    for (let i = 0; i < 2; i++) {
      await act(async () => {
        await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
      });
    }
    expect(requestDevice).toHaveBeenCalledTimes(1);
    disconnectPrinter();
  });

  it("printer yang pernah dipilih disambung langsung lewat getDevices (tanpa dialog)", async () => {
    disconnectPrinter();
    localStorage.setItem("deera-bt-printer-id", "dev-9");
    const char = makeChar();
    const server = {
      device: { gatt: { connected: false, disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    const requestDevice = vi.fn();
    (navigator as any).bluetooth = {
      requestDevice,
      getDevices: vi.fn(async () => [{ id: "dev-9", gatt: { connect: async () => server } }]),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(ok).toBe(true);
    expect(requestDevice).not.toHaveBeenCalled();
    disconnectPrinter();
    localStorage.removeItem("deera-bt-printer-id");
  });

  it("pengguna batal memilih perangkat (NotFoundError) -> false tanpa pesan error", async () => {
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => {
        const e = new Error("cancel");
        e.name = "NotFoundError";
        throw e;
      }),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("x");
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("printer tersambung tapi tidak punya service yang dikenali sama sekali -> error jelas ditampilkan, BEDA dari batal pilih perangkat", async () => {
    const getPrimaryService = vi.fn(async () => {
      const e = new Error("No Services matching UUID found");
      e.name = "NotFoundError";
      throw e;
    });
    const server = { device: { gatt: { disconnect: vi.fn() } }, getPrimaryService };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("x");
    });
    expect(ok).toBe(false);
    expect(result.current.error).toMatch(/Printer ini belum dikenali aplikasi/);
    expect(getPrimaryService).toHaveBeenCalledTimes(3); // dicoba FF00, FFE0, lalu ISSC UART
  });

  it("printer tanpa FF00 tapi punya FFE0 (modul HM-10/HM-11) -> tetap konek & print lewat fallback", async () => {
    const char = makeChar();
    const getPrimaryService = vi.fn(async (uuid) => {
      if (uuid.includes("ffe0")) return { getCharacteristics: async () => [char] };
      const e = new Error("not found");
      e.name = "NotFoundError";
      throw e;
    });
    const server = { device: { gatt: { disconnect: vi.fn() } }, getPrimaryService };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(ok).toBe(true);
    expect(char.writes.length).toBeGreaterThan(0);
    disconnectPrinter();
  });

  it("printer cuma punya service ISSC/Microchip Transparent UART (49535343-...) -> tetap konek & print, pakai characteristic yang writable (bukan yang notify-only)", async () => {
    const notifyOnlyChar = makeChar({ notify: true } as never);
    const writableChar = makeChar({ write: true, writeWithoutResponse: true });
    const getPrimaryService = vi.fn(async (uuid) => {
      if (uuid.startsWith("49535343")) {
        return { getCharacteristics: async () => [notifyOnlyChar, writableChar] };
      }
      const e = new Error("not found");
      e.name = "NotFoundError";
      throw e;
    });
    const server = { device: { gatt: { disconnect: vi.fn() } }, getPrimaryService };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(ok).toBe(true);
    expect(writableChar.writes.length).toBeGreaterThan(0);
    expect(notifyOnlyChar.writes.length).toBe(0);
    disconnectPrinter();
  });
});

describe("useTsplPrinter.printImageBle - pilihan protocol", () => {
  const origBt = (navigator as any).bluetooth;
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    if (origBt === undefined) delete (navigator as any).bluetooth;
    else (navigator as any).bluetooth = origBt;
    vi.restoreAllMocks();
    disconnectPrinter();
  });

  function makeCapturingChar() {
    const chunks: Uint8Array[] = [];
    const fn = vi.fn(async (chunk) => {
      chunks.push(new Uint8Array(chunk));
    });
    return {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: fn,
      writeValueWithResponse: fn,
      writeValue: fn,
      get sent() {
        const total = chunks.reduce((n, c) => n + (c as any).length, 0);
        const out = new Uint8Array(total);
        let off = 0;
        for (const c of chunks) {
          out.set(c, off);
          off += (c as any).length;
        }
        return out;
      },
    };
  }

  it("default (tanpa protocol): tetap kirim perintah TSPL (ASCII 'SIZE'/'BITMAP')", async () => {
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    const text = Array.from(char.sent.subarray(0, 4), (b) => String.fromCharCode(b)).join("");
    expect(text).toBe("SIZE");
  });

  it("protocol: 'escpos' -> kirim perintah ESC/POS (ESC @ lalu GS v 0), bukan teks TSPL", async () => {
    // Gambar putih polos (mock default) kena trim habis (lihat escposImage.js)
    // — pakai gambar gelap di sini spesifik biar ada blok GS v0 utk dicek.
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(16 * 4).fill(0),
      w: 16,
      h: 4,
    });
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
      });
    });
    expect(ok).toBe(true);
    const sent = char.sent;
    expect(Array.from(sent.subarray(0, 2))).toEqual([0x1b, 0x40]);
    expect(Array.from(sent.subarray(2, 6))).toEqual([0x1d, 0x76, 0x30, 0x00]);
  });

  // Eksperimen "diakali kayak TSPL" (November 2026) — cropColumns pangkas
  // kolom kosong kiri-kanan jg lewat ESC $, lihat escposImage.js. Gray
  // 32 dots lebar (4 byte), hanya kolom 8-15 (byte index 1) hitam di
  // SEMUA baris -> satu band, bx0=1,bx1=2.
  function makeNarrowBandGray(w = 32, h = 10) {
    const gray = new Uint8Array(w * h).fill(255);
    for (let r = 0; r < h; r++) {
      for (let c = 8; c < 16; c++) gray[r * w + c] = 0;
    }
    return { gray, w, h };
  }

  it("cropColumns tidak diisi (default) -> TIDAK ada ESC $ sama sekali, ringkasan timing tidak menyebut 'crop'", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce(makeNarrowBandGray());
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
      });
    });
    const sent = Array.from(char.sent);
    const hasEscDollar = sent.some((b, i) => b === 0x1b && sent[i + 1] === 0x24);
    expect(hasEscDollar).toBe(false);
    expect(result.current.timing).not.toContain("crop");
  });

  it("cropColumns: true -> ESC $ muncul diposisikan ke kolom kontennya, ringkasan timing menyebut 'crop'", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce(makeNarrowBandGray());
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        cropColumns: true,
      });
    });
    expect(ok).toBe(true);
    const sent = Array.from(char.sent);
    const dollarAt = sent.findIndex((b, i) => b === 0x1b && sent[i + 1] === 0x24);
    expect(dollarAt).toBeGreaterThan(-1);
    expect(sent[dollarAt + 2] | (sent[dollarAt + 3] << 8)).toBe(8); // bx0(1)*8
    expect(result.current.timing).toContain("crop");
  });

  it("cropColumns: true pada protocol TSPL -> diabaikan (opsi ini khusus ESC/POS, tidak pernah dikirim ke buildImageTspl)", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(16 * 4).fill(0),
      w: 16,
      h: 4,
    });
    const char = makeChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        cropColumns: true,
      });
    });
    expect(ok).toBe(true);
  });

  // BUG FIX (November 2026, laporan admin: "struk ESC/POS kepotong di
  // kanan, padahal ukuran dan kertas sama persis dgn printer TSPL
  // sebelumnya") — root cause: tanpa paperWidthMm eksplisit, ESC/POS ikut
  // preset TSPL (78mm = 623 dots), padahal spek lebar cetak printer struk
  // ESC/POS (CASHCOW dkk, 203dpi) beda dari printer label TSPL — standarnya
  // 384/576 dots utk 58mm/80mm, lihat ESCPOS_PAPER_WIDTHS.
  it("protocol: 'escpos' tanpa paperWidthMm eksplisit -> pakai preset ESC/POS 80mm = 576 dots (BUKAN preset TSPL 78mm = 623 dots)", async () => {
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
      });
    });
    expect(dataUrlToGray).toHaveBeenLastCalledWith("data:image/png;base64,abc", 576);
  });

  it("protocol default 'tspl' tanpa paperWidthMm eksplisit -> tetap 78mm = 623 dots (tidak berubah)", async () => {
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(dataUrlToGray).toHaveBeenLastCalledWith("data:image/png;base64,abc", 623);
  });

  it("protocol: 'escpos' dgn paperWidthMm='58' -> pakai preset ESC/POS 58mm = 384 dots", async () => {
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        paperWidthMm: "58",
      });
    });
    expect(dataUrlToGray).toHaveBeenLastCalledWith("data:image/png;base64,abc", 384);
  });

  it("protocol: 'escpos' tapi paperWidthMm='78' (key TSPL, bukan milik ESC/POS) -> jatuh ke default ESC/POS 576 dots, bukan 623", async () => {
    const char = makeCapturingChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        paperWidthMm: "78",
      });
    });
    expect(dataUrlToGray).toHaveBeenLastCalledWith("data:image/png;base64,abc", 576);
  });

  it("protocol: 'escpos' -> putus koneksi SEGERA setelah print sukses (bukan idle-cache 60dtk spt TSPL)", async () => {
    const char = makeCapturingChar();
    const disconnect = vi.fn();
    const server = {
      device: { gatt: { disconnect } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
      });
    });
    expect(ok).toBe(true);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("protocol default 'tspl' -> TIDAK putus segera (tetap idle-cache spt sebelumnya)", async () => {
    const char = makeCapturingChar();
    const disconnect = vi.fn();
    const server = {
      device: { gatt: { disconnect } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(ok).toBe(true);
    expect(disconnect).not.toHaveBeenCalled();
  });

  it("protocol: 'escpos' dgn ackEvery:8 -> fire-and-forget utk sebagian besar paket, tapi tiap 8 paket paksa writeValueWithResponse sbg titik sinkron", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 20).fill(0),
      w: 800,
      h: 20,
    });
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const char = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        ackEvery: 8,
      });
    });
    expect(ok).toBe(true);
    expect(withResp).toHaveBeenCalled();
    expect(withoutResp).toHaveBeenCalled();
  });

  // Eksperimen kecepatan selesai (November 2026) — admin uji langsung di
  // printer fisik: ackEvery 128 paling konsisten aman & tercepat, dipatok
  // jadi ACK_EVERY_DEFAULT (lihat catatan di useTsplPrinter.js). UI
  // pemilihnya sudah dicabut (Struk.jsx) — opsi `ackEvery`/`chunkSize` di
  // printImageBle() tetap ada sbg kemampuan internal (dipakai test ini &
  // test override eksplisit di atas), cuma sudah tidak diexpose ke admin.
  it("protocol: 'escpos' tanpa ackEvery eksplisit -> pakai ACK_EVERY_DEFAULT (128), bukan lagi 8", async () => {
    // Paket harus > 128 biar ada minimal 1 titik sinkron yg kena diuji —
    // gambar gelap besar (800x300) ~2014B/180B ≈ 167 paket utk kasus lama
    // (20 baris) cuma ~12 paket, kurang dari 128.
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 300).fill(0),
      w: 800,
      h: 300,
    });
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const char = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
      });
    });
    expect(ok).toBe(true);
    expect(withResp).toHaveBeenCalled();
    expect(withoutResp).toHaveBeenCalled();
    expect(result.current.timing).toContain("ack/128");
  });

  it("opsi ackEvery eksplisit -> dipakai apa adanya, BUKAN ACK_EVERY_DEFAULT (mis. ackEvery:1 -> SEMUA paket jadi titik sinkron)", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 20).fill(0),
      w: 800,
      h: 20,
    });
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const char = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        ackEvery: 1,
      });
    });
    expect(ok).toBe(true);
    expect(withResp).toHaveBeenCalled();
    expect(withoutResp).not.toHaveBeenCalled(); // ackEvery:1 -> tiap paket adalah titik sinkron
  });

  it("ringkasan timing (ditampilkan ke admin) menyebut ackEvery yang dipakai, utk protocol ESC/POS", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(16 * 4).fill(255),
      w: 16,
      h: 4,
    });
    const char = makeChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        ackEvery: 16,
      });
    });
    expect(result.current.timing).toContain("ack/16");
  });

  // Eksperimen ukuran paket (November 2026, admin: "kayanya ack ga ngaruh
  // deh ... sekalian eksperiment ukuran paket juga") — bottleneck terduga
  // overhead per-paket, satu2nya cara ngurangin itu adalah paket lebih
  // besar (lebih sedikit panggilan writeValue*).
  it("opsi chunkSize eksplisit -> dipakai apa adanya, BUKAN default 180 (paket maksimal ikut nilai yg di-override)", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 20).fill(0),
      w: 800,
      h: 20,
    });
    const char = makeChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        chunkSize: 300,
      });
    });
    expect(ok).toBe(true);
    expect(Math.max(...char.writes)).toBe(300);
  });

  it("ringkasan timing (ditampilkan ke admin) menyebut ukuran paket yang dipakai, utk protocol ESC/POS", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(16 * 4).fill(255),
      w: 16,
      h: 4,
    });
    const char = makeChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    await act(async () => {
      await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
        chunkSize: 260,
      });
    });
    expect(result.current.timing).toContain("paket/260B");
  });

  it("protocol default 'tspl' -> chunkSize tanpa override tetap FAST_CHUNK_START (180), tidak terpengaruh", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 20).fill(0),
      w: 800,
      h: 20,
    });
    const char = makeChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(ok).toBe(true);
    expect(Math.max(...char.writes)).toBe(FAST_CHUNK_START);
  });

  it("protocol default 'tspl' -> tetap pakai write-without-response (tidak dipaksa pakai ack)", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 20).fill(0),
      w: 800,
      h: 20,
    });
    const withoutResp = vi.fn(async () => {});
    const withResp = vi.fn(async () => {});
    const char = {
      properties: { writeWithoutResponse: true, write: true },
      writeValueWithoutResponse: withoutResp,
      writeValueWithResponse: withResp,
    };
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", { algorithm: "binary" });
    });
    expect(ok).toBe(true);
    expect(withoutResp).toHaveBeenCalled();
    expect(withResp).not.toHaveBeenCalled();
  });

  it("protocol: 'escpos' -> tetap paket default (180B) — 512B sempat dicoba lalu dibatalkan krn bikin GATT disconnect di printer admin", async () => {
    vi.mocked(dataUrlToGray).mockResolvedValueOnce({
      gray: new Uint8Array(800 * 20).fill(0),
      w: 800,
      h: 20,
    });
    const char = makeChar();
    const server = {
      device: { gatt: { disconnect: vi.fn() } },
      getPrimaryService: async () => ({ getCharacteristics: async () => [char] }),
    };
    (navigator as any).bluetooth = {
      requestDevice: vi.fn(async () => ({ gatt: { connect: async () => server } })),
    };
    const { result } = renderHook(() => useTsplPrinter());
    let ok;
    await act(async () => {
      ok = await result.current.printImageBle("data:image/png;base64,abc", {
        algorithm: "binary",
        protocol: "escpos",
      });
    });
    expect(ok).toBe(true);
    expect(Math.max(...char.writes)).toBe(FAST_CHUNK_START);
  });
});
