import { describe, expect, it, vi } from "vitest";
import {
  KLING_ENDPOINT,
  klingInput,
  MERGE_ENDPOINT,
  parseVideoStartRequest,
  parseVideoStatusRequest,
  reconcileVideo,
  videoUrlOf,
} from "./video.ts";

const job = (over = {}) => ({
  requestId: "r1",
  sourceUrl: "https://img/a.jpg",
  status: "queued",
  clipUrl: null,
  ...over,
});

describe("parseVideoStartRequest", () => {
  it("accepts photos and a prompt, defaulting to 5 seconds", () => {
    expect(
      parseVideoStartRequest({ sourceImageUrls: ["https://img/a.jpg"], prompt: " jalan pelan " }),
    ).toEqual({
      sourceImageUrls: ["https://img/a.jpg"],
      prompt: "jalan pelan",
      durationPerClipSeconds: 5,
    });
  });

  it("rejects bad input with clear messages", () => {
    expect(() => parseVideoStartRequest({ prompt: "x" })).toThrow("minimal 1 foto");
    expect(() =>
      parseVideoStartRequest({ sourceImageUrls: Array(11).fill("https://a"), prompt: "x" }),
    ).toThrow("Maksimal 10 foto");
    expect(() => parseVideoStartRequest({ sourceImageUrls: ["nope"], prompt: "x" })).toThrow(
      "tidak valid",
    );
    expect(() => parseVideoStartRequest({ sourceImageUrls: ["https://a"], prompt: " " })).toThrow(
      "Tulis gerakan video dulu.",
    );
    expect(() =>
      parseVideoStartRequest({
        sourceImageUrls: ["https://a"],
        prompt: "x",
        durationPerClipSeconds: 20,
      }),
    ).toThrow("Durasi tiap klip harus 3 sampai 15 detik.");
  });
});

describe("parseVideoStatusRequest", () => {
  it("keeps valid jobs and the merge id", () => {
    expect(parseVideoStatusRequest({ clipJobs: [job()], mergeRequestId: "m1" })).toEqual({
      clipJobs: [{ ...job(), errorMessage: null }],
      mergeRequestId: "m1",
    });
  });

  it("rejects broken job data", () => {
    expect(() => parseVideoStatusRequest({ clipJobs: [] })).toThrow("tidak valid");
    expect(() => parseVideoStatusRequest({ clipJobs: [job({ status: "x" })] })).toThrow(
      "tidak valid",
    );
  });
});

describe("helpers", () => {
  it("builds the Kling input and reads video urls", () => {
    expect(klingInput("https://a", "p", 5)).toEqual({
      prompt: "p",
      start_image_url: "https://a",
      duration: "5",
      generate_audio: false,
    });
    expect(videoUrlOf({ video: { url: "https://v.mp4" } })).toBe("https://v.mp4");
    expect(videoUrlOf({})).toBeNull();
  });
});

describe("reconcileVideo", () => {
  const done = (url) => ({ state: "completed", data: { video: { url } } });

  it("keeps waiting while clips run", async () => {
    const check = vi.fn(async () => ({ state: "pending" }));
    const res = await reconcileVideo(
      { clipJobs: [job()], mergeRequestId: null },
      {
        check,
        submitMerge: vi.fn(),
      },
    );
    expect(check).toHaveBeenCalledWith(KLING_ENDPOINT, "r1");
    expect(res.videoStatus).toBe("processing");
    expect(res.clipJobs[0].status).toBe("processing");
  });

  it("finishes right away with one clip", async () => {
    const res = await reconcileVideo(
      { clipJobs: [job()], mergeRequestId: null },
      {
        check: async () => done("https://c1.mp4"),
        submitMerge: vi.fn(),
      },
    );
    expect(res).toMatchObject({ videoStatus: "completed", videoUrl: "https://c1.mp4" });
  });

  it("merges several finished clips in order", async () => {
    const submitMerge = vi.fn(async () => "m1");
    const res = await reconcileVideo(
      {
        clipJobs: [
          job({ status: "completed", clipUrl: "https://c1.mp4" }),
          job({ requestId: "r2" }),
        ],
        mergeRequestId: null,
      },
      { check: async () => done("https://c2.mp4"), submitMerge },
    );
    expect(submitMerge).toHaveBeenCalledWith(["https://c1.mp4", "https://c2.mp4"]);
    expect(res).toMatchObject({ videoStatus: "processing", mergeRequestId: "m1" });
  });

  it("fails when a clip fails or the merge cannot start", async () => {
    const failedClip = await reconcileVideo(
      { clipJobs: [job()], mergeRequestId: null },
      {
        check: async () => ({ state: "failed", error: "ditolak" }),
        submitMerge: vi.fn(),
      },
    );
    expect(failedClip.videoStatus).toBe("failed");
    expect(failedClip.errorMessage).toContain("ditolak");

    const mergeError = await reconcileVideo(
      {
        clipJobs: [
          job({ status: "completed", clipUrl: "https://c1.mp4" }),
          job({ requestId: "r2", status: "completed", clipUrl: "https://c2.mp4" }),
        ],
        mergeRequestId: null,
      },
      {
        check: vi.fn(),
        submitMerge: async () => {
          throw new Error("merge penuh");
        },
      },
    );
    expect(mergeError).toMatchObject({ videoStatus: "failed", errorMessage: "merge penuh" });
  });

  it("follows the merge job", async () => {
    const input = {
      clipJobs: [job({ status: "completed", clipUrl: "https://c1.mp4" })],
      mergeRequestId: "m1",
    };
    const check = vi.fn(async () => ({ state: "pending" }));
    expect((await reconcileVideo(input, { check, submitMerge: vi.fn() })).videoStatus).toBe(
      "processing",
    );
    expect(check).toHaveBeenCalledWith(MERGE_ENDPOINT, "m1");
    const finished = await reconcileVideo(input, {
      check: async () => done("https://final.mp4"),
      submitMerge: vi.fn(),
    });
    expect(finished).toMatchObject({ videoStatus: "completed", videoUrl: "https://final.mp4" });
    const failed = await reconcileVideo(input, {
      check: async () => ({ state: "failed", error: "rusak" }),
      submitMerge: vi.fn(),
    });
    expect(failed).toMatchObject({ videoStatus: "failed", errorMessage: "rusak" });
  });
});
