export default function GuideCard({ onDismiss }: { onDismiss: () => void }) {
  const steps: Array<[string, string, string]> = [
    ["1", "Pilih lokasi", "Hitung satu lokasi dulu — Gudang, Cideng, atau Tegal."],
    [
      "2",
      "Tap produk, isi hitungan",
      "Isi angka tiap warna, atau isi Total dulu lalu warna menyusul. Kolom kosong = belum dihitung.",
    ],
    [
      "3",
      "Periksa lalu Simpan",
      "Cek perubahan stoknya (dan kecocokan dengan buku potongan), lalu Simpan. Produk ditandai ✓ dan angkanya langsung tersimpan.",
    ],
  ];
  return (
    <div
      data-testid="guide-card"
      className="mb-3 border border-aurum-accent bg-aurum-accent-soft p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-bold text-aurum-text">Cara pakai Hitung Stok</p>
        <button onClick={onDismiss} className="text-xs underline text-aurum-text-muted">
          Mengerti, tutup
        </button>
      </div>
      <ol className="mt-2 space-y-1.5">
        {steps.map(([n, t, d]) => (
          <li key={n} className="flex gap-2 text-sm text-aurum-text">
            <span className="w-5 h-5 flex-shrink-0 rounded-full bg-aurum-accent text-aurum-on-accent text-xs font-bold flex items-center justify-center">
              {n}
            </span>
            <span>
              <b className="text-aurum-text">{t}</b> — {d}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
