import { Button } from "@deera/shared/components/aurum";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Input } from "../../../shared/components/ui/Field";
import { ImageUploadField } from "../../../shared/components/ui/ImageUploadField";
import { canAddSeri, type GenerateFormApi, MAX_SERI } from "../hooks";
import { Section } from "./Section";

export function SeriSection({ api }: { api: GenerateFormApi }) {
  const { form } = api;
  const [warna, setWarna] = useState("");
  const full = form.seriEntries.length >= MAX_SERI;

  function add() {
    if (!canAddSeri(form, warna)) return;
    api.addSeri(warna);
    setWarna("");
  }

  return (
    <Section
      title="Seri Warna (opsional)"
      hint={`Tiap warna jadi 2 foto tambahan (depan & belakang). Maksimal ${MAX_SERI} warna. Upload foto flat-lay warna itu.`}
    >
      <div className="mb-4 flex max-w-sm gap-2">
        <Input
          aria-label="Nama warna seri"
          placeholder="Contoh: MAROON"
          value={warna}
          disabled={full}
          onChange={(e) => setWarna(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" onClick={add} disabled={!canAddSeri(form, warna)}>
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>
      {full && (
        <p className="mb-3 text-xs text-aurum-text-muted">
          Sudah {MAX_SERI} warna, jumlah maksimal.
        </p>
      )}
      <div className="flex flex-wrap gap-4">
        {form.seriEntries.map((entry) => (
          <div key={entry.warna} className="relative w-36">
            <ImageUploadField
              label={entry.warna}
              folder="generate-input"
              aspect="aspect-[3/4]"
              required
              value={entry.image}
              onChange={(url) => api.setSeriImage(entry.warna, url)}
            />
            <button
              type="button"
              aria-label={`Hapus warna ${entry.warna}`}
              onClick={() => api.removeSeri(entry.warna)}
              className="absolute right-0 top-0 rounded p-0.5 text-aurum-text-muted hover:text-aurum-danger"
            >
              <X className="h-4 w-4" />
            </button>
            {!entry.image && (
              <p className="mt-1 text-[11px] text-aurum-text-muted">
                Belum ada foto, warna ini dilewati.
              </p>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}
