import { Button, FilterBar } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { Plus, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
import { Card } from "../../../shared/components/ui/Card";
import { PAGES_AT_ONCE, useContentPosts } from "../hooks";
import { CalendarPanel } from "./CalendarPanel";
import { NewPostPanel } from "./NewPostPanel";
import { PostGroups } from "./PostGroups";

export default function ContentPage({ productKode = null }: { productKode?: string | null }) {
  const wide = useWideScreen(TABLE_WIDTH);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [maxPages, setMaxPages] = useState(PAGES_AT_ONCE);
  const [startKode, setStartKode] = useState(productKode);
  const [creating, setCreating] = useState(!!productKode);
  const [planning, setPlanning] = useState(false);
  const { posts, total, loading, fetching, error } = useContentPosts(search, maxPages);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setMaxPages(PAGES_AT_ONCE);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const searchBar = (
    <FilterBar search={searchInput} onSearch={setSearchInput} placeholder="Cari kode produk" />
  );

  return (
    <>
      {creating && (
        <NewPostPanel
          productKode={startKode}
          onClose={() => {
            setCreating(false);
            setStartKode(null);
          }}
        />
      )}
      <div hidden={creating}>
        <div className="mb-3 flex flex-wrap items-center gap-1">
          <h1 className="flex-1 font-display text-[26px] leading-tight text-aurum-text lg:flex-none lg:pr-4">
            Konten
          </h1>
          {wide && <div className="flex-1">{searchBar}</div>}
          <Button variant="highlight" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Konten
          </Button>
          {!planning && (
            <MoreMenu
              items={[{ label: "Isi jadwal sebulan", onSelect: () => setPlanning(true) }]}
            />
          )}
        </div>

        {planning && <CalendarPanel onClose={() => setPlanning(false)} />}

        {!wide && <div className="max-w-xl">{searchBar}</div>}

        {error ? (
          <p className="text-sm text-aurum-danger">Gagal memuat konten. Coba muat ulang halaman.</p>
        ) : loading ? (
          <p className="text-sm text-aurum-text-muted">Memuat...</p>
        ) : posts.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <Sparkles className="h-8 w-8 text-aurum-text-muted" />
            <p className="text-sm text-aurum-text-muted">
              {search
                ? `Tidak ada konten dengan kode produk yang cocok dengan "${search}".`
                : "Belum ada konten dibuat."}
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {posts.length < total && (
              <div className="rounded-[22px] bg-aurum-surface p-3.5">
                <p className="text-sm font-semibold text-aurum-text">
                  Baru {posts.length} konten terbaru yang dimuat dari {total}. Konten yang lebih
                  lama bisa aja ada yang jadwalnya hari ini.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  loading={fetching}
                  onClick={() => setMaxPages((n) => n + PAGES_AT_ONCE)}
                >
                  Muat yang lebih lama
                </Button>
              </div>
            )}
            <PostGroups posts={posts} now={new Date()} />
          </div>
        )}
      </div>
    </>
  );
}
