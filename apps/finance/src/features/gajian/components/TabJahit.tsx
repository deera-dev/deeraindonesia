import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteJahit, useJahitTeam, useUpahJahitHistoryMap } from "../hooks";
import { draftWithCards } from "../jahitDraft";
import type { GajianMinggu, GajiJahit } from "../schema";
import EntryCard from "./EntryCard";
import JahitForm from "./JahitForm";
import KartuSheet from "./KartuSheet";
import LoadError from "./LoadError";
import SewerRow from "./SewerRow";
import { TeamList, useDeleteEntry } from "./TeamList";
import TeamScanner from "./TeamScanner";
import { reportSaved } from "./teamSaveToast";

function kartuDesc(r: GajiJahit) {
  const pcs = (r.kartu_items ?? []).reduce((s, it) => s + (Number(it.jumlah) || 0), 0);
  const permak = (r.permak_items ?? []).length;
  return `${(r.kartu_items ?? []).length} kartu, ${pcs} pcs${permak ? `, ${permak} permak` : ""}`;
}

interface TabJahitProps {
  gajianId: string;
  karyawanList: Karyawan[];
  gajian?: Pick<GajianMinggu, "status">;
}

export default function TabJahit({ gajianId, karyawanList, gajian }: TabJahitProps) {
  const isFinal = gajian?.status === "final";
  const team = useJahitTeam(gajianId, karyawanList, !isFinal);
  const { upahHistoryByKode } = useUpahJahitHistoryMap();
  const handleDelete = useDeleteEntry(useDeleteJahit());
  const [form, setForm] = useState<GajiJahit | "new" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [cardAt, setCardAt] = useState<number | null>(null);
  const [moreId, setMoreId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const { rows, groups } = team;
  const ticked = groups.filter((g) => g.on);
  const total = groups.length > 0 ? ticked : rows.map((r) => ({ total: r.total_upah || 0 }));
  const sum = total.reduce((s, g) => s + g.total, 0);
  const openGroup = groups.find((g) => g.id === openId) ?? null;
  const card = openGroup && cardAt !== null ? openGroup.cards[cardAt] : undefined;
  const sameKode = openGroup?.cards.filter((it) => it.kode === card?.kode) ?? [];
  const more = groups.find((g) => g.id === moreId) ?? null;

  return (
    <BarPage
      summary={
        groups.length > 0
          ? `${ticked.length} orang`
          : rows.length > 0
            ? `Tim Jahit, ${new Set(rows.map((r) => r.karyawan_id ?? r.id)).size} orang`
            : undefined
      }
      total={groups.length + rows.length > 0 ? fmtRp(sum) : undefined}
      bar={
        groups.length > 0 ? (
          <Button
            variant="highlight"
            className="max-w-[55%] leading-tight"
            disabled={ticked.length === 0 || !team.canSave}
            loading={team.saving}
            onClick={async () => reportSaved(await team.saveAll())}
          >
            Masukkan {ticked.length} orang
          </Button>
        ) : (
          isFinal && (
            <Button variant="highlight" onClick={() => setForm("new")}>
              + Tambah
            </Button>
          )
        )
      }
    >
      {!isFinal && (
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => setScanning(true)}>
            Scan kartu
          </Button>
          <Button variant="outline" onClick={() => setForm("new")}>
            Ketik
          </Button>
        </div>
      )}
      {(team.failedNames.length > 0 || team.rowsFailed) && (
        <LoadError onRetry={team.retry}>
          {team.rowsFailed
            ? "Entri gajian minggu ini belum bisa dimuat."
            : `Setoran ${team.failedNames.join(", ")} belum bisa dimuat.`}
        </LoadError>
      )}

      {groups.length > 0 && (
        <TeamList title="Sudah setor, belum digaji" count={groups.length}>
          {groups.map((g) => (
            <SewerRow
              key={g.id}
              g={g}
              open={openId === g.id}
              onOpen={() => setOpenId((p) => (p === g.id ? null : g.id))}
              onToggle={() => team.toggle(g)}
              onCard={setCardAt}
              onMore={() => setMoreId(g.id)}
            />
          ))}
        </TeamList>
      )}
      {team.removedCount > 0 && (
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <p className="font-body text-sm font-semibold text-aurum-text-muted">
            {team.removedCount} kartu dikeluarkan dari daftar
          </p>
          <Button variant="ghost" size="sm" onClick={team.restoreRemoved}>
            Kembalikan
          </Button>
        </div>
      )}
      {rows.length > 0 && (
        <TeamList title="Sudah masuk gajian" count={rows.length}>
          {rows.map((r) => (
            <EntryCard
              key={r.id}
              done
              nama={r.karyawan?.nama ?? "—"}
              sub={kartuDesc(r)}
              amount={r.total_upah}
              onEdit={() => setForm(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </TeamList>
      )}
      {team.loading ? (
        <p className="py-8 text-center font-body text-sm text-aurum-text-muted">
          Memuat setoran...
        </p>
      ) : (
        groups.length + rows.length === 0 && (
          <div className="pt-4">
            <EmptyState message="Belum ada setoran jahit. Scan kartunya, nanti masuk sendiri ke nama penjahitnya." />
          </div>
        )
      )}

      {form && (
        <JahitForm
          key={formKey}
          gajianId={gajianId}
          initial={form === "new" ? null : form}
          karyawanList={karyawanList}
          paidIds={rows.map((r) => r.karyawan_id ?? "")}
          onClose={() => setForm(null)}
          onSave={() => setForm(null)}
          onSaveNext={form === "new" ? () => setFormKey((k) => k + 1) : undefined}
        />
      )}
      {more && (
        <JahitForm
          gajianId={gajianId}
          initial={more.existing}
          start={{ karyawanId: more.id, draft: draftWithCards(more.existing, more.cards) }}
          karyawanList={karyawanList}
          onClose={() => setMoreId(null)}
          onSave={async () => {
            await team.afterFormSave(more.id);
            setMoreId(null);
          }}
        />
      )}
      {openGroup && card && (
        <KartuSheet
          key={card.jahitCardId}
          it={card}
          nama={openGroup.nama}
          sameKode={sameKode.length}
          lastRate={Number(upahHistoryByKode[card.kode]) || null}
          onSave={(patch) => {
            team.editCards([card.jahitCardId as string], patch);
            setCardAt(null);
          }}
          onSaveRateForKode={(patch) =>
            team.editCards(
              sameKode.map((it) => it.jahitCardId as string),
              patch,
            )
          }
          onRemove={() => {
            team.removeCard(card.jahitCardId as string);
            setCardAt(null);
          }}
          onClose={() => setCardAt(null)}
        />
      )}
      {scanning && <TeamScanner team={team} onClose={() => setScanning(false)} />}
    </BarPage>
  );
}
