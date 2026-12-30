import { Button, PageHeader, Tabs } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { ISTILAH_ADMIN } from "@deera/shared/lib/istilah";
import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import { CalonCustomerList, useCalonCustomerListQuery } from "../../calon-customer";
import { usePelangganList } from "../hooks";
import type { Pelanggan } from "../schema";
import PelangganDetailModal from "./PelangganDetailModal";
import PelangganList from "./PelangganList";

type Tab = "pelanggan" | "calon";

export default function PelangganPage() {
  const routeSearch: { tab?: unknown } = useSearch({ strict: false });
  const [tab, setTab] = useState<Tab>(routeSearch.tab === "calon" ? "calon" : "pelanggan");
  const { pelanggan, loading, error } = usePelangganList();
  const { data: calon = [] } = useCalonCustomerListQuery();
  const [selected, setSelected] = useState<Pelanggan | null>(null);
  const [addingCalon, setAddingCalon] = useState(false);

  useSearchTarget(
    "/penjualan/pelanggan",
    ({ tab: nextTab, open, create }) => {
      setTab(nextTab === "calon" ? "calon" : "pelanggan");
      if (nextTab === "calon") {
        setAddingCalon(!!create);
        if (open) highlightRecord(open);
      } else {
        setSelected(pelanggan.find((p) => p.id === open) ?? null);
      }
    },
    !loading,
  );

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <div className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="Pelanggan"
          action={
            tab === "calon" ? (
              <Button size="sm" onClick={() => setAddingCalon(true)}>
                + Tambah Calon
              </Button>
            ) : undefined
          }
        />
        <GroupChips />
        <Tabs<Tab>
          label="Jenis pelanggan"
          value={tab}
          onChange={(next) => {
            setTab(next);
            setSelected(null);
          }}
          tabs={[
            { value: "pelanggan", label: "Pelanggan", count: pelanggan.length },
            { value: "calon", label: ISTILAH_ADMIN.calonCustomer, count: calon.length },
          ]}
        />
      </div>

      <div className="px-3 py-4 md:px-8 xl:px-10 2xl:px-12 md:py-6">
        {tab === "pelanggan" ? (
          <PelangganList
            pelanggan={pelanggan}
            loading={loading}
            error={error}
            selectedId={selected?.id}
            onOpen={setSelected}
          />
        ) : (
          <CalonCustomerList adding={addingCalon} onAddingChange={setAddingCalon} />
        )}
      </div>

      {selected && <PelangganDetailModal pelanggan={selected} onClose={() => setSelected(null)} />}

      <BackToTop />
    </main>
  );
}
