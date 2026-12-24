import { describe, expect, it } from "vitest";
import {
  browserName,
  cleanPath,
  fingerprintOf,
  firstFrame,
  parseReport,
  scrubText,
} from "./report.ts";

describe("scrubText", () => {
  it("removes personal data and tokens", () => {
    const text =
      "Gagal untuk denny@deera.id di https://x.id/a?token=abc hp 0812-3456-7890 eyJhbGciOiJIUzI1NiJ9.e30.sig";
    expect(scrubText(text)).toBe("Gagal untuk [email] di https://x.id/a hp [angka] [token]");
  });

  it("keeps short numbers like line numbers or sizes", () => {
    expect(scrubText("Cannot read 'x' of undefined at 12")).toBe(
      "Cannot read 'x' of undefined at 12",
    );
  });
});

describe("cleanPath", () => {
  it("drops the query and hides ids", () => {
    expect(cleanPath("/gajian/3f2a9c10-1234?tab=ringkasan#x")).toBe("/gajian/:id");
    expect(cleanPath("/code/D-07-OSK")).toBe("/code/:id");
    expect(cleanPath("/catalog")).toBe("/catalog");
  });

  it("refuses anything that is not a path", () => {
    expect(cleanPath("https://evil.example/x")).toBeNull();
    expect(cleanPath(42)).toBeNull();
  });
});

describe("browserName", () => {
  it("names the browser family and marks phones", () => {
    const android =
      "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
    expect(browserName(android)).toBe("Chrome (HP)");
    expect(browserName("Mozilla/5.0 (Windows NT 10.0) Firefox/133.0")).toBe("Firefox");
    expect(browserName(null)).toBe("Lainnya");
  });
});

describe("firstFrame", () => {
  it("ignores build hashes and line numbers", () => {
    const a = "TypeError: x\n    at render (https://pos.deera.id/assets/index-AbC123xy.js:10:20)";
    const b = "TypeError: x\n    at render (https://pos.deera.id/assets/index-ZzZ999qq.js:88:4)";
    expect(firstFrame(a)).toBe(firstFrame(b));
    expect(firstFrame(a)).toBe("at render (https://pos.deera.id/assets/index.js)");
  });
});

describe("parseReport", () => {
  it("accepts a known app and trims long text", () => {
    const report = parseReport({
      app: "pos",
      source: "react",
      message: ` ${"x".repeat(900)} `,
      stack: "s",
      path: "/riwayat",
    });
    expect(report.app).toBe("pos");
    expect(report.source).toBe("react");
    expect(report.message).toHaveLength(500);
    expect(report.path).toBe("/riwayat");
  });

  it("falls back to error for an unknown source", () => {
    expect(parseReport({ app: "studio", source: "x", message: "m" }).source).toBe("error");
  });

  it("refuses an unknown app or an empty message", () => {
    expect(() => parseReport({ app: "lain", message: "m" })).toThrow("aplikasi tidak dikenal");
    expect(() => parseReport({ app: "pos", message: "  " })).toThrow("Pesan error kosong");
    expect(() => parseReport(null)).toThrow();
  });
});

describe("fingerprintOf", () => {
  it("groups the same error across builds and changing numbers", async () => {
    const one = parseReport({
      app: "pos",
      message: "Gagal simpan 12 item",
      stack: "Error\n    at save (https://pos.deera.id/assets/index-AbC123xy.js:1:2)",
    });
    const two = parseReport({
      app: "pos",
      message: "Gagal simpan 3 item",
      stack: "Error\n    at save (https://pos.deera.id/assets/index-QwE456rt.js:9:9)",
    });
    expect(await fingerprintOf(one)).toBe(await fingerprintOf(two));
    expect(await fingerprintOf(one)).toMatch(/^[0-9a-f]{32}$/);
  });

  it("keeps different apps apart", async () => {
    const pos = parseReport({ app: "pos", message: "boom" });
    const admin = parseReport({ app: "admin", message: "boom" });
    expect(await fingerprintOf(pos)).not.toBe(await fingerprintOf(admin));
  });
});
