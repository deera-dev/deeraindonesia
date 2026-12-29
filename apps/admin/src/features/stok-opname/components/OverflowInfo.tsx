import { warnaName } from "../../../shared/warna";
import type { OverflowPlan } from "../schema";

/** Says up front what Gudang loses when a market count exceeds production. */
export default function OverflowInfo({ plan }: { plan: OverflowPlan }) {
  const take = plan.sizes.reduce((s, z) => s + Number(z.take_total || 0), 0);
  return (
    <div
      data-testid="overflow-info"
      className="px-3 py-2 rounded-2xl bg-aurum-accent-soft text-aurum-text"
    >
      <p>
        Stok Gudang otomatis berkurang {take} pcs (stok + terjual tidak boleh melebihi produksi)
      </p>
      {plan.sizes.flatMap((z) =>
        z.adjustments.map((a) => (
          <p key={z.size + a.warna}>
            {z.size}, {warnaName(a.warna)}: gudang {a.gudang_from} → {a.gudang_to}
          </p>
        )),
      )}
      {plan.sizes.some((z) => Number(z.unresolved) > 0) && (
        <p className="text-aurum-warning">
          Stok gudang tidak cukup untuk menutup semuanya, periksa lagi hitungan.
        </p>
      )}
    </div>
  );
}
