import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import UpahChips from "./UpahChips";

function Field({
  start,
  extra,
  onChange = vi.fn(),
}: {
  start: number;
  extra?: number;
  onChange?: (v: number) => void;
}) {
  const [value, setValue] = useState(start);
  return (
    <form data-testid="form">
      <UpahChips
        label="Upah"
        value={value}
        marks={[4000, 5000, 6000]}
        min={4000}
        max={6000}
        extra={extra}
        onChange={(v) => {
          setValue(v);
          onChange(v);
        }}
      />
    </form>
  );
}
const chips = () => screen.getAllByRole("button").map((b) => b.textContent);
const pressed = () => screen.getByRole("button", { pressed: true }).textContent;

describe("UpahChips", () => {
  it("changes the wage in one tap, without unlocking first", () => {
    const onChange = vi.fn();
    render(<Field start={4000} onChange={onChange} />);
    fireEvent.click(screen.getByText("5.000"));
    expect(onChange).toHaveBeenCalledWith(5000);
    expect(pressed()).toBe("5.000");
  });

  it("shows a saved wage that is not on the list, also outside the usual range", () => {
    render(<Field start={7100} />);
    expect(chips()).toEqual(["4.000", "5.000", "6.000", "7.100", "Lain"]);
    expect(pressed()).toBe("7.100");
    expect((screen.getByTestId("form") as HTMLFormElement).checkValidity()).toBe(true);
  });

  it("offers the last paid wage as a chip", () => {
    render(<Field start={4000} extra={4300} />);
    expect(chips()).toContain("4.300");
    expect(pressed()).toBe("4.000");
  });

  it("Lain takes a typed wage and keeps the range of the old slider", () => {
    const onChange = vi.fn();
    render(<Field start={4000} onChange={onChange} />);
    fireEvent.click(screen.getByText("Lain"));
    expect(onChange).not.toHaveBeenCalled();
    const input = screen.getByLabelText("Upah lain");
    fireEvent.change(input, { target: { value: "4100" } });
    expect(onChange).toHaveBeenLastCalledWith(4100);
    expect((screen.getByTestId("form") as HTMLFormElement).checkValidity()).toBe(true);
    fireEvent.change(input, { target: { value: "9000" } });
    expect((screen.getByTestId("form") as HTMLFormElement).checkValidity()).toBe(false);
  });

  it("goes back to the wage from before when the typed one is deleted", () => {
    const onChange = vi.fn();
    render(<Field start={5000} onChange={onChange} />);
    fireEvent.click(screen.getByText("Lain"));
    const input = screen.getByLabelText("Upah lain");
    for (const value of ["4", "41", "410", "4100", "410", "41", "4", ""]) {
      fireEvent.change(input, { target: { value } });
    }
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([4100, 5000]);
    fireEvent.click(screen.getByText("Lain"));
    expect(pressed()).toBe("5.000");
  });

  it("never passes on a wage out of range, and says why", () => {
    const onChange = vi.fn();
    render(<Field start={5000} onChange={onChange} />);
    fireEvent.click(screen.getByText("Lain"));
    fireEvent.change(screen.getByLabelText("Upah lain"), { target: { value: "9000" } });
    expect(onChange).not.toHaveBeenCalled();
    expect(
      screen.getByText("Upahnya harus 4.000 sampai 6.000. Yang dipakai masih 5.000."),
    ).toBeInTheDocument();
  });

  it("a default nobody picked is not shown as chosen, and comes back as unpicked", () => {
    const onChange = vi.fn();
    const props = { label: "Upah", marks: [4000, 5000], min: 4000, max: 6000, onChange };
    const { rerender } = render(<UpahChips {...props} value={4000} unpicked />);
    expect(screen.queryByRole("button", { pressed: true })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Lain"));
    const input = screen.getByLabelText("Upah lain");
    fireEvent.change(input, { target: { value: "5500" } });
    expect(onChange).toHaveBeenLastCalledWith(5500, false);
    rerender(<UpahChips {...props} value={5500} />);
    fireEvent.change(input, { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith(4000, true);
  });
});
