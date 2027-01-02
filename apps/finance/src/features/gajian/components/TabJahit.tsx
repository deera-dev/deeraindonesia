import { Button, EmptyState } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteJahit, useJahitCatalog, useJahitTeam } from "../hooks";
import { cardKey, draftWithCards, type KartuDraft, kartuText, sumPcs } from "../jahitDraft";
import { useGajianLocked } from "../lock";
import type { GajiJahit } from "../schema";
import AddCardsSheet from "./AddCardsSheet";
import EntryList, { TEAM_TABLE_WIDTH } from "./EntryList";
import JahitForm from "./JahitForm";
import KartuSheet from "./KartuSheet";
import LoadError from "./LoadError";
import SewerDetail from "./SewerDetail";
import SewerRow from "./SewerRow";
import SewerTable from "./SewerTable";
import { TeamList, TeamLists, useDeleteEntry, WAITING } from "./TeamList";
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
}

/** The sheet on top of the list. Only one is open at a time. */
type Sheet =
  | { kind: "add"; karyawanId?: string }
  | { kind: "scan"; karyawanId?: string }
  /** The entry as it is. */
  | { kind: "entry"; entry: GajiJahit }
  /** The entry with the waiting cards already in. */
  | { kind: "person"; karyawanId: string };

export default function TabJahit({ gajianId, karyawanList }: TabJahitProps) {
  const locked = useGajianLocked();
  const team = useJahitTeam(gajianId, karyawanList, !locked);
  const catalog = useJahitCatalog();
  const handleDelete = useDeleteEntry(useDeleteJahit());
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [cardAt, setCardAt] = useState<number | null>(null);
  const wide = useWideScreen(TEAM_TABLE_WIDTH);

  const { rows, groups } = team;
  const ticked = groups.filter((g) => g.on);
  const total = groups.length > 0 ? ticked : rows.map((r) => ({ total: r.total_upah || 0 }));
  const sum = total.reduce((s, g) => s + g.total, 0);
  const openGroup = groups.find((g) => g.id === openId) ?? null;
  const card = openGroup && cardAt !== null ? openGroup.cards[cardAt] : undefined;
  const sameKode =
    openGroup?.cards.filter((it) => card && kartuText(it, "kode") === kartuText(card, "kode")) ??
    [];
  const openCards = (id: string) => setOpenId((p) => (p === id ? null : id));
  const closeSheet = () => setSheet(null);

  const nameOf = (id: string) => karyawanList.find((k) => k.id === id)?.nama ?? "—";
  const entryOf = (id: string) => rows.find((r) => r.karyawan_id === id) ?? null;
  /** Everything of this person this week, in the payroll or waiting. */
  const allOf = (id: string) =>
    draftWithCards(entryOf(id), groups.find((g) => g.id === id)?.cards ?? []);

  function addTyped(cards: KartuDraft[], karyawanId: string) {
    team.addTyped(cards, karyawanId);
    toast.success(
      `${cards.length} kartu, ${sumPcs(cards)} pcs masuk ke daftar ${nameOf(karyawanId)}.`,
    );
    setOpenId(karyawanId);
    closeSheet();
  }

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
        groups.length > 0 && (
          <Button
            variant="highlight"
            className="max-w-[55%] leading-tight"
            disabled={ticked.length === 0 || !team.canSave}
            loading={team.saving}
            onClick={async () => reportSaved(await team.saveAll())}
          >
            Masukkan {ticked.length} orang
          </Button>
        )
      }
    >
      {!locked && (
        <div className="grid grid-cols-2 gap-2 lg:flex">
          <Button className="lg:min-w-[200px]" onClick={() => setSheet({ kind: "scan" })}>
            Scan kartu
          </Button>
          <Button variant="outline" onClick={() => setSheet({ kind: "add" })}>
            + Tambah kartu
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
              <TeamList title={WAITING} count={groups.length}>
                {groups.map((g) => (
                  <SewerRow
                    key={g.id}
                    g={g}
                    open={openId === g.id}
                    onOpen={() => openCards(g.id)}
                    onToggle={() => team.toggle(g)}
                    onCard={setCardAt}
                    onAdd={() => setSheet({ kind: "add", karyawanId: g.id })}
                    onMore={() => setSheet({ kind: "person", karyawanId: g.id })}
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
            onEdit={(entry) => setSheet({ kind: "entry", entry })}
            onDelete={handleDelete}
            add={{
              label: "Tambah kartu",
              onClick: (r) => setSheet({ kind: "add", karyawanId: r.karyawan_id ?? undefined }),
            }}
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
            <EmptyState
              message={
                locked
                  ? "Belum ada entri."
                  : "Belum ada kartu minggu ini. Scan kartunya, atau tekan Tambah kartu kalau kartunya tidak ada."
              }
            />
          </div>
        )
      )}

      {sheet?.kind === "add" && !locked && (
        <AddCardsSheet
          key={sheet.karyawanId}
          person={
            sheet.karyawanId ? { id: sheet.karyawanId, nama: nameOf(sheet.karyawanId) } : null
          }
          people={team.members}
          cardsOf={(id) => allOf(id).kartus}
          catalog={catalog}
          onAdd={addTyped}
          onScan={
            sheet.karyawanId
              ? () => setSheet({ kind: "scan", karyawanId: sheet.karyawanId })
              : undefined
          }
          onOther={
            sheet.karyawanId ? undefined : (karyawanId) => setSheet({ kind: "person", karyawanId })
          }
          onClose={closeSheet}
        />
      )}
      {sheet?.kind === "scan" && !locked && (
        <TeamScanner team={team} forId={sheet.karyawanId} onClose={closeSheet} />
      )}
      {sheet?.kind === "entry" && !locked && (
        <JahitForm
          gajianId={gajianId}
          initial={sheet.entry}
          karyawanId={sheet.entry.karyawan_id ?? ""}
          karyawanList={karyawanList}
          paidIds={rows.map((r) => r.karyawan_id ?? "")}
          onClose={closeSheet}
          onSave={closeSheet}
        />
      )}
      {sheet?.kind === "person" && !locked && (
        <JahitForm
          gajianId={gajianId}
          initial={entryOf(sheet.karyawanId)}
          karyawanId={sheet.karyawanId}
          start={allOf(sheet.karyawanId)}
          karyawanList={karyawanList}
          paidIds={rows.map((r) => r.karyawan_id ?? "")}
          onClose={closeSheet}
          onSave={async () => {
            await team.afterFormSave(sheet.karyawanId);
            closeSheet();
          }}
        />
      )}
      {wide && openGroup && (
        <SewerDetail
          g={openGroup}
          onCard={setCardAt}
          onAdd={() => setSheet({ kind: "add", karyawanId: openGroup.id })}
          onMore={() => setSheet({ kind: "person", karyawanId: openGroup.id })}
          onClose={() => setOpenId(null)}
        />
      )}
      {openGroup && card && (
        <KartuSheet
          key={cardKey(card)}
          it={card}
          nama={openGroup.nama}
          sameKode={sameKode.length}
          catalog={catalog}
          onSave={(patch) => {
            team.editCards([cardKey(card)], patch);
            setCardAt(null);
          }}
          onSaveRateForKode={(patch) => team.editCards(sameKode.map(cardKey), patch)}
          onRemove={() => {
            team.removeCard(cardKey(card));
            setCardAt(null);
          }}
          onClose={() => setCardAt(null)}
        />
      )}
    </BarPage>
  );
}
