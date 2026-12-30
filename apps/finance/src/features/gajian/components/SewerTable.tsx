import { DataTable, TableItem } from "@deera/shared/components/aurum";
import type { MouseEvent } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import type { SewerGroup } from "../jahitTeam";
import { SewerNotes, SewerTick } from "./SewerRow";
import { TeamList } from "./TeamList";

interface SewerTableProps {
  groups: SewerGroup[];
  openId: string | null;
  onOpen: (id: string) => void;
  onToggle: (g: SewerGroup) => void;
}

/** SewerRow for a laptop: everyone below each other, the cards open beside the list. */
export default function SewerTable({ groups, openId, onOpen, onToggle }: SewerTableProps) {
  /** The first cell holds the tick, so the table can't open rows by itself. */
  function openRow(e: MouseEvent) {
    const target = e.target as HTMLElement;
    const sewer = target.closest<HTMLElement>("tr[data-sewer]")?.dataset.sewer;
    if (sewer && !target.closest("button")) onOpen(sewer);
  }

  return (
    <TeamList title="Sudah setor, belum digaji" count={groups.length} table>
      <div
        onClick={openRow}
        className="[&_tr[data-sewer]]:cursor-pointer [&_tr[data-sewer]:not([aria-selected]):hover]:bg-aurum-surface-raised/70"
      >
        <DataTable
          caption="Sudah setor, belum digaji"
          rows={groups}
          rowKey={(g) => g.id}
          selectedKey={openId}
          rowProps={(g) => ({ "data-sewer": g.id })}
          columns={[
            {
              key: "masuk",
              label: <span className="sr-only">Masukkan</span>,
              cell: (g) => (
                <SewerTick g={g} onToggle={() => onToggle(g)} className="-ml-2 flex shrink-0" />
              ),
            },
            {
              key: "nama",
              label: <span className="-ml-3">Nama</span>,
              grow: true,
              cell: (g) => (
                <div className="-ml-3">
                  <TableItem note={<SewerNotes g={g} />}>
                    <button
                      type="button"
                      aria-label={`${openId === g.id ? "Tutup" : "Lihat"} kartu ${g.nama}`}
                      onClick={() => onOpen(g.id)}
                      className="text-left"
                    >
                      {g.nama}
                    </button>
                  </TableItem>
                </div>
              ),
            },
            { key: "kartu", label: "Kartu", align: "right", cell: (g) => g.cards.length },
            { key: "pcs", label: "Pcs", align: "right", cell: (g) => g.pcs },
            {
              key: "total",
              label: "Total",
              align: "right",
              cell: (g) => (
                <span className="font-extrabold whitespace-nowrap">{fmtRp(g.total)}</span>
              ),
            },
            {
              key: "lihat",
              label: <span className="sr-only">Lihat kartu</span>,
              align: "right",
              cell: (g) => (
                <span className={`${linkCls} whitespace-nowrap`}>
                  {openId === g.id ? "Tutup" : "Lihat kartu"}
                </span>
              ),
            },
          ]}
        />
      </div>
    </TeamList>
  );
}
