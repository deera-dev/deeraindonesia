import { useStokBahan } from "../hooks";

export default function StokPanel() {
  const { data, loading } = useStokBahan();

  if (loading) return <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>;
  if (!data.length)
    return <p className="text-sm text-aurum-text-muted text-center py-8">Belum ada data bahan.</p>;

  return (
    <div className="space-y-2">
      {data.map((row, i) => (
        <div key={i} className="bg-aurum-surface border border-aurum-border p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <p className="font-semibold text-sm text-aurum-text">{row.nama_bahan}</p>
              <p className="text-xs text-aurum-text-muted">{row.satuan}</p>
            </div>
            <span
              className={`text-lg font-bold ${
                Number(row.stok_sisa) < 0
                  ? "text-aurum-danger"
                  : Number(row.stok_sisa) === 0
                    ? "text-aurum-warning"
                    : "text-aurum-success"
              }`}
            >
              {Number(row.stok_sisa).toFixed(2)}
            </span>
          </div>
          <div className="flex gap-4 text-xs text-aurum-text-muted">
            <span>
              Masuk:{" "}
              <span className="text-aurum-text font-medium">
                {Number(row.total_masuk).toFixed(2)}
              </span>
            </span>
            <span>
              Keluar:{" "}
              <span className="text-aurum-text font-medium">
                {Number(row.total_keluar).toFixed(2)}
              </span>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
