import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { ImageIcon, Upload } from "lucide-react";
import { useRef } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { FieldHint } from "../../../shared/components/ui/Field";
import { useBrandPin, useReplaceBrandPin } from "../hooks";

export function BrandPinPanel() {
  const { url, loading, error } = useBrandPin();
  const { replacePin, uploading } = useReplaceBrandPin();
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    try {
      await replacePin(file);
      toast.success("Foto pin diganti. Generate berikutnya pakai pin ini.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload foto pin gagal. Coba lagi.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pin Brand</CardTitle>
      </CardHeader>
      <CardBody className="flex flex-col gap-4">
        <FieldHint>
          Foto pin asli ini ikut dikirim ke AI setiap generate foto produk, supaya bentuk pin di
          hasil foto sama persis dengan aslinya. AI juga dilarang menambah logo atau tulisan lain.
          Pakai foto pin saja dengan latar polos.
        </FieldHint>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-32 w-72 items-center justify-center overflow-hidden rounded-lg border border-aurum-border bg-aurum-surface-raised">
            {loading ? (
              <span className="text-sm text-aurum-text-muted">Memuat...</span>
            ) : url ? (
              <img src={url} alt="Pin brand" className="h-full w-full object-contain" />
            ) : (
              <span className="flex flex-col items-center gap-1 text-sm text-aurum-text-muted">
                <ImageIcon className="h-5 w-5" />
                {error ? "Gagal memuat foto pin" : "Belum ada foto pin"}
              </span>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            aria-label="Pilih foto pin"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <Button type="button" loading={uploading} onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" />
            {url ? "Ganti Foto Pin" : "Upload Foto Pin"}
          </Button>
        </div>
        <p className="text-xs text-aurum-text-muted">
          Kalau belum ada foto pin, generate tetap jalan tanpa pin.
        </p>
      </CardBody>
    </Card>
  );
}
