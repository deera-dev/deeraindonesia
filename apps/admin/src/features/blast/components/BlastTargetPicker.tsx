import { choiceChipClass, FilterBar, Tabs } from "@deera/shared/components/aurum";
import { ISTILAH_ADMIN } from "@deera/shared/lib/istilah";
import { useMemo, useState } from "react";
import { CalonCustomerFormModal, useCalonCustomerListQuery } from "../../calon-customer";
import type { CalonCustomer } from "../../calon-customer/schema";
import { distinctDaerahList, TokoFormModal, useTokoListQuery } from "../../ngorder";
import type { Toko } from "../../ngorder/schema";
import { usePelangganList } from "../../pelanggan";
import type { Pelanggan } from "../../pelanggan/schema";
import { filterTargets } from "../hooks";
import BlastTargetRow from "./BlastTargetRow";

const SOURCE_EMPTY: Record<string, string> = {
  toko: "Belum ada toko Ngorder",
  pelanggan: "Tidak ada pelanggan cocok",
  calon: "Belum ada calon pelanggan",
};

export interface BlastTargetSelection {
  key: string;
  source: string;
  contactId: string;
  nama: string;
  noHp: string | null;
}

type TargetTab = "toko" | "pelanggan" | "calon";

export default function BlastTargetPicker({
  selected,
  onToggle,
  onSelectMany,
}: {
  selected: Map<string, BlastTargetSelection>;
  onToggle: (t: BlastTargetSelection) => void;
  onSelectMany: (list: BlastTargetSelection[]) => void;
}) {
  const [tab, setTab] = useState<TargetTab>("toko");
  const [addingToko, setAddingToko] = useState(false);
  const [belumSaja, setBelumSaja] = useState(false);
  const [search, setSearch] = useState("");
  const [addingCalon, setAddingCalon] = useState(false);

  const { pelanggan: pelangganList = [] } = usePelangganList();
  const { data: calonList = [] } = useCalonCustomerListQuery();
  const { data: tokoList = [] } = useTokoListQuery();
  const daerahOptions = useMemo(() => distinctDaerahList(tokoList), [tokoList]);

  const list: Array<Toko | Pelanggan | CalonCustomer> =
    tab === "toko" ? tokoList : tab === "pelanggan" ? pelangganList : calonList;

  const filtered = useMemo(
    () => filterTargets(list, { tab, search, belumSaja }),
    [list, search, tab, belumSaja],
  );

  function keyFor(c: Toko | Pelanggan | CalonCustomer) {
    return `${tab}:${c.id}`;
  }

  function selectAllVisible() {
    onSelectMany(
      filtered.map((c) => ({
        key: keyFor(c),
        source: tab,
        contactId: c.id,
        nama: c.nama,
        noHp: c.no_hp,
      })),
    );
  }

  const allVisibleSelected = filtered.length > 0 && filtered.every((c) => selected.has(keyFor(c)));

  return (
    <div>
      <div>
        <Tabs
          label="Sumber penerima"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "toko", label: "Toko Ngorder" },
            { value: "pelanggan", label: "Pelanggan" },
            { value: "calon", label: ISTILAH_ADMIN.calonCustomer },
          ]}
        />
      </div>

      <div className="px-4 pb-2 space-y-2 lg:space-y-0 lg:pb-4 lg:flex lg:items-center lg:gap-3">
        <div className="lg:w-[420px]">
          <FilterBar search={search} onSearch={setSearch} placeholder="Cari nama atau no HP" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={selectAllVisible}
            disabled={allVisibleSelected}
            className={choiceChipClass(false)}
          >
            Pilih semua
          </button>
          {tab === "toko" && (
            <button
              type="button"
              onClick={() => setBelumSaja((v) => !v)}
              aria-pressed={belumSaja}
              className={choiceChipClass(belumSaja)}
            >
              Belum didatangi
            </button>
          )}
          {(tab === "toko" || tab === "calon") && (
            <button
              type="button"
              onClick={() => (tab === "toko" ? setAddingToko(true) : setAddingCalon(true))}
              className={choiceChipClass(false)}
            >
              {tab === "toko" ? "+ Toko" : "+ Calon"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-4 mb-4 rounded-[22px] bg-aurum-surface overflow-hidden divide-y divide-aurum-border lg:divide-y-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(400px,1fr))] lg:gap-2 lg:bg-transparent lg:rounded-none">
        {filtered.length === 0 && (
          <p className="text-center text-sm text-aurum-text-muted py-12 lg:col-span-full">
            {SOURCE_EMPTY[tab]}
          </p>
        )}
        {filtered.map((c) => {
          const k = keyFor(c);
          return (
            <BlastTargetRow
              key={c.id}
              contact={c}
              isToko={tab === "toko"}
              selected={selected.has(k)}
              onToggle={() =>
                onToggle({ key: k, source: tab, contactId: c.id, nama: c.nama, noHp: c.no_hp })
              }
            />
          );
        })}
      </div>

      {addingToko && (
        <TokoFormModal
          daerahOptions={daerahOptions}
          onClose={() => setAddingToko(false)}
          onSaved={(row) => {
            onToggle({
              key: `toko:${row.id}`,
              source: "toko",
              contactId: row.id,
              nama: row.nama,
              noHp: row.no_hp,
            });
          }}
        />
      )}

      {addingCalon && (
        <CalonCustomerFormModal
          onClose={() => setAddingCalon(false)}
          onSaved={(row) => {
            onToggle({
              key: `calon:${row.id}`,
              source: "calon",
              contactId: row.id,
              nama: row.nama,
              noHp: row.no_hp,
            });
          }}
        />
      )}
    </div>
  );
}
