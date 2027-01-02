export function gudangChange(tambah: number, keluar: number): string {
  if (keluar > 0 && tambah > 0) return `+${tambah}, −${keluar}`;
  return keluar > 0 ? `−${keluar}` : `+${tambah}`;
}

/** The size is only said when the code has more than one. */
export function rowLabel(row: { size: string; warna: string }, all: { size: string }[]): string {
  const warna = row.warna === "_" ? "Tanpa warna" : row.warna;
  return new Set(all.map((r) => r.size)).size > 1 ? `${row.size}, ${warna}` : warna;
}
