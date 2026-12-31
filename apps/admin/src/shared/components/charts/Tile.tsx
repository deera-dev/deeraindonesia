import type { ReactNode } from "react";

const LOOK = {
  lime: "bg-aurum-lime text-aurum-on-tile",
  sky: "bg-aurum-sky text-aurum-on-tile",
  peach: "bg-aurum-peach text-aurum-on-tile",
  lilac: "bg-aurum-lilac text-aurum-on-tile",
  dark: "bg-aurum-dock text-white",
  card: "bg-aurum-surface text-aurum-text",
};

export type TileLook = keyof typeof LOOK;

/** A figure with its name above and what it means below, and the chart it comes from. */
export default function Tile({
  look = "card",
  label,
  value,
  note,
  size = "big",
  valueClassName = "",
  children,
}: {
  look?: TileLook;
  label: ReactNode;
  value?: ReactNode;
  note?: ReactNode;
  size?: "big" | "small";
  valueClassName?: string;
  children?: ReactNode;
}) {
  return (
    <section className={`min-w-0 rounded-[22px] p-4 lg:p-5 font-body ${LOOK[look]}`}>
      <h2 className="text-sm font-bold">{label}</h2>
      {value !== undefined && (
        <p
          className={`mt-1 font-extrabold leading-[1.05] tracking-tight break-words ${size === "big" ? "text-[40px]" : "text-[28px]"} ${valueClassName}`}
        >
          {value}
        </p>
      )}
      {note && <p className="mt-1.5 text-sm font-semibold">{note}</p>}
      {children}
    </section>
  );
}
