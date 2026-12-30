import type { ProductInfo, SourceSet } from "./schema";

export const target: ProductInfo = {
  kode: "D-133-JTB",
  image: "https://img/133.jpg",
  warna: ["HITAM", "MARUN"],
  sizes: ["Gamis"],
};

export const source: SourceSet = {
  id: "s1",
  kode: "D-132-JTB",
  sizes: ["Midi Jumbo"],
  image: "https://img/u.jpg",
  published: true,
  createdAt: "2026-12-20T00:00:00Z",
  twin: true,
  colors: [
    { key: "main", main: true, warna: "Hitam", photo: "https://img/u.jpg", photos: 2 },
    { key: "seri:MARUN", main: false, warna: "MARUN", photo: "https://img/m.jpg", photos: 2 },
  ],
  prints: [{ id: "c1", kind: "collage", photo: "https://img/c.jpg", warna: [] }],
};

export const navy = {
  key: "seri:NAVY",
  main: false,
  warna: "NAVY",
  photo: "https://img/n.jpg",
  photos: 1,
};
