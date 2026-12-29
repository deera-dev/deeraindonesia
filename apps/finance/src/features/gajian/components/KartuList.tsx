import { Button } from "@deera/shared/components/aurum";
import type { ComponentProps, ReactNode } from "react";
import { labelCls } from "../../../shared/lib/format";
import { type KartuDraft, kartuJumlah, kartuText } from "../jahitDraft";
import type { ProdukOption } from "../schema";
import KartuEditor from "./KartuEditor";
import KartuLine from "./KartuLine";

type EditorProps = ComponentProps<typeof KartuEditor>;

interface KartuListProps {
  kartus: KartuDraft[];
  /** Index of the card being edited, -1 for none. */
  openCard: number;
  onOpen: (index: number) => void;
  produkList: ProdukOption[];
  onChange: (index: number, ...change: Parameters<EditorProps["onChange"]>) => void;
  /** Adds a card; with a card given, its code, size and wage are copied. */
  onAdd: (from?: KartuDraft) => void;
  onRemove: (index: number) => void;
  /** Other ways to add cards. */
  children?: ReactNode;
}

/** Cards of one person: each one is a line, only the one being edited shows fields. */
export default function KartuList({
  kartus,
  openCard,
  onOpen,
  produkList,
  onChange,
  onAdd,
  onRemove,
  children,
}: KartuListProps) {
  const openIt = kartus[openCard];
  return (
    <section>
      <h3 className={labelCls}>Kartu Jahit</h3>
      <div className="divide-y divide-aurum-border">
        {kartus.map((it, i) =>
          i === openCard ? (
            <div key={i} className="py-3 space-y-3">
              <KartuEditor
                it={it}
                index={i}
                produkList={produkList}
                onChange={(k, v) => onChange(i, k, v)}
              />
              <div className="flex flex-wrap gap-2">
                {kartuJumlah(it) > 0 && (
                  <Button variant="outline" size="sm" onClick={() => onOpen(-1)}>
                    Beres
                  </Button>
                )}
                {kartus.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-aurum-danger"
                    onClick={() => onRemove(i)}
                  >
                    Hapus kartu
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <KartuLine key={i} it={it} onOpen={() => onOpen(i)} />
          ),
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {openIt && kartuText(openIt, "kode") && (
          <Button variant="outline" size="sm" onClick={() => onAdd(openIt)}>
            + Warna lain
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={() => onAdd()}>
          + Ketik kartu
        </Button>
        {children}
      </div>
    </section>
  );
}
