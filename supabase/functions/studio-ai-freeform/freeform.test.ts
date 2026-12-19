import { describe, expect, it } from "vitest";
import {
  buildFreeformInput,
  EXPIRED_SUBMIT,
  EXPIRED_WAIT,
  endpointFor,
  FREEFORM_EDIT_ENDPOINT,
  FREEFORM_TEXT_ENDPOINT,
  parseFreeformId,
  parseFreeformRequest,
  planFreeformPoll,
} from "./freeform.ts";

describe("parseFreeformRequest", () => {
  it("accepts a prompt and fills defaults", () => {
    expect(parseFreeformRequest({ prompt: "  kopi pagi  " })).toEqual({
      prompt: "kopi pagi",
      referenceImageUrls: [],
      aspectRatio: "1:1",
    });
  });

  it("rejects bad input with clear messages", () => {
    expect(() => parseFreeformRequest({ prompt: " " })).toThrow("Tulis deskripsi gambar dulu.");
    expect(() => parseFreeformRequest({ prompt: "x".repeat(5001) })).toThrow("maksimal 5000");
    expect(() => parseFreeformRequest({ prompt: "x", referenceImageUrls: ["nope"] })).toThrow(
      "Upload ulang",
    );
    expect(() =>
      parseFreeformRequest({
        prompt: "x",
        referenceImageUrls: ["https://a", "https://b", "https://c", "https://d", "https://e"],
      }),
    ).toThrow("maksimal 4");
    expect(() => parseFreeformRequest({ prompt: "x", aspectRatio: "2:1" })).toThrow(
      "Rasio gambar tidak dikenal.",
    );
  });
});

describe("parseFreeformId", () => {
  it("needs a uuid", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(parseFreeformId({ id })).toBe(id);
    expect(() => parseFreeformId({ id: "x" })).toThrow("Gambar tidak ditemukan.");
  });
});

describe("endpoint and input", () => {
  it("uses the edit model only when there are references", () => {
    expect(endpointFor(0)).toBe(FREEFORM_TEXT_ENDPOINT);
    expect(endpointFor(2)).toBe(FREEFORM_EDIT_ENDPOINT);
  });

  it("sends image_urls only when there are references", () => {
    const base = { prompt: "p", referenceImageUrls: [], aspectRatio: "3:4" } as const;
    expect(buildFreeformInput({ ...base, referenceImageUrls: [] }, 7)).toEqual({
      prompt: "p",
      aspect_ratio: "3:4",
      resolution: "2K",
      output_format: "png",
      seed: 7,
    });
    expect(
      buildFreeformInput({ ...base, referenceImageUrls: ["https://a"] }, 7).image_urls,
    ).toEqual(["https://a"]);
  });
});

describe("planFreeformPoll", () => {
  const now = Date.parse("2026-12-19T05:00:00Z");
  const ago = (min: number) => new Date(now - min * 60_000).toISOString();

  it("does nothing for finished rows", () => {
    expect(
      planFreeformPoll({ status: "completed", fal_request_id: "r", created_at: ago(1) }, now),
    ).toEqual({ kind: "none" });
  });

  it("checks fal.ai while a request is running", () => {
    expect(
      planFreeformPoll({ status: "processing", fal_request_id: "r", created_at: ago(5) }, now),
    ).toEqual({ kind: "check" });
  });

  it("expires stuck or slow rows", () => {
    expect(
      planFreeformPoll({ status: "processing", fal_request_id: null, created_at: ago(20) }, now),
    ).toEqual({ kind: "expire", reason: EXPIRED_SUBMIT });
    expect(
      planFreeformPoll({ status: "processing", fal_request_id: null, created_at: ago(5) }, now),
    ).toEqual({ kind: "none" });
    expect(
      planFreeformPoll({ status: "processing", fal_request_id: "r", created_at: ago(61) }, now),
    ).toEqual({ kind: "expire", reason: EXPIRED_WAIT });
  });
});
