import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import { useJahitCards } from "../produksi-jahit/hooks";
import { useAvailablePotonganMutation } from "./queries";
import type { JahitCardAvailable } from "./schema";
import { bisaDikirimCmt, kartuDiPenjahit, kodeDenganPotongan } from "./utils";

const MAX_OTHER = 6;

interface Pick {
  kode: string;
  /** null while the server is asked which pieces are still free. */
  cards: JahitCardAvailable[] | null;
  /** Own tailors whose pieces go along after all. */
  takeFrom: string[];
}

const sumQty = (cards: JahitCardAvailable[]) => cards.reduce((n, c) => n + (Number(c.qty) || 0), 0);

/** Choosing cut pieces by code. The pieces themselves always come from the server. */
export function usePilihPotongan() {
  const { products } = useProducts();
  const { cards: openCards, loading } = useJahitCards();
  const { mutateAsync: fetchPotongan } = useAvailablePotonganMutation();
  const [search, setSearch] = useState("");
  const [picks, setPicks] = useState<Pick[]>([]);

  const withPieces = useMemo(() => kodeDenganPotongan(openCards), [openCards]);
  const holders = useMemo(() => kartuDiPenjahit(openCards), [openCards]);
  const photos = useMemo(
    () => new Map((products ?? []).map((p) => [p.kode, p.image ?? null])),
    [products],
  );

  const q = search.trim().toLowerCase();
  const found = withPieces
    .filter((c) => c.kode.toLowerCase().includes(q))
    .map((c) => ({ kode: c.kode, note: c.free > 0 ? `${c.free} pcs` : "Lagi di penjahit" }));
  const others = q
    ? (products ?? [])
        .filter(
          (p) => p.kode.toLowerCase().includes(q) && !withPieces.some((c) => c.kode === p.kode),
        )
        .slice(0, MAX_OTHER)
        .map((p) => ({ kode: p.kode, note: "Cek potongan" }))
    : [];

  async function toggle(kode: string) {
    if (picks.some((p) => p.kode === kode)) {
      setPicks((prev) => prev.filter((p) => p.kode !== kode));
      return;
    }
    setPicks((prev) => [...prev, { kode, cards: null, takeFrom: [] }]);
    let cards: JahitCardAvailable[] = [];
    try {
      cards = await fetchPotongan(kode);
    } catch (err) {
      toast.error(friendlyError("mengambil buku potongan", err));
    }
    setPicks((prev) => prev.map((p) => (p.kode === kode ? { ...p, cards } : p)));
  }

  const toggleHeld = (kode: string, nama: string) =>
    setPicks((prev) =>
      prev.map((p) =>
        p.kode === kode
          ? {
              ...p,
              takeFrom: p.takeFrom.includes(nama)
                ? p.takeFrom.filter((n) => n !== nama)
                : [...p.takeFrom, nama],
            }
          : p,
      ),
    );

  const picked = picks.map((p) => {
    const cards = p.cards ?? [];
    const sendable = cards.filter(bisaDikirimCmt);
    const names = [...new Set(sendable.flatMap((c) => holders.get(c.id) ?? []))];
    const isSent = (c: JahitCardAvailable) => {
      const holder = holders.get(c.id);
      return bisaDikirimCmt(c) && (!holder || p.takeFrom.includes(holder));
    };
    return {
      kode: p.kode,
      loading: p.cards === null,
      cards,
      sendable,
      isSent,
      received: sumQty(cards.filter((c) => !bisaDikirimCmt(c))),
      held: names.map((nama) => ({
        nama,
        qty: sumQty(sendable.filter((c) => holders.get(c.id) === nama)),
        isIncluded: p.takeFrom.includes(nama),
      })),
    };
  });
  const cards = picked.flatMap((p) => p.cards.filter(p.isSent));

  return {
    search,
    setSearch,
    choices: [...found, ...others],
    isEmpty: !loading && withPieces.length === 0 && !q,
    photoOf: (kode: string) => photos.get(kode),
    picked,
    toggle: (kode: string) => void toggle(kode),
    toggleHeld,
    busy: picks.some((p) => p.cards === null),
    cards,
    total: sumQty(cards),
  };
}
