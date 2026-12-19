import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "../../../shared/components/AppShell";
import { Button } from "../../../shared/components/ui/Button";
import { Card } from "../../../shared/components/ui/Card";
import { Input } from "../../../shared/components/ui/Field";
import { totalPages, useContentPosts } from "../hooks";
import { CalendarPanel } from "./CalendarPanel";
import { NewPostPanel } from "./NewPostPanel";
import { PostCard } from "./PostCard";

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
    <AppShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-gold-soft">Content Studio</p>
          <h1 className="font-display text-2xl text-text">Konten</h1>
          <p className="mt-1 text-sm text-text-muted">
            Buat konten Instagram dari foto produk, ubah caption, atur jadwal, atau hapus draft.
            Publish langsung ke Instagram belum dipindahkan ke sini.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!planning && (
            <Button type="button" variant="outline" onClick={() => setPlanning(true)}>
              <CalendarDays className="h-4 w-4" />
              Jadwal Sebulan
            </Button>
          )}
          {!creating && (
            <Button type="button" onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" />
              Buat Konten Baru
            </Button>
          )}
        </div>
      </div>

      {planning && <CalendarPanel onClose={() => setPlanning(false)} />}
      {creating && <NewPostPanel onClose={() => setCreating(false)} />}

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-faint" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari kode produk..."
          aria-label="Cari konten"
          className="pl-9"
        />
      </div>

      {error ? (
        <p className="text-sm text-danger">Gagal memuat konten. Coba muat ulang halaman.</p>
      ) : loading ? (
        <p className="text-sm text-text-faint">Memuat...</p>
      ) : posts.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <Sparkles className="h-8 w-8 text-text-faint" />
          <p className="text-sm text-text-muted">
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
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3 text-xs text-text-faint">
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
    </AppShell>
  );
}
