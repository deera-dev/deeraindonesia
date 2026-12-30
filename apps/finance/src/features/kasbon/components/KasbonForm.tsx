import { Button, ChoiceChips, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { matchWords } from "@deera/shared/lib/suggest";
import { type FormEvent, useState } from "react";
import TanggalField from "../../../shared/components/TanggalField";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls, linkCls, localDateStr } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useCreateOrAccumulateKasbon, useUpdateKasbonJumlah } from "../hooks";
import type { Kasbon } from "../schema";
import { catatanPendek, urutKaryawan } from "../utils";
import JumlahCepat from "./JumlahCepat";

const JUMLAH_CEPAT = [100_000, 200_000, 300_000, 500_000, 1_000_000];

interface KasbonFormProps {
  initial?: Kasbon | null;
  karyawanList: Karyawan[];
  existingRows?: Kasbon[];
  onSave: () => void;
  onClose: () => void;
}

export default function KasbonForm({
  initial,
  karyawanList,
  existingRows,
  onSave,
  onClose,
}: KasbonFormProps) {
  const isEdit = !!initial?.id;
  /** Room for everyone's name beside the amount. A change has no names to pick, so it stays small. */
  const wide = useWideScreen(TABLE_WIDTH) && !isEdit;
  const createOrAccumulateKasbon = useCreateOrAccumulateKasbon();
  const updateKasbonJumlah = useUpdateKasbonJumlah();
  const [karyawanId, setKaryawanId] = useState(initial?.karyawan_id ?? "");
  const [tanggal, setTanggal] = useState(initial?.tanggal ?? localDateStr());
  const [jumlah, setJumlah] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);

  const noteRef = useFieldPicks(
    matchWords(catatanPendek((existingRows ?? []).map((r) => r.keterangan)), keterangan),
  );
  const [choosing, setChoosing] = useState(!initial?.karyawan_id);
  const nama =
    karyawanList.find((k) => k.id === karyawanId)?.nama ?? initial?.karyawan?.nama ?? "—";
  const jumlahPlaceholder = isEdit ? String(initial!.jumlah) : "0";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }

    const effJumlah = jumlah !== "" ? Number(jumlah) : isEdit ? initial!.jumlah : 0;
    if (!effJumlah || effJumlah <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }
    if (effJumlah > 100_000_000) {
      toast.error("Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.");
      return;
    }

    setSaving(true);
    try {
      const ket = keterangan.trim() || null;

      if (isEdit) {
        const totalDibayar = initial!.jumlah - initial!.sisa;
        if (effJumlah < totalDibayar) {
          toast.error(
            `Jumlah baru tidak boleh kurang dari yang sudah dibayar (${fmtRp(totalDibayar)}).`,
          );
          setSaving(false);
          return;
        }
        const { newSisa } = await updateKasbonJumlah({
          initial: initial!,
          jumlah: effJumlah,
          tanggal,
          keterangan: ket,
        });
        toast.success(`Kasbon diperbarui — jumlah ${fmtRp(effJumlah)}, sisa ${fmtRp(newSisa)}.`);
      } else {
        const result = await createOrAccumulateKasbon({
          karyawanId,
          tanggal,
          jumlah: effJumlah,
          keterangan: ket,
          existingRows,
        });
        if (result.accumulated) {
          toast.success(
            `Ditambahkan ke kasbon ${result.karyawanNama} yang sudah ada. Total sekarang ${fmtRp(result.newJumlah)}.`,
          );
        } else {
          toast.success(`Kasbon ${fmtRp(effJumlah)} dicatat.`);
        }
      }
      onSave();
    } catch (err) {
      toast.error(errorText("Kasbon belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? "Edit Kasbon" : "Kasbon Baru"}
      onClose={onClose}
      size={wide ? "wide" : "default"}
      compact
      closeOnBack
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button
            type="submit"
            form="kasbon-form"
            variant="highlight"
            className="flex-[1.6]"
            loading={saving}
          >
            {saving ? "Menyimpan..." : jumlah ? `Simpan ${fmtRp(Number(jumlah) || 0)}` : "Simpan"}
          </Button>
        </>
      }
    >
      <form
        id="kasbon-form"
        onSubmit={handleSubmit}
        className={
          wide
            ? "grid grid-cols-2 grid-rows-[auto_auto_auto_1fr] gap-x-6 gap-y-5 items-start [&>*]:col-start-2"
            : "space-y-5"
        }
      >
        {choosing || wide ? (
          <div className={wide ? "!col-start-1 row-start-1 row-span-4" : undefined}>
            <ChoiceChips
              label="Siapa?"
              options={urutKaryawan(karyawanList, existingRows ?? []).map((k) => ({
                value: k.id,
                label: k.nama,
              }))}
              value={[karyawanId]}
              onToggle={(id) => {
                setKaryawanId(id);
                setChoosing(false);
              }}
            />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="font-body text-lg font-extrabold text-aurum-text">{nama}</p>
            {!isEdit && (
              <button
                type="button"
                onClick={() => setChoosing(true)}
                className={`${linkCls} min-h-11 px-1`}
              >
                Ganti orang
              </button>
            )}
          </div>
        )}
        {!isEdit &&
          karyawanId &&
          (existingRows ?? []).some(
            (r) => r.karyawan_id === karyawanId && r.status === "belum",
          ) && (
            <p className="font-body text-sm font-semibold text-aurum-warning">
              Sudah ada kasbon belum lunas, jumlahnya ditambahkan ke kasbon itu.
            </p>
          )}

        <div className="space-y-2">
          <JumlahCepat
            id="kasbon-jumlah"
            label="Jumlah pinjam"
            value={jumlah}
            onChange={setJumlah}
            amounts={JUMLAH_CEPAT}
            placeholder={jumlahPlaceholder}
          />
          {isEdit && (
            <p className="font-body text-sm font-semibold text-aurum-text-muted">
              Kosong berarti tetap {fmtRp(initial!.jumlah)}
            </p>
          )}
        </div>

        <TanggalField label="Tanggal pinjam" value={tanggal} onChange={setTanggal} />
        <div className="space-y-1.5">
          <label htmlFor="kasbon-keterangan" className={labelCls}>
            Keterangan, boleh kosong
          </label>
          <input
            ref={noteRef}
            id="kasbon-keterangan"
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder={initial?.keterangan || "Buat apa?"}
            className={inputCls}
          />
        </div>
      </form>
    </Modal>
  );
}
