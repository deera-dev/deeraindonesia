import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mounts = vi.hoisted(() => ({ n: 0, text: "" }));
vi.mock("@deera/shared/components/ScanKartuModal", async () => {
  const { useEffect } = await import("react");
  return {
    default: ({ onDetect }) => {
      useEffect(() => {
        mounts.n += 1;
      }, []);
      return (
        <button type="button" onClick={() => onDetect(mounts.text)}>
          kamera
        </button>
      );
    },
  };
});

import KartuScanner from "./KartuScanner";

beforeEach(() => {
  mounts.n = 0;
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

async function detect(text: string) {
  mounts.text = text;
  await act(async () => {
    fireEvent.click(screen.getByText("kamera"));
  });
  act(() => vi.advanceTimersByTime(1500));
}

describe("KartuScanner", () => {
  it("looks for the next card by itself and handles a card still in view once", async () => {
    const onScan = vi.fn(async () => true);
    render(<KartuScanner onScan={onScan} onClose={vi.fn()} lines={[]} />);
    await detect("a");
    expect(mounts.n).toBe(2);
    await detect("a");
    await detect("b");
    expect(onScan.mock.calls).toEqual([["a"], ["b"]]);
  });

  it("tries the same card again after a failed lookup", async () => {
    const onScan = vi.fn(async () => false);
    render(<KartuScanner onScan={onScan} onClose={vi.fn()} lines={[]} />);
    await detect("a");
    await detect("a");
    expect(onScan).toHaveBeenCalledTimes(2);
  });

  it("shows the last three cards and closes from Selesai", () => {
    const onClose = vi.fn();
    render(<KartuScanner onScan={vi.fn()} onClose={onClose} lines={["d", "c", "b", "a"]} />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["d", "c", "b"]);
    fireEvent.click(screen.getByText("Selesai, 4 kartu"));
    expect(onClose).toHaveBeenCalled();
  });
});
