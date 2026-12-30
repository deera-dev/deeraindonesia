import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { NumberStepper, type NumberStepperProps } from "./NumberStepper";

function Host({ start = null, ...rest }: { start?: number | null } & Partial<NumberStepperProps>) {
  const [value, setValue] = useState<number | null>(start);
  return <NumberStepper label="Hitam" value={value} onChange={setValue} {...rest} />;
}
const field = () => screen.getByRole("textbox", { name: "Jumlah Hitam" });

describe("NumberStepper", () => {
  it("adds, subtracts and stops at min and max", async () => {
    render(<Host start={1} max={2} />);
    await userEvent.click(screen.getByRole("button", { name: "Tambah Hitam" }));
    expect(field()).toHaveValue("2");
    expect(screen.getByRole("button", { name: "Tambah Hitam" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Kurangi Hitam" }));
    await userEvent.click(screen.getByRole("button", { name: "Kurangi Hitam" }));
    expect(field()).toHaveValue("0");
    expect(screen.getByRole("button", { name: "Kurangi Hitam" })).toBeDisabled();
  });

  it("accepts typing, drops other characters and clamps to max", async () => {
    render(<Host max={50} />);
    await userEvent.type(field(), "1a2");
    expect(field()).toHaveValue("12");
    await userEvent.clear(field());
    await userEvent.type(field(), "999");
    expect(field()).toHaveValue("50");
  });

  it("returns null when emptied, so an untouched count is not a zero", async () => {
    const onChange = vi.fn();
    render(<NumberStepper label="Hitam" value={5} onChange={onChange} />);
    await userEvent.clear(field());
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("steps from the placeholder when nothing is typed", async () => {
    render(<Host placeholder="8" />);
    await userEvent.click(screen.getByRole("button", { name: "Tambah Hitam" }));
    expect(field()).toHaveValue("9");
  });

  it("calls onEnter from the keyboard", () => {
    const onEnter = vi.fn();
    render(<Host onEnter={onEnter} />);
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onEnter).toHaveBeenCalledTimes(1);
  });
});

describe("taking everything", () => {
  it("offers the maximum on the phone's pad, only when it is asked for and known", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const { unmount } = render(<Host max={12} offersAll />);
    await userEvent.click(field());
    await userEvent.click(screen.getByRole("button", { name: "Semua 12" }));
    expect(field()).toHaveValue("12");
    unmount();
    render(<Host offersAll />);
    await userEvent.click(field());
    expect(screen.queryByRole("button", { name: /^Semua/ })).toBeNull();
    vi.unstubAllGlobals();
  });
});
