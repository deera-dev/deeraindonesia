import {
  Button,
  ChoiceChips,
  GroupLabel,
  InfoTip,
  Modal,
  RowList,
  StickyActions,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import CocokkanStokHeader from "../../../shared/components/CocokkanStokHeader";
import type { BenarkanHasil } from "../api";
import { useApplyBenarkanStokMassal, useBenarkanStokList } from "../hooks";
import { ringkasPilihan } from "../utils";
import BenarkanStokCard from "./BenarkanStokCard";
import BenarkanStokTable from "./BenarkanStokTable";
import KonfirmasiModal from "./KonfirmasiModal";
import RincianStok from "./RincianStok";

function toggleSet(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export default function BenarkanStokPage() {
  const [hanyaGudang, setHanyaGudang] = useState(true);
  const { perluDibenarkan, perluDicek, loading, refreshing, error, reload } = useBenarkanStokList({
    hanyaGudang,
  });
  const { apply, applying } = useApplyBenarkanStokMassal();
  const [dikecualikan, setDikecualikan] = useState<Set<string>>(() => new Set());
  const [terbuka, setTerbuka] = useState<Set<string>>(() => new Set());
  const asTable = useWideScreen(TABLE_WIDTH);
  const [rincianId, setRincianId] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [hasil, setHasil] = useState<BenarkanHasil[] | null>(null);

  const bisaDipilih = useMemo(
    () => perluDibenarkan.filter((it) => it.changes.length > 0),
    [perluDibenarkan],
  );
  const terpilih = useMemo(
    () => bisaDipilih.filter((it) => !dikecualikan.has(it.id)),
    [bisaDipilih, dikecualikan],
  );
  const ringkasan = ringkasPilihan(terpilih);
  const semuaTerpilih = terpilih.length === bisaDipilih.length;

  async function handleTerapkan() {
    setProgress({ done: 0, total: terpilih.length });
    try {
      const res = await apply(terpilih, (done, total) => setProgress({ done, total }), {
        hanyaGudang,
      });
      setHasil(res);
    } catch (err) {
      toast.error(friendlyError("mengurangi stok kelebihan", err));
    } finally {
      setProgress(null);
    }
  }

  function tutupKonfirmasi() {
    setKonfirmasi(false);
    if (hasil) {
      setHasil(null);
      setDikecualikan(new Set());
    }
  }

  const isPicked = (id: string) => !dikecualikan.has(id);
  const togglePick = (id: string) => setDikecualikan((s) => toggleSet(s, id));
  const fixable = bisaDipilih.find((it) => it.id === rincianId);
  const rincian = asTable
    ? (fixable ?? [...perluDibenarkan, ...perluDicek].find((it) => it.id === rincianId))
    : undefined;

  const card = (it: Parameters<typeof BenarkanStokCard>[0]["item"]) => ({
    item: it,
    terbuka: terbuka.has(it.id),
    onToggleDetail: (id: string) => setTerbuka((s) => toggleSet(s, id)),
  });

  return (
    <main className="min-h-screen flex flex-col bg-aurum-bg text-aurum-text pb-20 md:pb-0 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <CocokkanStokHeader active="kelebihan" />
      </header>

      <div className="flex-1 px-4 pt-3 pb-4 md:px-8 xl:px-10 2xl:px-12">
        {loading ? (
          <p className="py-14 text-center font-body text-base text-aurum-text-muted">
            Menghitung stok seharusnya semua produk...
          </p>
        ) : error ? (
          <div className="py-6 space-y-3 font-body text-base text-aurum-danger">
            <p>Gagal memuat data. Periksa internet, lalu coba lagi.</p>
            <Button variant="outline" onClick={() => reload()}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <>
            <div data-testid="pilihan-potong" className="lg:flex lg:items-end lg:gap-5">
              <ChoiceChips
                label="Potong stok dari"
                options={[
                  { value: "gudang", label: "Gudang saja" },
                  { value: "semua", label: "Gudang, lalu pasar" },
                ]}
                value={[hanyaGudang ? "gudang" : "semua"]}
                onToggle={(v) => setHanyaGudang(v === "gudang")}
              />
              <p className="mt-2 font-body text-sm text-aurum-text-muted lg:mt-0 lg:pb-3">
                {hanyaGudang
                  ? "Stok pasar dan Ngorder tidak diubah."
                  : "Gudang dulu, kalau kurang baru Cideng, Tegalgubug, atau Ngorder."}{" "}
                <InfoTip text="Stok seharusnya = Produksi − Reject − (Terjual − Retur + Dikirim). Yang kelebihan dikurangi rata antar warna, caranya sama seperti tombol Benarkan di detail produk." />
              </p>
            </div>

            <section>
              <GroupLabel>Perlu dibenarkan ({perluDibenarkan.length})</GroupLabel>
              {(bisaDipilih.length > 0 || refreshing) && (
                <div className="flex items-center justify-between gap-3 px-1 font-body text-sm font-semibold text-aurum-text-muted">
                  <span>{refreshing ? "Memuat ulang..." : "Tap buat pilih atau batal"}</span>
                  {bisaDipilih.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDikecualikan(
                          semuaTerpilih ? new Set(bisaDipilih.map((it) => it.id)) : new Set(),
                        )
                      }
                      className="min-h-11 font-bold text-aurum-text underline underline-offset-4"
                    >
                      {semuaTerpilih ? "Kosongkan pilihan" : "Pilih semua"}
                    </button>
                  )}
                </div>
              )}
              {perluDibenarkan.length === 0 ? (
                <p className="py-8 text-center font-body text-base text-aurum-text-muted">
                  Semua stok sudah sesuai dengan produksi. Tidak ada yang perlu dibenarkan.
                </p>
              ) : asTable ? (
                <BenarkanStokTable
                  items={perluDibenarkan}
                  dipilih={isPicked}
                  onToggle={togglePick}
                  openId={rincianId}
                  onRincian={setRincianId}
                />
              ) : (
                <RowList>
                  {perluDibenarkan.map((it) => (
                    <BenarkanStokCard
                      key={it.id}
                      {...card(it)}
                      dipilih={it.changes.length > 0 && isPicked(it.id)}
                      onToggle={togglePick}
                    />
                  ))}
                </RowList>
              )}
            </section>

            {perluDicek.length > 0 && (
              <section>
                <GroupLabel>Perlu dicek manual ({perluDicek.length})</GroupLabel>
                <p className="px-1 pb-2 font-body text-sm text-aurum-text-muted">
                  Yang laku sudah melebihi produksi, jadi salahnya bukan di stok. Tidak ikut
                  dibenarkan.
                </p>
                {asTable ? (
                  <BenarkanStokTable
                    items={perluDicek}
                    mode="cek"
                    openId={rincianId}
                    onRincian={setRincianId}
                  />
                ) : (
                  <RowList>
                    {perluDicek.map((it) => (
                      <BenarkanStokCard key={it.id} {...card(it)} mode="cek" />
                    ))}
                  </RowList>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {!loading && bisaDipilih.length > 0 && (
        <StickyActions
          summary={`${ringkasan.ukuran} ukuran, ${ringkasan.produk} produk`}
          total={`Kurang ${ringkasan.totalKurang} pcs`}
        >
          <Button
            variant="highlight"
            onClick={() => setKonfirmasi(true)}
            disabled={terpilih.length === 0}
          >
            Benarkan
          </Button>
        </StickyActions>
      )}

      {rincian && (
        <Modal
          open
          dock
          compact
          closeOnBack
          photo={rincian.image}
          title={rincian.kode}
          subtitle={rincian.size}
          onClose={() => setRincianId(null)}
        >
          <div className="space-y-2">
            <RincianStok item={rincian} canFix={!!fixable} />
          </div>
        </Modal>
      )}
      {konfirmasi && (
        <KonfirmasiModal
          items={terpilih}
          ringkasan={ringkasan}
          hanyaGudang={hanyaGudang}
          applying={applying}
          progress={progress}
          hasil={hasil}
          onConfirm={handleTerapkan}
          onClose={tutupKonfirmasi}
        />
      )}
      <BackToTop offsetPx={160} />
    </main>
  );
}
