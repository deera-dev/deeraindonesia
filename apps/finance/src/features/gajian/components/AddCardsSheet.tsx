import { Button, ChoiceChips, Modal, NumberField } from "@deera/shared/components/aurum";
import { type FormEvent, useId, useState } from "react";
import { fmtRp, inputCls, labelCls, linkCls } from "../../../shared/lib/format";
import {
  choicesFor,
  type JahitCatalog,
  type KartuDraft,
  kartuText,
  pcsAlreadyIn,
  sumKartu,
  sumPcs,
  typedCards,
  wageFor,
} from "../jahitDraft";
import { JAHIT_MARKS } from "../utils";
import CodePicker from "./CodePicker";
import ColorPcs from "./ColorPcs";
import UpahChips from "./UpahChips";

interface AddCardsSheetProps {
  /** Whose cards these are; without it the sheet asks first. */
  person?: { id: string; nama: string } | null;
  people: { id: string; nama: string }[];
  /** Cards a person has this week already. */
  cardsOf: (karyawanId: string) => KartuDraft[];
  catalog: JahitCatalog;
  onAdd: (cards: KartuDraft[], karyawanId: string) => void;
  /** Left out where scanning is right next to this. */
  onScan?: () => void;
  /** Alterations and extras, for someone without any card. */
  onOther?: (karyawanId: string) => void;
  onClose: () => void;
}

const NO_COLOR = "";

/** One way to add cards by hand: who, which code, how many of each color, what wage. */
export default function AddCardsSheet({
  person,
  people,
  cardsOf,
  catalog,
  onAdd,
  onScan,
  onOther,
  onClose,
}: AddCardsSheetProps) {
  const formId = useId();
  const [whoId, setWhoId] = useState(person?.id ?? "");
  const [kode, setKode] = useState("");
  const [ukuran, setUkuran] = useState("");
  const [pcs, setPcs] = useState<Record<string, string>>({});
  const [totalOnly, setTotalOnly] = useState(false);
  const [wage, setWage] = useState<number | null>(null);
  const [missing, setMissing] = useState("");

  const who = person ?? people.find((p) => p.id === whoId);
  const have = whoId ? cardsOf(whoId) : [];
  const { sizes, colors } = choicesFor(kode, catalog.produkList);
  const { last, wage: knownWage } = wageFor(kode, catalog);
  const noColors = totalOnly || colors.length === 0;
  const upah = wage ?? knownWage ?? 0;
  const cards = typedCards({
    kode,
    ukuran: totalOnly ? "" : ukuran,
    upah,
    last,
    pcs: (noColors ? [NO_COLOR] : colors).map((warna) => ({ warna, jumlah: pcs[warna] ?? "" })),
  });

  function pickKode(next: string) {
    const only = choicesFor(next, catalog.produkList).sizes;
    setKode(next);
    setUkuran(only.length === 1 ? (only[0] as string) : "");
    setPcs({});
    setTotalOnly(false);
    setWage(null);
    setMissing("");
  }

  function whatIsMissing() {
    if (!whoId) return "Pilih dulu siapa yang jahit.";
    if (!kode) return "Pilih kodenya dulu.";
    if (!totalOnly && sizes.length > 0 && !ukuran) return "Pilih ukurannya dulu.";
    if (cards.length === 0) return "Isi jumlahnya dulu.";
    if (!upah) return "Pilih upahnya dulu.";
    return "";
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    const problem = whatIsMissing();
    setMissing(problem);
    if (!problem) onAdd(cards, whoId);
  }

  return (
    <Modal
      open
      title={person ? `Tambah kartu ${person.nama}` : "Tambah kartu"}
      onClose={onClose}
      compact
      closeOnBack
      footer={
        <div className="w-full space-y-2">
          {missing && (
            <p role="alert" className="font-body text-sm font-bold text-aurum-danger">
              {missing}
            </p>
          )}
          {cards.length > 0 && (
            <p role="status" className="flex items-baseline justify-between gap-3 font-body">
              <span className="text-sm font-semibold text-aurum-text-muted">
                {cards.length} kartu, {sumPcs(cards)} pcs
              </span>
              <span className="text-[19px] font-extrabold tabular-nums text-aurum-text">
                {upah > 0 && fmtRp(sumKartu(cards))}
              </span>
            </p>
          )}
          <Button type="submit" form={formId} variant="highlight" className="w-full">
            {who ? `Tambah ke ${who.nama}` : "Tambah kartu"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        {!person && (
          <ChoiceChips
            label="Siapa yang jahit?"
            options={people.map((p) => ({ value: p.id, label: p.nama }))}
            value={[whoId]}
            onToggle={(id) => {
              setWhoId(id);
              setMissing("");
            }}
          />
        )}
        {onScan && !kode && (
          <div className="space-y-3">
            <Button variant="outline" className="w-full" onClick={onScan}>
              Scan kartu
            </Button>
            <p className="text-center font-body text-sm font-semibold text-aurum-text-muted">
              atau pilih kodenya
            </p>
          </div>
        )}
        <CodePicker
          value={kode}
          produkList={catalog.produkList}
          own={have.map((it) => kartuText(it, "kode"))}
          onPick={pickKode}
        />
        {kode && !totalOnly && sizes.length > 1 && (
          <ChoiceChips
            label="Ukuran"
            options={sizes.map((s) => ({ value: s, label: s }))}
            value={[ukuran]}
            onToggle={(s) => {
              setUkuran(s);
              setMissing("");
            }}
          />
        )}
        {kode &&
          (noColors ? (
            <div className="space-y-1.5">
              <label htmlFor={`${formId}-total`} className={labelCls}>
                Jumlah (pcs)
              </label>
              <NumberField
                id={`${formId}-total`}
                kind="integer"
                min={0}
                value={pcs[NO_COLOR] ?? ""}
                onChange={(v) => setPcs({ [NO_COLOR]: v })}
                placeholder="0"
                className={inputCls}
              />
            </div>
          ) : (
            <ColorPcs
              colors={colors}
              pcs={pcs}
              onChange={(color, v) => setPcs((p) => ({ ...p, [color]: v }))}
              already={(color) => pcsAlreadyIn(have, kode, ukuran, color)}
            />
          ))}
        {kode && colors.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setTotalOnly((t) => !t);
              setPcs({});
            }}
            className={`${linkCls} min-h-11 text-left`}
          >
            {totalOnly ? "Isi per warna" : "Tidak tahu warnanya? Isi totalnya saja"}
          </button>
        )}
        {kode && (
          <div className="space-y-2">
            <UpahChips
              key={kode}
              label="Upah per pcs"
              value={upah}
              unpicked={!upah}
              marks={JAHIT_MARKS}
              min={20000}
              max={35000}
              extra={last}
              onChange={(v, unpicked) => setWage(unpicked ? null : v)}
            />
            {last && upah !== last && (
              <p className="font-body text-sm font-semibold text-aurum-warning">
                Sebelumnya upah kode ini {fmtRp(last)}
              </p>
            )}
          </div>
        )}
        {onOther && whoId && !kode && (
          <button
            type="button"
            onClick={() => onOther(whoId)}
            className={`${linkCls} min-h-11 text-left`}
          >
            Cuma permak atau tambahan? Isi di sini
          </button>
        )}
      </form>
    </Modal>
  );
}
