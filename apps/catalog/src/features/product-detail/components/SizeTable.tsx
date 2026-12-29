import type { Product } from "../../../shared/products/schema";
import SectionLabel from "./SectionLabel";

function Measure({ name, value }: { name: string; value: number | null | undefined }) {
  return (
    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
      {value ? (
        <>
          <span className="mr-1.5 text-sm font-semibold text-aurum-text-muted">{name}</span>
          {value} cm
        </>
      ) : null}
    </td>
  );
}

export default function SizeTable({ variants }: { variants: Product["variants"] }) {
  if (variants.length === 0) return null;
  return (
    <section className="overflow-x-auto">
      <SectionLabel>Ukuran</SectionLabel>
      <table className="w-full font-body text-base font-semibold tabular-nums">
        <tbody className="divide-y divide-aurum-border">
          {variants.map((v) => (
            <tr key={v.size}>
              <th scope="row" className="py-2.5 text-left font-bold">
                {v.size}
              </th>
              <Measure name="LD" value={v.ld} />
              <Measure name="PB" value={v.pb} />
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
