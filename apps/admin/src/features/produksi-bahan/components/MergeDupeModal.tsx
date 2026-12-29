import { Button, EmptyState, Modal } from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import { detectDupes, useMergeDupes } from "../hooks";
import type { BahanTable, DupeGroup } from "../schema";
import { fmtDateShort, fmtJumlah, fmtRp } from "../utils";

function GroupBox({ group }: { group: DupeGroup }) {
  const first = group[0];
  if (!first) return null;
  const total = group.reduce((s, r) => s + Number(r.jumlah ?? 0), 0);
  return (
    <section
      aria-label={first.nama_bahan}
      className="p-4 rounded-[22px] bg-aurum-surface-raised font-body"
    >
      <h3 className="text-base font-extrabold">{first.nama_bahan}</h3>
      <p className="text-sm font-semibold text-aurum-text-muted">
        {[first.kode_bahan, fmtDateShort(first.tanggal), `jadi ${fmtJumlah(total)} ${first.satuan}`]
          .filter(Boolean)
          .join(", ")}
      </p>
      <ul className="mt-2 space-y-1 text-[15px]">
        {group.map((row, i) => (
          <li key={row.id} className="flex justify-between gap-3 tabular-nums">
            <span>
              <span
                className={`font-extrabold ${i === 0 ? "text-aurum-success" : "text-aurum-danger"}`}
              >
                {i === 0 ? "Disimpan" : "Dihapus"}
              </span>{" "}
              {fmtJumlah(row.jumlah)} {row.satuan}
            </span>
            <span>
              {fmtRp(row.total_harga)}
              {row.status_bayar === "lunas" ? ", lunas" : ""}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function MergeDupeModal({
  table,
  onClose,
}: {
  table: BahanTable;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"loading" | "result" | "done">("loading");
  const [groups, setGroups] = useState<DupeGroup[]>([]);
  const [merging, setMerging] = useState(false);
  const [failed, setFailed] = useState(0);
  const mergeDupes = useMergeDupes(table);

  useEffect(() => {
    let active = true;
    detectDupes(table).then((dupes) => {
      if (!active) return;
      setGroups(dupes);
      setStep("result");
    });
    return () => {
      active = false;
    };
  }, [table]);

  async function handleMergeAll() {
    if (merging || groups.length === 0) return;
    setMerging(true);
    const errors = await mergeDupes(groups);
    setMerging(false);
    setFailed(errors);
    if (errors === 0) setStep("done");
  }

  const totalDupes = groups.reduce((s, g) => s + g.length - 1, 0);
  const canMerge = step === "result" && groups.length > 0;

  return (
    <Modal
      open
      compact
      closeOnBack
      title="Gabung duplikat"
      subtitle={table === "bahan_pinjam" ? "Bahan pinjam" : "Pembelian bahan"}
      onClose={onClose}
      footer={
        canMerge && (
          <>
            <Button variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button className="flex-1" loading={merging} onClick={() => void handleMergeAll()}>
              Gabung {groups.length} grup
            </Button>
          </>
        )
      }
    >
      {step === "loading" && (
        <p className="py-8 text-center font-body text-sm text-aurum-text-muted">
          Nyari duplikat...
        </p>
      )}
      {step === "done" && (
        <EmptyState
          message={`Beres, ${totalDupes} data dobel udah digabung.`}
          action={{ label: "Selesai", onClick: onClose }}
        />
      )}
      {step === "result" && groups.length === 0 && (
        <EmptyState message="Nggak ada duplikat, semuanya udah beda." />
      )}
      {canMerge && (
        <div className="space-y-3">
          <p className="font-body text-sm font-semibold text-aurum-warning">
            Ada {groups.length} grup duplikat. {totalDupes} data dihapus, jumlah sama totalnya masuk
            ke data pertama. Harga dan status lunas nggak ikut dicek, jadi lihat dulu isinya.
          </p>
          {failed > 0 && (
            <p role="alert" className="font-body text-sm font-semibold text-aurum-danger">
              {failed} grup gagal digabung. Coba lagi.
            </p>
          )}
          {groups.map((group) => (
            <GroupBox key={group[0]?.id} group={group} />
          ))}
        </div>
      )}
    </Modal>
  );
}
