import { buildKode } from "../utils";

export default function UkuranList({ entries, onToggleVariant }) {
  return (
    <div className="space-y-4">
      {entries.map((entry, idx) => {
        const kode = buildKode(entry.kodeAngka, entry.kodeBahan);
        return (
          <div key={entry._key} className="border border-skin-bdr-lt pb-3">
            <p className="text-sm font-semibold text-skin-text px-3 pt-3 pb-2">
              {kode || `Produk ${idx + 1}`}
            </p>
            <div className="px-3 space-y-2">
              {entry.variants.map((v, vidx) => (
                <label key={v.size} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 accent-skin-accent"
                    checked={v.aktif}
                    onChange={() => onToggleVariant(idx, vidx)}
                  />
                  <span className="text-sm text-skin-text2">{v.size}</span>
                  <span className="text-xs text-skin-text3">
                    LD {v.ld} · PB {v.pb}
                  </span>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
