import {
  type FocusEvent,
  type InputHTMLAttributes,
  type Ref,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTouchDevice } from "../../hooks/useTouchDevice";
import { revealCaret } from "../../lib/caretView";
import {
  caretFor,
  digitsRightOf,
  editNumberText,
  formatNumberText,
  hasFraction,
  type NumberKind,
  parseNumberText,
} from "../../lib/numberText";
import { NumberPad, type QuickNumber } from "./NumberPad";

type NativeProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "onChange" | "type" | "inputMode" | "min" | "max" | "step"
>;

export interface NumberFieldProps extends NativeProps {
  /**
   * integer: counts. money: rupiah with thousands separators. decimal: meters,
   * kilos. digits: codes that may start with 0.
   */
  kind: NumberKind;
  value: string | number | null | undefined;
  /** Plain digits with a dot for decimals ("1500", "2.5"), or "" when empty. */
  onChange: (value: string) => void;
  /** Checked when the form is submitted, like a native number input. */
  min?: number;
  max?: number;
  /** Corrections that may lower a total. */
  allowNegative?: boolean;
  /** The pad's Selesai key, for fields that save on Enter. */
  onDone?: () => void;
  /** Whole values offered above the pad's digits. */
  quick?: QuickNumber[];
  ref?: Ref<HTMLInputElement>;
}

/** A minus without digits counts as empty for the parent. */
const settled = (raw: string) => (raw === "-" ? "" : raw);
const same = (draft: string, stored: string) => {
  const a = settled(draft);
  return a === stored || (a !== "" && stored !== "" && Number(a) === Number(stored));
};

function rangeError(raw: string, kind: NumberKind, min?: number, max?: number): string {
  if (settled(raw) === "") return "";
  const n = Number(raw);
  if (min !== undefined && n < min) return `Paling sedikit ${formatNumberText(min, kind)}.`;
  if (max !== undefined && n > max) return `Paling banyak ${formatNumberText(max, kind)}.`;
  return "";
}

/** Number input whose value can't change by scrolling. Phones get the app's own pad. */
export function NumberField({
  kind,
  value,
  onChange,
  min,
  max,
  allowNegative = false,
  onDone,
  quick,
  ref,
  placeholder,
  disabled,
  readOnly,
  onFocus,
  onBlur,
  ...rest
}: NumberFieldProps) {
  const touch = useTouchDevice();
  const inputRef = useRef<HTMLInputElement>(null);
  const digitsRight = useRef<number | null>(null);
  const selectAll = useRef(false);
  const [draft, setDraft] = useState<{ raw: string } | null>(null);
  const [focused, setFocused] = useState(false);
  const [onPhone, setOnPhone] = useState(false);

  const stored = value === null || value === undefined ? "" : String(value);
  const raw = draft && same(draft.raw, stored) ? draft.raw : stored;
  const display = formatNumberText(raw, kind);
  const latest = useRef({ display, raw });
  latest.current = { display, raw };

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || digitsRight.current === null || document.activeElement !== el) return;
    const at = caretFor(el.value, digitsRight.current);
    el.setSelectionRange(selectAll.current ? 0 : at, at);
    revealCaret(el);
    digitsRight.current = null;
    selectAll.current = false;
  });

  useEffect(() => {
    inputRef.current?.setCustomValidity(rangeError(raw, kind, min, max));
  }, [raw, kind, min, max]);

  function commit(text: string, right: number) {
    const nextRaw = parseNumberText(text, kind, hasFraction(latest.current.raw), allowNegative);
    digitsRight.current = right;
    setDraft({ raw: nextRaw });
    if (settled(nextRaw) !== settled(latest.current.raw)) onChange(settled(nextRaw));
  }
  function edit(insert: string | null) {
    const el = inputRef.current;
    const shown = latest.current.display;
    const start = el?.selectionStart ?? shown.length;
    const end = el?.selectionEnd ?? shown.length;
    const result = editNumberText(shown, start, end, insert);
    commit(result.text, result.digitsRight);
  }
  function fill(value: number) {
    // Selected like on focus, so the next digit starts a new number.
    selectAll.current = true;
    commit(formatNumberText(value, kind), 0);
  }
  function toggleSign() {
    const shown = latest.current.display;
    const flipped = shown.startsWith("-") ? shown.slice(1) : `-${shown}`;
    commit(flipped, digitsRightOf(shown, inputRef.current?.selectionEnd ?? null));
  }
  function handleFocus(e: FocusEvent<HTMLInputElement>) {
    setFocused(true);
    if (touch) e.target.select();
    onFocus?.(e);
  }
  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    // A screen reader may move focus onto the pad itself.
    if ((e.relatedTarget as HTMLElement | null)?.closest?.("[data-number-pad]")) return;
    setFocused(false);
    setOnPhone(false);
    setDraft(null);
    onBlur?.(e);
  }

  const ownPad = touch && !onPhone;
  const pad = ownPad && focused && !disabled && !readOnly && inputRef.current;
  return (
    <>
      <input
        autoComplete="off"
        {...rest}
        ref={(el) => {
          inputRef.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        type="text"
        inputMode={ownPad ? "none" : kind === "decimal" ? "decimal" : "numeric"}
        data-number-field=""
        disabled={disabled}
        readOnly={readOnly}
        placeholder={
          placeholder && /^\d+(\.\d+)?$/.test(placeholder)
            ? formatNumberText(placeholder, kind)
            : placeholder
        }
        value={display}
        onChange={(e) =>
          commit(e.target.value, digitsRightOf(e.target.value, e.target.selectionStart))
        }
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
      {pad && (
        <NumberPad
          field={pad}
          extraKey={kind === "money" ? "000" : kind === "decimal" ? "," : undefined}
          onKey={edit}
          onDelete={() => edit(null)}
          onClear={() => commit("", 0)}
          onSign={allowNegative ? toggleSign : undefined}
          onDone={onDone}
          onStuck={() => setOnPhone(true)}
          quick={quick}
          onQuick={fill}
        />
      )}
    </>
  );
}
