import { Button, Fold } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import TaskScreen from "../../../shared/components/TaskScreen";
import { type BatchPrefill, type ProductKode, useNewBatch } from "../hooks";
import { fmtDate } from "../utils";
import {
  BahanField,
  cardCls,
  NomorTanggalFields,
  TukangField,
  UpahField,
  WarnaField,
} from "./BatchFields";
import EntryCard from "./EntryCard";
import PlanStart from "./PlanStart";

export default function NewBatchScreen({
  prefill,
  lastWage,
  onSaved,
  onClose,
}: {
  prefill?: BatchPrefill | null;
  lastWage?: number;
  onSaved: () => unknown;
  onClose: () => void;
}) {
  const products = (useProducts().products ?? []) as unknown as ProductKode[];
  const { draft, info, saving, error, save } = useNewBatch({ prefill, products, onSaved });
  const many = draft.entries.length > 1;

  return (
    <TaskScreen
      title="Potong"
      onBack={onClose}
      summary={many ? `${draft.entries.length} kode` : "Total potongan"}
      total={`${draft.total} pcs`}
      error={error}
      footer={
        <Button variant="highlight" loading={saving} onClick={() => void save()}>
          {draft.total > 0 ? `Simpan ${draft.total} pcs` : "Simpan"}
        </Button>
      }
    >
      <div className="max-w-5xl">
        {!prefill && <PlanStart />}
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
          <div className="space-y-3">
            <section aria-label="Bahan dan warna" className={cardCls}>
              <BahanField draft={draft} />
              <WarnaField warna={draft.warna} />
            </section>
            {draft.entries.map((entry, i) => (
              <EntryCard
                key={entry._key}
                entry={entry}
                index={i}
                draft={draft}
                products={products}
                ownWage={many}
                canRemove={many}
              />
            ))}
            <Button variant="outline" className="w-full" onClick={draft.add}>
              + Kode lain dalam gelaran ini
            </Button>
          </div>
          <div className="space-y-3">
            <section aria-label="Tukang dan upah" className={cardCls}>
              <TukangField info={info} />
              <UpahField
                value={draft.upah}
                onChange={draft.setUpah}
                last={lastWage}
                label={many ? "Upah jahit semua kode" : undefined}
              />
            </section>
            <Fold title="Nomor dan tanggal" summary={fmtDate(info.tanggal)}>
              <NomorTanggalFields info={info} />
            </Fold>
          </div>
        </div>
      </div>
    </TaskScreen>
  );
}
