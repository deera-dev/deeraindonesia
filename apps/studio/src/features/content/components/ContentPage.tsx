import { Button } from "@deera/shared/components/aurum";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "../../../shared/components/ui/Card";
import { Input } from "../../../shared/components/ui/Field";
import { totalPages, useContentPosts } from "../hooks";
import { CalendarPanel } from "./CalendarPanel";
import { NewPostPanel } from "./NewPostPanel";
import { PostCard } from "./PostCard";

function tileCls(tone: "lime" | "sky"): string {
  return `aurum-tile aurum-tile--${tone} flex min-h-[104px] flex-col justify-between gap-3 text-left font-extrabold leading-tight transition-transform active:scale-[0.98]`;
}

export default function ContentPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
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
      <h1 className="mb-4 font-display text-[26px] leading-tight text-aurum-text">Konten</h1>
      {(!creating || !planning) && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:max-w-xl">
          {!creating && (
            <button type="button" onClick={() => setCreating(true)} className={tileCls("lime")}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/60">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </span>
              Buat Konten Baru
            </button>
          )}
          {!planning && (
            <button type="button" onClick={() => setPlanning(true)} className={tileCls("sky")}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/60">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              Jadwal Sebulan
            </button>
          )}
        </div>
      )}

      {planning && <CalendarPanel onClose={() => setPlanning(false)} />}
      {creating && <NewPostPanel onClose={() => setCreating(false)} />}

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-aurum-text-muted" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari kode produk"
          aria-label="Cari konten"
          className="rounded-full bg-aurum-surface pl-10"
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
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {pages > 1 && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-aurum-text-muted">
              <span>
                {total} konten · halaman {page + 1} dari {pages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pages - 1}
                  onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
