import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../lib/db";

export type PhotoOf = (kode: string | null | undefined) => string | null;

/** Product photos by code, read from the products already saved on this device. */
export function useProductPhotos(): PhotoOf {
  const [photos, setPhotos] = useState<ReadonlyMap<string, string>>(new Map());

  useEffect(() => {
    const sub = liveQuery(() => db.products.toArray()).subscribe({
      next: (products) => {
        const entries = products.flatMap((p): [string, string][] => {
          const photo = p.image || p.seri_warna;
          return typeof photo === "string" ? [[p.kode, photo]] : [];
        });
        setPhotos(new Map(entries));
      },
      error: () => {},
    });
    return () => sub.unsubscribe();
  }, []);

  return (kode) => (kode && photos.get(kode)) || null;
}
