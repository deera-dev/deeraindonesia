const SWATCH = {
  profit: "bg-aurum-on-tile",
  whole: "bg-white",
  open: "bg-white/35 border-[1.5px] border-dashed border-aurum-on-tile",
  openCard: "bg-aurum-lime border-[1.5px] border-dashed border-aurum-text",
  loss: "bg-aurum-danger",
  up: "bg-aurum-lime",
  down: "bg-aurum-peach",
  lime: "bg-aurum-lime",
  sky: "bg-aurum-sky",
  peach: "bg-aurum-peach",
  lilac: "bg-aurum-lilac",
  strong: "bg-aurum-text",
  quiet: "bg-aurum-border-strong",
  bad: "bg-aurum-danger",
} as const;

export type SwatchColor = keyof typeof SWATCH;

export function Swatch({ color }: { color: SwatchColor }) {
  return (
    <span
      aria-hidden="true"
      className={`block flex-shrink-0 w-3.5 h-3.5 rounded-[5px] ${SWATCH[color]}`}
    />
  );
}

export function Legend({ items }: { items: [SwatchColor, string][] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
      {items.map(([color, text]) => (
        <li key={text} className="flex items-center gap-1.5">
          <Swatch color={color} />
          {text}
        </li>
      ))}
    </ul>
  );
}
