import {
  Button,
  ChoiceChips,
  fieldInputClass,
  fieldLabelClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { matchWords } from "@deera/shared/lib/suggest";
import { useId, useState } from "react";
import { useKnownWarna } from "../../../shared/hooks/useKnownWarna";
import { BahanPickerModal, useBahanOptions } from "../../produksi-hpp";
import { type BatchEntries, type BatchInfo, bahanKey, type useWarna } from "../hooks";
import { fmtRp } from "../utils";

export const cardCls = "bg-aurum-surface rounded-[22px] p-4 space-y-5";

const removeCls =
  "w-11 h-11 -my-2 -mr-3 shrink-0 rounded-full text-lg leading-none text-aurum-text-muted";

export function BahanField({ draft }: { draft: BatchEntries }) {
  const options = useBahanOptions();
  const [picking, setPicking] = useState(false);
  const picked = new Set(draft.bahanList.map(bahanKey));

  return (
    <div>
      <p className={fieldLabelClass}>Bahan</p>
      {draft.bahanList.length > 0 && (
        <ul className="space-y-2 mb-2">
          {draft.bahanList.map((b) => (
            <li
              key={bahanKey(b)}
              className="flex items-center gap-2 min-h-12 px-4 py-2 rounded-2xl bg-aurum-surface-raised font-body"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-base font-bold truncate">{b.nama_bahan}</span>
                <span className="block text-sm text-aurum-text-muted">
                  {fmtRp(b.harga_satuan)}/{b.satuan}
                  {b.kode_bahan ? ` · ${b.kode_bahan}` : ""}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Lepas ${b.nama_bahan}`}
                onClick={() => draft.removeBahan(b)}
                className={removeCls}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="outline" onClick={() => setPicking(true)}>
        {draft.bahanList.length === 0 ? "Pilih bahan" : "+ Bahan lain"}
      </Button>
      {picking && (
        <BahanPickerModal
          options={options.filter((o) => !picked.has(bahanKey(o)))}
          onSelect={(option) => {
            draft.addBahan(option);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}

export function WarnaField({
  warna,
  label = "Warna, pisah pakai koma",
}: {
  warna: ReturnType<typeof useWarna>;
  label?: string;
}) {
  const id = useId();
  const known = useKnownWarna().filter((w) => !warna.warna.includes(w));
  const typing = warna.text.slice(warna.text.lastIndexOf(",") + 1);
  const inputRef = useFieldPicks(
    matchWords(known, typing).map((w) => ({ label: w, onPick: () => warna.pick(w) })),
  );
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
      {warna.list.length > 0 && (
        <ul className="flex flex-wrap gap-2 mb-2">
          {warna.list.map((w) => (
            <li
              key={w}
              className="inline-flex items-center gap-1 min-h-11 pl-4 pr-3 rounded-full bg-aurum-surface-raised font-body text-sm font-bold"
            >
              {w}
              <button
                type="button"
                aria-label={`Hapus warna ${w}`}
                onClick={() => warna.remove(w)}
                className={removeCls}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        id={id}
        value={warna.text}
        onChange={(e) => warna.setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          warna.commit();
        }}
        placeholder={warna.list.length > 0 ? "Warna lain" : "Hitam, navy, maroon"}
        className={fieldInputClass}
      />
    </div>
  );
}

export function TukangField({ info }: { info: BatchInfo }) {
  if (info.tukangList.length === 0) {
    return (
      <div>
        <p className={fieldLabelClass}>Tukang potong</p>
        <p className="font-body text-sm text-aurum-text-muted">
          Belum ada tukang potong aktif di Finance, bagian Karyawan.
        </p>
      </div>
    );
  }
  return (
    <ChoiceChips
      label="Tukang potong"
      options={info.tukangList.map((k) => ({ value: k.id, label: k.nama }))}
      value={[info.tukangId]}
      onToggle={(id) => info.setTukangId(info.tukangId === id ? "" : id)}
    />
  );
}

export function UpahField({
  value,
  onChange,
  last,
  label = "Upah jahit per potong, boleh nyusul",
}: {
  value: string;
  onChange: (value: string) => void;
  /** Wage of the newest batch, offered as a quick choice. */
  last?: number;
  label?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <NumberField
          kind="money"
          id={id}
          min={0}
          value={value}
          placeholder="25000"
          onChange={onChange}
          className={`${fieldInputClass} !w-36`}
        />
        {!!last && value !== String(last) && (
          <Button variant="ghost" size="sm" onClick={() => onChange(String(last))}>
            Pakai yang dulu, {last.toLocaleString("id-ID")}
          </Button>
        )}
      </div>
    </div>
  );
}

export function NomorTanggalFields({ info }: { info: BatchInfo }) {
  const id = useId();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${id}-no`} className={fieldLabelClass}>
          Nomor batch
        </label>
        <input
          id={`${id}-no`}
          value={info.batchNo}
          onChange={(e) => info.setBatchNo(e.target.value)}
          className={fieldInputClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-tgl`} className={fieldLabelClass}>
          Tanggal potong
        </label>
        <input
          id={`${id}-tgl`}
          type="date"
          value={info.tanggal}
          onChange={(e) => info.setTanggal(e.target.value)}
          className={fieldInputClass}
        />
      </div>
    </div>
  );
}
