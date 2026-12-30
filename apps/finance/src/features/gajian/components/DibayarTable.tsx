import { TableItem } from "@deera/shared/components/aurum";
import { useState } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import { timLabel } from "../../karyawan";
import type { RingkasanValues } from "../hooks";
import {
  type Person,
  PersonKasbon,
  PersonNotes,
  PersonRekening,
  PersonRincian,
} from "./PersonParts";

const headCls = "h-10 px-3 first:pl-4 last:pr-4 font-bold whitespace-nowrap";
const cellCls = "px-3 py-1.5 first:pl-4 last:pr-4";

function PersonRows({ p, v }: { p: Person; v: RingkasanValues }) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((o) => !o);
  return (
    <>
      <tr
        onClick={toggle}
        className="border-t border-aurum-border cursor-pointer hover:bg-aurum-surface-raised/70"
      >
        <td className={`${cellCls} h-14`}>
          <TableItem note={<PersonNotes p={p} />}>
            <button
              type="button"
              aria-expanded={open}
              aria-label={`${open ? "Tutup" : "Lihat"} rincian ${p.nama}`}
              onClick={(e) => {
                e.stopPropagation();
                toggle();
              }}
              className="text-left"
            >
              {p.nama}
            </button>
          </TableItem>
          <span className={linkCls}>{open ? "Tutup" : "Lihat rincian"}</span>
        </td>
        <td className={cellCls} onClick={(e) => e.stopPropagation()}>
          <PersonRekening p={p} className="px-3 rounded-full whitespace-nowrap" />
        </td>
        <td className={`${cellCls} text-right font-extrabold whitespace-nowrap`}>
          {fmtRp(p.diterima)}
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={3} className="px-4 pb-3">
            <PersonRincian p={p} />
          </td>
        </tr>
      )}
      {p.kasbon.length > 0 && (
        <tr>
          <td colSpan={3} className="px-4 pb-3">
            <PersonKasbon p={p} v={v} plain />
          </td>
        </tr>
      )}
    </>
  );
}

/** Everyone paid this week in one table, so names, bank numbers and amounts line up. */
export default function DibayarTable({
  teams,
  people,
  v,
}: {
  teams: string[];
  people: Person[];
  v: RingkasanValues;
}) {
  return (
    <div className="rounded-[22px] bg-aurum-surface">
      <table className="w-full border-collapse font-body text-[15px] tabular-nums text-aurum-text">
        <caption className="sr-only">Dibayar minggu ini</caption>
        <thead>
          <tr className="text-[13px] text-aurum-text-muted">
            <th scope="col" className={`${headCls} w-full text-left`}>
              Nama
            </th>
            <th scope="col" className={`${headCls} text-left`}>
              Rekening
            </th>
            <th scope="col" className={`${headCls} text-right`}>
              Dibayar
            </th>
          </tr>
        </thead>
        {teams.map((tim) => (
          <tbody key={tim}>
            <tr className="border-t border-aurum-border bg-aurum-surface-raised/60">
              <th
                scope="rowgroup"
                colSpan={3}
                className="px-4 py-2 text-left text-sm font-bold text-aurum-text-muted"
              >
                Dibayar ke {timLabel(tim)}
              </th>
            </tr>
            {people
              .filter((p) => p.tim === tim)
              .map((p) => (
                <PersonRows key={p.nama} p={p} v={v} />
              ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
