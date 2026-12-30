import { Button } from "@deera/shared/components/aurum";
import { Fragment, useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import { entryTotal } from "../formUtils";
import { type HppFormStart, useHppForm } from "../hooks";
import type { SaveHppTemplatePayload } from "../schema";
import { fmtRp, hasHpp } from "../utils";
import BahanCostCard from "./BahanCostCard";
import BahanPickerModal from "./BahanPickerModal";
import ExtraSpreadModal from "./ExtraSpreadModal";
import { headingCls, mutedCls } from "./fields";
import PickKodeModal from "./PickKodeModal";
import ProdukCostCard from "./ProdukCostCard";
import SimilarCard from "./SimilarCard";

export default function HPPFormScreen({
  start,
  onSave,
  onClose,
}: {
  start: HppFormStart;
  onSave: (payloads: SaveHppTemplatePayload[]) => Promise<unknown>;
  onClose: () => void;
}) {
  const form = useHppForm(start, onSave);
  const [picking, setPicking] = useState<"kode" | "bahan" | "extra" | null>(null);
  const { produkList, bahanItems, editing } = form;
  const kodes = produkList.map((p) => p.kode);
  const withHpp = new Set(form.templates.filter(hasHpp).map((t) => t.kode_produk));
  const isMany = kodes.length > 1;

  return (
    <TaskScreen
      title={editing ? `HPP ${editing.kode_produk}` : `Isi HPP ${kodes[0]}`}
      note={isMany && `Sekalian ${kodes.slice(1).join(", ")}`}
      onBack={onClose}
      error={form.error}
      summary={
        isMany ? (
          <span role="group" aria-label="Ringkasan HPP" className="block">
            {produkList.map((p) => (
              <span key={p.kode} className="block">
                {p.kode}{" "}
                <b className="text-aurum-text tabular-nums">
                  {fmtRp(entryTotal(p, form.input).total)}
                </b>
              </span>
            ))}
          </span>
        ) : (
          "HPP per baju"
        )
      }
      total={isMany ? undefined : fmtRp(entryTotal(produkList[0]!, form.input).total)}
      footer={
        <Button variant="highlight" loading={form.saving} onClick={() => void form.save()}>
          {isMany ? `Simpan ${kodes.length} kode` : "Simpan"}
        </Button>
      }
    >
      <div className="max-w-6xl lg:max-w-none space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-4 lg:items-start">
        <div className="space-y-3 2xl:space-y-0 2xl:grid 2xl:grid-cols-2 2xl:gap-4 2xl:items-start">
          {!editing && <SimilarCard form={form} />}
          <div className="flex items-center justify-between gap-3 px-1 2xl:col-span-2">
            <h2 className={headingCls}>Bahan</h2>
            {isMany && <p className={mutedCls}>Sama buat {kodes.length} kode</p>}
          </div>
          {bahanItems.map((b, i) => (
            <BahanCostCard
              key={i}
              bahan={b}
              options={form.bahanOptions}
              actions={form.bahanAt(i)}
            />
          ))}
          <Button variant="outline" className="w-full" onClick={() => setPicking("bahan")}>
            + Bahan
          </Button>
          {produkList
            .filter((p) => p.extra_bahan.length > 0)
            .map((p) => (
              <Fragment key={p.kode}>
                <div className="flex items-center justify-between gap-3 px-1 pt-2 2xl:col-span-2">
                  <h2 className={headingCls}>Gelar tambahan</h2>
                  <p className={mutedCls}>Cuma buat {p.kode}</p>
                </div>
                {p.extra_bahan.map((b, i) => (
                  <BahanCostCard
                    key={i}
                    bahan={b}
                    options={form.bahanOptions}
                    actions={form.extraSpreadAt(p.kode, i)}
                    extraFor={{
                      kode: p.kode,
                      made: form.input.produksiTotalByKode[p.kode] ?? 0,
                    }}
                  />
                ))}
              </Fragment>
            ))}
          <Button variant="outline" className="w-full" onClick={() => setPicking("extra")}>
            + Gelar tambahan{isMany && " buat satu kode"}
          </Button>
        </div>
        <div className="space-y-3">
          <h2 className={`px-1 ${headingCls}`}>Ongkos</h2>
          {produkList.map((p, i) => (
            <ProdukCostCard
              key={p.kode}
              produk={p}
              form={form}
              canRemove={isMany && (!editing || i > 0)}
            />
          ))}
          {form.leftOut.map((kode) => (
            <Button
              key={kode}
              variant="outline"
              className="w-full"
              onClick={() => form.addProduk(kode)}
            >
              + {kode}, belum ada HPP
            </Button>
          ))}
          {!editing && (
            <Button variant="outline" className="w-full" onClick={() => setPicking("kode")}>
              + Kode yang bahannya sama
            </Button>
          )}
        </div>
      </div>
      {picking === "bahan" && (
        <BahanPickerModal
          options={form.bahanOptions}
          onSelect={(opt) => {
            setPicking(null);
            form.addBahan(opt);
          }}
          onClose={() => setPicking(null)}
        />
      )}
      {picking === "extra" && <ExtraSpreadModal form={form} onClose={() => setPicking(null)} />}
      {picking === "kode" && (
        <PickKodeModal
          title="Tambah kode"
          items={form.products
            .filter((p) => !kodes.includes(p.kode))
            .map((p) => ({
              kode: p.kode,
              photo: p.image,
              bahan: p.bahan,
              note: withHpp.has(p.kode) ? "Udah ada HPP" : undefined,
            }))}
          onPick={(kode) => {
            setPicking(null);
            form.addProduk(kode);
          }}
          onClose={() => setPicking(null)}
        />
      )}
    </TaskScreen>
  );
}
