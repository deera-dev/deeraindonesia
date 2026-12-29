import { fmtRp } from "../../../shared/lib/format";

export default function ManualTersimpan({ jumlah }) {
  if (jumlah === 0) return null;
  return (
    <p className="font-editorial text-[11px] text-skin-text4">
      Tersimpan {fmtRp(jumlah)}. Kosongkan kalau tetap, isi 0 untuk menghapus.
    </p>
  );
}
