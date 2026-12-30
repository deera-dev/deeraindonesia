import { useProducts } from "@deera/shared/features/products/hooks";
import { useCreateTransfer } from "@deera/shared/features/transfers/hooks";
import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  addSeri,
  buildTransferItems,
  kodeLines,
  removeSeri,
  type SizeLine,
  uncoloredRows,
  withoutKode,
  withQty,
} from "../transfer/selection";
import { usePackSourcesQuery } from "./queries";
import type { PackCandidate, PackSize } from "./schema";
import { useNgorderPackStore } from "./store";
import {
  autoSelection,
  findSent,
  fitSelection,
  isSameItems,
  isSameSelection,
  NGORDER,
  ofKode,
  packCandidates,
  packSelection,
  sumSelected,
} from "./utils";

export interface Sent {
  transfer: Transfer;
  /** An earlier try that did arrive, while the picks have changed since. */
  isEarlier: boolean;
}

const NO_ORDER = new Map<string, number>();

export function useNgorderPack() {
  const { data: sources, isLoading, isError, refetch } = usePackSourcesQuery();
  const { products, loading: productsLoading } = useProducts();
  const { size, selected: saved, setSize, setSelected } = useNgorderPackStore();
  const createTransfer = useCreateTransfer();
  const [saving, setSaving] = useState(false);
  const isBusy = useRef(false);
  const hasFilled = useRef(false);
  const lost = useRef<{ items: TransferItem[]; knownIds: string[] } | null>(null);

  const candidates = useMemo(
    () => (sources && !productsLoading ? packCandidates(sources, products ?? [], size) : []),
    [sources, products, productsLoading, size],
  );
  const rows = useMemo(() => candidates.flatMap((c) => c.rows), [candidates]);
  const selected = useMemo(() => fitSelection(saved ?? {}, rows), [saved, rows]);
  const uncolored = useMemo(() => uncoloredRows(rows, "gudang", selected), [rows, selected]);
  const items = useMemo(
    () => buildTransferItems(rows, uncolored, selected),
    [rows, uncolored, selected],
  );
  const lines = useMemo(() => {
    const all = kodeLines({
      stock: rows,
      uncolored,
      loc: "gudang",
      selected,
      search: "",
      order: NO_ORDER,
    });
    return new Map(all.map((l) => [l.kode, l]));
  }, [rows, uncolored, selected]);

  const waitingPcs = (sources?.pending ?? [])
    .filter((t) => t.to_location === NGORDER)
    .flatMap((t) => t.items ?? [])
    .reduce((s, i) => s + i.qty, 0);

  // The slow movers go in by themselves once, unless a trip is already waiting.
  useEffect(() => {
    if (hasFilled.current || saved !== null || candidates.length === 0) return;
    hasFilled.current = true;
    if (waitingPcs === 0) setSelected(autoSelection(candidates));
  }, [saved, candidates, waitingPcs, setSelected]);

  function toggle(c: PackCandidate) {
    const rest = withoutKode(selected, c.kode);
    setSelected(sumSelected(ofKode(selected, c.kode)) > 0 ? rest : { ...rest, ...c.pack });
  }

  /** Codes changed by hand keep their own amounts. */
  function resize(next: PackSize) {
    let changed = selected;
    for (const { kode, rows: own, pack, colorCount } of candidates) {
      if (!isSameSelection(ofKode(selected, kode), pack)) continue;
      changed = { ...withoutKode(changed, kode), ...packSelection(own, next, colorCount) };
    }
    setSize(next);
    setSelected(changed);
  }

  async function findLost(): Promise<Transfer | undefined> {
    if (!lost.current) return undefined;
    const { data } = await refetch({ throwOnError: true });
    return findSent(data?.pending ?? [], lost.current);
  }

  /** Makes the transfer once, also after a double tap or a lost answer. */
  async function send(): Promise<Sent | undefined> {
    if (isBusy.current || items.length === 0) return undefined;
    isBusy.current = true;
    setSaving(true);
    try {
      let transfer = await findLost();
      const isEarlier = !!transfer && !isSameItems(lost.current?.items ?? [], items);
      if (!transfer) {
        lost.current = { items, knownIds: (sources?.pending ?? []).map((t) => t.id) };
        try {
          transfer = await createTransfer({
            fromLocation: "gudang",
            toLocation: NGORDER,
            items,
            notes: "Bawaan ngorder",
          });
        } catch (err) {
          transfer = await findLost().catch(() => undefined);
          if (!transfer) throw err;
        }
      }
      lost.current = null;
      hasFilled.current = true;
      if (!isEarlier) setSelected(null);
      void refetch();
      return { transfer, isEarlier };
    } finally {
      isBusy.current = false;
      setSaving(false);
    }
  }

  return {
    loading: isLoading || productsLoading,
    isError,
    retry: () => void refetch(),
    products: products ?? [],
    candidates,
    lines,
    size,
    resize,
    toggle,
    fillAuto: () => setSelected({ ...selected, ...autoSelection(candidates) }),
    clear: () => setSelected({}),
    isIn: (kode: string) => sumSelected(ofKode(selected, kode)) > 0,
    kodeCount: new Set(items.map((i) => i.kode)).size,
    pcs: items.reduce((s, i) => s + i.qty, 0),
    waitingPcs,
    saving,
    send,
    form: {
      addSeri: (line: SizeLine) => setSelected(addSeri(selected, line)),
      removeSeri: (line: SizeLine) => setSelected(removeSeri(selected, line)),
      setQty: (key: string, qty: number, max: number) =>
        setSelected(withQty(selected, key, qty, max)),
      resetKode: (kode: string) => setSelected(withoutKode(selected, kode)),
    },
  };
}

export type NgorderPackState = ReturnType<typeof useNgorderPack>;
