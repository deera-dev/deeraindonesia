import { useId } from "react";
import { inputCls, labelCls } from "../../../shared/lib/format";
import type { ProdukOption } from "../schema";

interface KodeFieldProps {
  value: string;
  /** Code that is saved already; an empty field keeps it. */
  saved?: string;
  produkList: ProdukOption[];
  onChange: (kode: string) => void;
  testId?: string;
}

export default function KodeField({ value, saved, produkList, onChange, testId }: KodeFieldProps) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelCls}>
        Kode
      </label>
      <input
        id={id}
        type="text"
        list={`${id}-list`}
        data-testid={testId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={saved ? `↩ ${saved}` : "Ketik atau pilih kode"}
        className={inputCls}
        autoComplete="off"
      />
      <datalist id={`${id}-list`}>
        {produkList.map((p) => (
          <option key={p.kode} value={p.kode} />
        ))}
      </datalist>
    </div>
  );
}
