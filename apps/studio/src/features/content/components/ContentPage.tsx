import { Button, FilterBar } from "@deera/shared/components/aurum";
import { ChevronLeft, ChevronRight, Plus, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { MoreMenu } from "../../../shared/components/MoreMenu";
import { Card } from "../../../shared/components/ui/Card";
import { totalPages, useContentPosts } from "../hooks";
import { CalendarPanel } from "./CalendarPanel";
import { NewPostPanel } from "./NewPostPanel";
import { PostGroups } from "./PostGroups";

export default function ContentPage({ productKode = null }: { productKode?: string | null }) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [startKode, setStartKode] = useState(productKode);
  const [creating, setCreating] = useState(!!productKode);
  const [planning, setPlanning] = useState(false);
  const { posts, total, loading, error } = useContentPosts(search, page);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const pages = totalPages(total);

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
        <div className="mb-3 flex items-center gap-1">
          <h1 className="min-w-0 flex-1 font-display text-[26px] leading-tight text-aurum-text">
            Konten
          </h1>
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

        <div className="max-w-xl">
          <FilterBar
            search={searchInput}
            onSearch={setSearchInput}
            placeholder="Cari kode produk"
          />
        </div>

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
            <PostGroups posts={posts} now={new Date()} />
            {pages > 1 && (
              <div className="mt-1 flex items-center justify-between gap-3 text-sm text-aurum-text-muted">
                <span>
                  {page + 1} / {pages} · {total} konten
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page === 0}
                    aria-label="Sebelumnya"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= pages - 1}
                    aria-label="Berikutnya"
                    onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
