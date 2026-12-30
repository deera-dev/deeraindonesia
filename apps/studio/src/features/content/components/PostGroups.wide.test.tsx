import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

const run = vi.hoisted(() => vi.fn());
vi.mock("./usePostActions", () => ({
  usePostActions: () => ({
    main: { label: "Posting", run, busy: false },
    published: false,
    instagram: { state: { status: "idle" } },
  }),
}));
vi.mock("./PostSheet", () => ({
  PostSheet: ({ post, onClose }) => (
    <button type="button" onClick={onClose}>
      sheet {post.id}
    </button>
  ),
}));

import { PostGroups } from "./PostGroups";

const post = (id: string, over = {}) => ({
  id,
  product_kode: `D-${id}`,
  image_urls: [],
  content_type: "feed_single",
  theme: null,
  caption: `Caption ${id}`,
  hashtags: [],
  scheduled_at: null,
  status: "draft",
  published_at: null,
  error_message: null,
  created_at: "2026-12-01T00:00:00Z",
  ...over,
});

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("PostGroups on a laptop", () => {
  it("opens a post from its line and closes it again; the button only runs its action", async () => {
    render(<PostGroups posts={[post("1"), post("2")] as never} now={new Date()} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Posting" })[0] as HTMLElement);
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/^sheet/)).toBeNull();
    await userEvent.click(screen.getByText("Caption 2"));
    await userEvent.click(screen.getByText("sheet 2"));
    expect(screen.queryByText(/^sheet/)).toBeNull();
  });
});
