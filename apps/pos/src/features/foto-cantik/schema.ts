export interface ProductPhoto {
  kode: string;
  nama?: string | null;
  image?: string | null;
  seri_warna?: string | null;
}

export interface FotoCantikPhoto {
  kode: string;
  size: string;
  url: string | null;
  blob: Blob | null;
}

export type SizesByKode = Record<string, string>;

export type ShareMethod = "share-file" | "share-text" | "aborted" | "unsupported";
