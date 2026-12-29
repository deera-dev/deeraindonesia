import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSwipe } from "./useSwipe";

function Area({ onSwipe }: { onSwipe: (delta: 1 | -1) => void }) {
  return <div data-testid="area" {...useSwipe(onSwipe)} />;
}

function swipe(from: [number, number], to: [number, number], fingers = 1) {
  const area = screen.getByTestId("area");
  const start = { clientX: from[0], clientY: from[1] };
  fireEvent.touchStart(area, { touches: Array(fingers).fill(start) });
  fireEvent.touchEnd(area, { changedTouches: [{ clientX: to[0], clientY: to[1] }] });
}

describe("useSwipe", () => {
  it("reports the next photo for a move to the left and the previous one to the right", () => {
    const onSwipe = vi.fn();
    render(<Area onSwipe={onSwipe} />);
    swipe([300, 100], [200, 110]);
    swipe([200, 100], [300, 90]);
    expect(onSwipe.mock.calls).toEqual([[1], [-1]]);
  });

  it("ignores taps, page scrolling and pinches", () => {
    const onSwipe = vi.fn();
    render(<Area onSwipe={onSwipe} />);
    swipe([300, 100], [290, 100]);
    swipe([300, 100], [240, 300]);
    swipe([300, 100], [100, 100], 2);
    expect(onSwipe).not.toHaveBeenCalled();
  });
});
