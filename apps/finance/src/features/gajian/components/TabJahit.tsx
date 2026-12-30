import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteJahit, useJahitTeam, useUpahJahitHistoryMap } from "../hooks";
import { draftWithCards } from "../jahitDraft";
import type { GajianMinggu, GajiJahit } from "../schema";
import EntryList, { TEAM_TABLE_WIDTH } from "./EntryList";
import JahitForm from "./JahitForm";
import KartuSheet from "./KartuSheet";
import LoadError from "./LoadError";
import SewerDetail from "./SewerDetail";
import SewerRow from "./SewerRow";
import SewerTable from "./SewerTable";
import { TeamList, TeamLists, useDeleteEntry } from "./TeamList";
import TeamScanner from "./TeamScanner";
import { reportSaved } from "./teamSaveToast";

const kartuCount = (r: GajiJahit) => (r.kartu_items ?? []).length;
const kartuPcs = (r: GajiJahit) =>
  (r.kartu_items ?? []).reduce((s, it) => s + (Number(it.jumlah) || 0), 0);

function permakText(r: GajiJahit) {
  const permak = (r.permak_items ?? []).length;
  return permak ? `${permak} permak` : null;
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
  const wide = useWideScreen(TEAM_TABLE_WIDTH);

  const { rows, groups } = team;
  const ticked = groups.filter((g) => g.on);
  const total = groups.length > 0 ? ticked : rows.map((r) => ({ total: r.total_upah || 0 }));
  const sum = total.reduce((s, g) => s + g.total, 0);
  const openGroup = groups.find((g) => g.id === openId) ?? null;
  const card = openGroup && cardAt !== null ? openGroup.cards[cardAt] : undefined;
  const sameKode = openGroup?.cards.filter((it) => it.kode === card?.kode) ?? [];
  const more = groups.find((g) => g.id === moreId) ?? null;
  const openCards = (id: string) => setOpenId((p) => (p === id ? null : id));

  const removedNote = team.removedCount > 0 && (
    <div className="mt-2 flex items-center justify-between gap-3 px-1">
      <p className="font-body text-sm font-semibold text-aurum-text-muted">
        {team.removedCount} kartu dikeluarkan dari daftar
      </p>
      <Button variant="ghost" size="sm" onClick={team.restoreRemoved}>
        Kembalikan
      </Button>
    </div>
  );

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
          <Button
            className="flex-1 lg:flex-none lg:min-w-[200px]"
            onClick={() => setScanning(true)}
          >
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

      <TeamLists>
        {groups.length > 0 && (
          <div>
            {wide ? (
              <SewerTable
                groups={groups}
                openId={openId}
                onOpen={openCards}
                onToggle={team.toggle}
              />
            ) : (
              <TeamList title="Sudah setor, belum digaji" count={groups.length}>
                {groups.map((g) => (
                  <SewerRow
                    key={g.id}
                    g={g}
                    open={openId === g.id}
                    onOpen={() => openCards(g.id)}
                    onToggle={() => team.toggle(g)}
                    onCard={setCardAt}
                    onMore={() => setMoreId(g.id)}
                  />
                ))}
              </TeamList>
            )}
            {removedNote}
          </div>
        )}
        {groups.length === 0 && removedNote}
        {rows.length > 0 && (
          <EntryList
            rows={rows}
            nama={(r) => r.karyawan?.nama ?? "—"}
            sub={(r) =>
              [`${kartuCount(r)} kartu`, `${kartuPcs(r)} pcs`, permakText(r)]
                .filter(Boolean)
                .join(", ")
            }
            columns={[
              { key: "kartu", label: "Kartu", align: "right", cell: kartuCount },
              { key: "pcs", label: "Pcs", align: "right", cell: kartuPcs },
            ]}
            note={permakText}
            onEdit={setForm}
            onDelete={handleDelete}
          />
        )}
      </TeamLists>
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
      {wide && openGroup && (
        <SewerDetail
          g={openGroup}
          onCard={setCardAt}
          onMore={() => setMoreId(openGroup.id)}
          onClose={() => setOpenId(null)}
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
