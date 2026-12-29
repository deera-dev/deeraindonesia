import { describe, expect, it } from "vitest";
import { sizedForTemplate } from "./images.ts";

describe("sizedForTemplate", () => {
  it("asks Cloudinary for a smaller JPG", () => {
    expect(sizedForTemplate("https://res.cloudinary.com/deera/image/upload/v1/a/b.png", 800)).toBe(
      "https://res.cloudinary.com/deera/image/upload/c_limit,w_800,q_auto,f_jpg/v1/a/b.png",
    );
  });

  it("leaves other hosts and bad urls alone", () => {
    expect(sizedForTemplate("https://v3b.fal.media/files/x.png", 800)).toBe(
      "https://v3b.fal.media/files/x.png",
    );
    expect(sizedForTemplate("not a url", 800)).toBe("not a url");
    expect(sizedForTemplate("https://res.cloudinary.com/deera/video/upload/x.mp4", 800)).toBe(
      "https://res.cloudinary.com/deera/video/upload/x.mp4",
    );
  });
});
