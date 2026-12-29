import { describe, expect, it } from "vitest";
import { isAllowedMapsLink } from "./resolve-maps-link.js";

describe("isAllowedMapsLink", () => {
  it("menerima link Google Maps resmi", () => {
    expect(isAllowedMapsLink("https://maps.app.goo.gl/abc123")).toBe(true);
    expect(isAllowedMapsLink("https://www.google.com/maps/place/Toko+A/@-6.2,106.8,17z")).toBe(
      true,
    );
    expect(isAllowedMapsLink("https://maps.google.co.id/maps?q=-6.2,106.8")).toBe(true);
    expect(isAllowedMapsLink("https://goo.gl/maps/xyz")).toBe(true);
    expect(isAllowedMapsLink("https://share.google/abc")).toBe(true);
  });

  it("menolak domain lain yang mirip, http, port, atau link rusak", () => {
    expect(isAllowedMapsLink("https://google.contoh-lain.com/maps")).toBe(false);
    expect(isAllowedMapsLink("https://www.google.com.contoh.id/maps")).toBe(false);
    expect(isAllowedMapsLink("http://www.google.com/maps")).toBe(false);
    expect(isAllowedMapsLink("https://www.google.com:8443/maps")).toBe(false);
    expect(isAllowedMapsLink("https://user@www.google.com/maps")).toBe(false);
    expect(isAllowedMapsLink("bukan link")).toBe(false);
  });
});
