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
import {
  caretFor,
  digitsRightOf,
  editNumberText,
  formatNumberText,
  hasFraction,
  type NumberKind,
  parseNumberText,
} from "../../lib/numberText";
import { NumberPad } from "./NumberPad";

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
  ref?: Ref<HTMLInputElement>;
}

const same = (a: string, b: string) => a === b || (a !== "" && b !== "" && Number(a) === Number(b));

function rangeError(raw: string, kind: NumberKind, min?: number, max?: number): string {
  if (raw === "") return "";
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
  const [draft, setDraft] = useState<{ raw: string } | null>(null);
  const [focused, setFocused] = useState(false);

  const stored = value === null || value === undefined ? "" : String(value);
  const raw = draft && same(draft.raw, stored) ? draft.raw : stored;
  const display = formatNumberText(raw, kind);
  const latest = useRef({ display, raw });
  latest.current = { display, raw };

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el || digitsRight.current === null || document.activeElement !== el) return;
    const at = caretFor(el.value, digitsRight.current);
    el.setSelectionRange(at, at);
    digitsRight.current = null;
  });

  useEffect(() => {
    inputRef.current?.setCustomValidity(rangeError(raw, kind, min, max));
  }, [raw, kind, min, max]);

  function commit(text: string, right: number) {
    const nextRaw = parseNumberText(text, kind, hasFraction(latest.current.raw));
    digitsRight.current = right;
    setDraft({ raw: nextRaw });
    if (nextRaw !== latest.current.raw) onChange(nextRaw);
  }
  function edit(insert: string | null) {
    const el = inputRef.current;
    const shown = latest.current.display;
    const start = el?.selectionStart ?? shown.length;
    const end = el?.selectionEnd ?? shown.length;
    const result = editNumberText(shown, start, end, insert);
    commit(result.text, result.digitsRight);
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
    setDraft(null);
    onBlur?.(e);
  }

  const pad = touch && focused && !disabled && !readOnly && inputRef.current;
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
        inputMode={touch ? "none" : kind === "decimal" ? "decimal" : "numeric"}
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
        />
      )}
    </>
  );
}
