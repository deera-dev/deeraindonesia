import { useState } from "react";

export default function ChipInput({
  value,
  onChange,
  placeholder,
  options = [],
  listId,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  options?: string[];
  listId?: string;
}) {
  const [text, setText] = useState("");

  function commit(raw = text) {
    const v = raw.trim().replace(/,$/, "").trim();
    setText("");
    if (!v || value.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    onChange([...value, v]);
  }

  return (
    <div className="min-h-12 rounded-2xl bg-aurum-surface-raised border border-transparent px-2 py-1.5 flex flex-wrap items-center gap-1.5 focus-within:border-aurum-accent transition">
      {value.map((v) => (
        <span
          key={v}
          className="flex items-center gap-1 text-sm font-semibold pl-3 rounded-full bg-aurum-accent/15 text-aurum-text"
        >
          {v}
          <button
            type="button"
            onClick={() => onChange(value.filter((x) => x !== v))}
            aria-label={`Hapus ${v}`}
            className="w-9 h-9 text-base text-aurum-text-muted hover:text-aurum-danger"
          >
            ×
          </button>
        </span>
      ))}
      <input
        type="text"
        list={listId}
        value={text}
        onChange={(e) =>
          e.target.value.endsWith(",") ? commit(e.target.value) : setText(e.target.value)
        }
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        onBlur={() => commit()}
        placeholder={value.length ? "" : placeholder}
        className="flex-1 min-w-[90px] bg-transparent px-1 py-1 text-base text-aurum-text focus:outline-none"
      />
      {listId && (
        <datalist id={listId}>
          {options.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      )}
    </div>
  );
}
