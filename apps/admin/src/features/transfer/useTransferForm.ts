import { useProducts } from "@deera/shared/features/products/hooks";
import { useStokByLocation } from "@deera/shared/features/stok/hooks";
import type { StokLocation } from "@deera/shared/features/stok/schema";
import { useCreateTransfer, useUpdateTransfer } from "@deera/shared/features/transfers/hooks";
import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { TRANSFER_LOCATIONS } from "@deera/shared/lib/marketDay";
import { useEffect, useMemo, useState } from "react";
import { readTransferDraft, useTransferDraftActions } from "./hooks";
import {
  addSeri,
  buildTransferItems,
  kodeLines,
  overStock,
  removeSeri,
  type SelectedMap,
  type SizeLine,
  seedFromStock,
  selectedFromItems,
  uncoloredRows,
  withoutKode,
  withQty,
} from "./selection";
import { locLabel } from "./utils";

export interface TransferSeed {
  from_location: string;
  to_location: string;
  notes: string;
  items: TransferItem[];
}

export interface PendingLocChange {
  title: string;
  description: string;
  apply: () => void;
}

const isListed = (loc: string) => TRANSFER_LOCATIONS.includes(loc);

export function useTransferForm({
  initialData,
  duplicateData,
  onSaved,
}: {
  initialData: Transfer | null;
  duplicateData: TransferSeed | null;
  onSaved: (transfer: Transfer) => void;
}) {
  const isEdit = !!initialData;
  const isDuplicate = !!duplicateData;
  const isNew = !isEdit && !isDuplicate;
  const [draft] = useState(() => (isNew ? readTransferDraft() : null));
  const { saveDraft, clearDraft: clearDraftStorage } = useTransferDraftActions();
  const source = initialData ?? duplicateData;
  const customFromEdit =
    isEdit && !!initialData.to_location && !isListed(initialData.to_location)
      ? initialData.to_location
      : "";

  // A new transfer starts without locations on purpose: a guessed one was sent by mistake.
  const [fromLoc, setFromLoc] = useState<string>(draft?.fromLoc ?? source?.from_location ?? "");
  const [toLoc, setToLoc] = useState<string>(() => {
    const saved = draft?.toLoc ?? source?.to_location ?? "";
    return isListed(saved) ? saved : "";
  });
  const [useCustomToLoc, setUseCustomToLoc] = useState(draft?.useCustomToLoc ?? !!customFromEdit);
  const [customToLocText, setCustomToLocText] = useState(draft?.customToLocText ?? customFromEdit);
  const [notes, setNotes] = useState(draft?.notes ?? source?.notes ?? "");
  const [selected, setSelected] = useState<SelectedMap>(() => {
    if (isEdit) return selectedFromItems(initialData.items);
    return isDuplicate ? {} : (draft?.selected ?? {});
  });
  const [hasDraft, setHasDraft] = useState(Object.keys(draft?.selected ?? {}).length > 0);
  const [pendingLocChange, setPendingLocChange] = useState<PendingLocChange | null>(null);
  const [duplicateDropped, setDuplicateDropped] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isNew) return;
    saveDraft({ fromLoc, toLoc, notes, selected, useCustomToLoc, customToLocText });
  }, [fromLoc, toLoc, notes, selected, useCustomToLoc, customToLocText, isNew, saveDraft]);

  const loc = fromLoc as StokLocation | "";
  const { items: stock, loading: stockLoading } = useStokByLocation(loc);
  const { products } = useProducts();

  useEffect(() => {
    if (!duplicateData || duplicateDropped !== null || stockLoading) return;
    const seed = seedFromStock(duplicateData.items ?? [], stock, loc);
    setSelected(seed.selected);
    setDuplicateDropped(seed.dropped);
  }, [duplicateData, duplicateDropped, stockLoading, stock, loc]);

  const order = useMemo(
    () => new Map((products ?? []).map((p, i) => [p.kode, i] as const)),
    [products],
  );
  const uncolored = useMemo(() => uncoloredRows(stock, loc, selected), [stock, loc, selected]);
  const items = useMemo(
    () => buildTransferItems(stock, uncolored, selected),
    [stock, uncolored, selected],
  );
  const lines = useMemo(
    () => kodeLines({ stock, uncolored, loc, selected, search: "", order }),
    [stock, uncolored, loc, selected, order],
  );
  const listed = useMemo(
    () => (search ? kodeLines({ stock, uncolored, loc, selected, search, order }) : lines),
    [stock, uncolored, loc, selected, search, order, lines],
  );
  const over = useMemo(() => overStock(lines), [lines]);
  const lost = stockLoading ? 0 : Object.keys(selected).length - items.length;

  const createTransfer = useCreateTransfer();
  const updateTransfer = useUpdateTransfer();
  const toName = useCustomToLoc ? customToLocText.trim() : toLoc;
  const isSameLoc = !!fromLoc && fromLoc === toName;

  function changeFrom(next: string) {
    setFromLoc(next);
    setSelected({});
    setSearch("");
  }

  function requestFrom(next: string) {
    if (!fromLoc || fromLoc === next) {
      if (!fromLoc) changeFrom(next);
      return;
    }
    setPendingLocChange({
      title: "Ganti Lokasi Asal?",
      description: `Lokasi asal diganti dari ${locLabel(fromLoc)} ke ${locLabel(next)}. Barang yang sudah dipilih akan direset.`,
      apply: () => changeFrom(next),
    });
  }

  function requestTo(next: string) {
    if (useCustomToLoc || !toLoc || toLoc === next) {
      setUseCustomToLoc(false);
      setCustomToLocText("");
      setToLoc(next);
      return;
    }
    setPendingLocChange({
      title: "Ganti Lokasi Tujuan?",
      description: `Lokasi tujuan diganti dari ${locLabel(toLoc)} ke ${locLabel(next)}.`,
      apply: () => setToLoc(next),
    });
  }

  function chooseOtherPlace() {
    setUseCustomToLoc(true);
    setCustomToLocText("");
  }

  const canSwap = !useCustomToLoc && !!fromLoc && !!toLoc;
  function swap() {
    if (!canSwap) return;
    changeFrom(toLoc);
    setToLoc(fromLoc);
  }

  function dropDraft() {
    clearDraftStorage();
    setHasDraft(false);
    setSelected({});
    setFromLoc("");
    setToLoc("");
    setNotes("");
  }

  async function submit() {
    setError("");
    if (!fromLoc || !toName || items.length === 0 || isSameLoc || over.length > 0) return;
    setSaving(true);
    try {
      const payload = { fromLocation: fromLoc, toLocation: toName, items, notes };
      if (isEdit) {
        await updateTransfer(initialData, payload);
        onSaved(initialData);
      } else {
        const transfer = await createTransfer(payload);
        clearDraftStorage();
        setHasDraft(false);
        onSaved(transfer);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return {
    isEdit,
    isDuplicate,
    products,
    loc,
    toLoc,
    toName,
    isSameLoc,
    useCustomToLoc,
    customToLocText,
    setCustomToLocText,
    requestFrom,
    requestTo,
    chooseOtherPlace,
    canSwap,
    swap,
    pendingLocChange,
    setPendingLocChange,
    notes,
    setNotes,
    hasDraft,
    dropDraft,
    duplicateDropped,
    lost,
    over,
    search,
    setSearch,
    stockLoading,
    hasStock: stock.length > 0,
    lines,
    listed,
    items,
    totalQty: items.reduce((s, i) => s + i.qty, 0),
    setQty: (key: string, qty: number, max: number) =>
      setSelected((prev) => withQty(prev, key, qty, max)),
    addSeri: (line: SizeLine) => setSelected((prev) => addSeri(prev, line)),
    removeSeri: (line: SizeLine) => setSelected((prev) => removeSeri(prev, line)),
    resetKode: (kode: string) => setSelected((prev) => withoutKode(prev, kode)),
    canSave: items.length > 0 && !!fromLoc && !!toName && !isSameLoc && over.length === 0,
    saving,
    error,
    submit,
  };
}

export type TransferFormState = ReturnType<typeof useTransferForm>;
