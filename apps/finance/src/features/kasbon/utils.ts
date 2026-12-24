const POTONGAN_GAJIAN = /^Potongan gajian (\d{4}-\d{2}-\d{2})$/;

export function potonganGajianTanggal(keterangan: string | null | undefined): string | null {
  return keterangan?.match(POTONGAN_GAJIAN)?.[1] ?? null;
}
