import { Button, PageHeader, Tabs } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { ISTILAH_ADMIN } from "@deera/shared/lib/istilah";
import { useSearch } from "@tanstack/react-router";
import { useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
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

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <div className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="Pelanggan"
          description="Pembeli yang tercatat di POS dan calon pelanggan yang mau didatangi."
          action={
            tab === "calon" ? (
              <Button size="sm" onClick={() => setAddingCalon(true)}>
                + Tambah Calon
              </Button>
            ) : undefined
          }
        />
        <Tabs<Tab>
          label="Jenis pelanggan"
          value={tab}
          onChange={setTab}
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
            onOpen={setSelected}
          />
        ) : (
          <CalonCustomerList adding={addingCalon} onAddingChange={setAddingCalon} />
        )}
      </div>

      {selected && <PelangganDetailModal pelanggan={selected} onClose={() => setSelected(null)} />}

      <BackToTop />
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
