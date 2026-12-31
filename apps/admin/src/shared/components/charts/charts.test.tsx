import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Columns, { type Column } from "./Columns";
import { changeText, countRange, inUnit, money, moneyRange, moneyUnit } from "./format";
import SplitBar from "./SplitBar";
import Steps from "./Steps";

const col = (key: string, total: number, part?: number): Column => ({
  key,
  tick: key,
  title: `hari ${key}`,
  total,
  part,
  text: String(total),
});
const blocks = (name: string) => [
  ...screen.getByRole("button", { name }).querySelectorAll<HTMLElement>("[style*='height: calc']"),
];

describe("angka", () => {
  it("satuannya ikut besarnya, dan yang kecil nggak jadi nol", () => {
    expect(money(72_400_000)).toBe("72 jt");
    expect(money(1_540_000)).toBe("1,5 jt");
    expect(money(900_000)).toBe("900 rb");
    expect(money(750)).toBe("Rp 750");
    expect(money(12_300_000_000)).toBe("12,3 M");
    expect(money(-3_400_000)).toBe("-3,4 jt");
    expect(inUnit(200_000, moneyUnit([86_000_000]))).toBe("<1");
    expect(inUnit(0, moneyUnit([86_000_000]))).toBe("0");
  });

  it("rentang dan perubahan", () => {
    expect(moneyRange(72_000_000, 79_000_000)).toBe("72–79 jt");
    expect(moneyRange(72_100_000, 72_200_000)).toBe("72 jt");
    expect(moneyRange(-2_000_000, 3_000_000)).toBe("-2 sampai 3 jt");
    expect(countRange(140, 152)).toBe("140–152");
    expect(changeText(109, 100)).toBe("naik 9%");
    expect(changeText(80, 100)).toBe("turun 20%");
    expect(changeText(5000, 100)).toBe("naik 50x");
    expect(changeText(100, 0)).toBeNull();
    expect(changeText(100, null)).toBeNull();
  });
});

describe("Columns", () => {
  it("untung di dalam penjualan, tingginya sesuai", () => {
    render(<Columns rows={[col("1", 100, 25), col("2", 50, 10)]} label="Laku" />);
    const [whole, profit] = blocks("hari 1");
    expect(profit?.style.height).toBe("calc(25% - 2px)");
    expect(whole?.style.height).toBe("calc(75% - 2px)");
  });

  it("rugi turun di bawah garis nol dan warnanya merah", () => {
    render(<Columns rows={[col("1", 100, -25)]} label="Laku" />);
    const loss = blocks("hari 1").at(-1)!;
    expect(loss.className).toContain("bg-aurum-danger");
    expect(loss.style.bottom).toBe("0%");
    expect(loss.style.height).toBe("calc(20% - 2px)");
  });

  it("nol nggak digambar, yang kecil sekali tetap kelihatan", () => {
    render(<Columns rows={[col("1", 1_000_000_000), col("2", 1), col("3", 0)]} label="Laku" />);
    expect(blocks("hari 2")[0]?.style.minHeight).toBe("2px");
    expect(blocks("hari 3")).toHaveLength(0);
  });

  it("semuanya nol tetap kebaca", () => {
    render(<Columns rows={[col("1", 0), col("2", 0)]} label="Laku" />);
    expect(screen.getAllByText("0")).toHaveLength(2);
  });

  it("dipencet memilih, dipencet lagi menutup", () => {
    const onSelect = vi.fn();
    const rows = [col("1", 5), col("2", 6)];
    const { rerender } = render(<Columns rows={rows} label="Laku" onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "hari 2" }));
    expect(onSelect).toHaveBeenLastCalledWith("2");
    rerender(<Columns rows={rows} label="Laku" onSelect={onSelect} selected="2" />);
    expect(screen.getByRole("button", { name: "hari 2" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "hari 2" }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it("90 hari: bisa digeser, angkanya cuma di yang paling besar", () => {
    const rows = Array.from({ length: 90 }, (_, i) => col(`h${i}`, i === 40 ? 999 : i + 1));
    const { container } = render(<Columns rows={rows} label="Laku" />);
    expect(container.firstElementChild?.className).toContain("overflow-x-auto");
    expect(screen.getByText("999")).toBeInTheDocument();
    expect(screen.queryByText("90")).toBeNull();
  });
});

it("Steps: tiap kotak mulai dari akhir kotak sebelumnya", () => {
  render(
    <Steps
      label="Saldo"
      onSelect={() => {}}
      rows={[
        { key: "1", tick: "1", title: "hari 1", from: 0, to: -50 },
        { key: "2", tick: "2", title: "hari 2", from: -50, to: 50 },
      ]}
    />,
  );
  const box = (name: string) =>
    screen.getByRole("button", { name }).querySelector<HTMLElement>("[style*='min-height']")!;
  expect(box("hari 1").style.bottom).toBe("0%");
  expect(box("hari 1").style.height).toBe("50%");
  expect(box("hari 1").className).toContain("bg-aurum-peach");
  expect(box("hari 2").style.height).toBe("100%");
  expect(box("hari 2").className).toContain("bg-aurum-lime");
});

it("SplitBar: bagian yang nol tetap disebut tapi nggak digambar", () => {
  const { container } = render(
    <SplitBar
      parts={[
        { color: "sky", label: "Cideng", size: 60, value: "60%" },
        { color: "peach", label: "Tegalgubug", size: 0, value: "0%" },
      ]}
    />,
  );
  expect(screen.getByText("Tegalgubug")).toBeInTheDocument();
  expect(container.querySelectorAll(".h-9 > span")).toHaveLength(1);
});
