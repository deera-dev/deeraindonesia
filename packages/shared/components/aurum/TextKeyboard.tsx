import { ChevronLeft, ChevronRight, Delete, Keyboard } from "lucide-react";
import {
  type CSSProperties,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useKeyTouches } from "../../hooks/useKeyTouches";
import { useOneKeyboard } from "../../hooks/useOneKeyboard";
import { useTouchDevice } from "../../hooks/useTouchDevice";
import { type FieldPick, fieldPicks, onFieldPicks } from "../../lib/fieldPicks";
import { holdPadInset, revealField } from "../../lib/keyboardInset";
import { isChar, LETTERS, type Shift, SYMBOLS } from "../../lib/keyLayout";
import {
  deleteBack,
  type EnterAction,
  enterAction,
  insertText,
  isPhoneNumberField,
  isSearchField,
  listMatches,
  moveCaret,
  neighbourField,
  pressEnter,
  replaceAll,
  startsSentence,
  submitButton,
  type TextField,
  typesCapitals,
} from "../../lib/textField";
import { type TextFieldWatcher, watchTextFields } from "../../lib/textFieldWatcher";
import { NumberPad, padHome, SLIP, useBackCloses } from "./NumberPad";

const DOUBLE_TAP = 350;

const ENTER_LABEL: Record<EnterAction, string> = {
  newline: "Baris baru",
  search: "Cari",
  next: "Lanjut",
  submit: "OK",
  close: "Selesai",
};
const KEY_LABEL: Record<string, string> = {
  shift: "Huruf besar",
  delete: "Hapus satu huruf",
  space: "Spasi",
  symbols: "Tanda baca",
  letters: "Huruf",
  "-": "Strip",
  ".": "Titik",
  ",": "Koma",
};
const SIDE_KEYS = ["shift", "delete", "symbols", "letters"];

const stop = (e: SyntheticEvent) => e.stopPropagation();
const keepFocus = (e: SyntheticEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

/** What the page offers, else the field's <datalist>; null when it has neither. */
function readPicks(field: TextField): FieldPick[] | null {
  const hasList = field instanceof HTMLInputElement && field.list !== null;
  return fieldPicks(field) ?? (hasList ? listMatches(field).map((label) => ({ label })) : null);
}

function ShiftIcon({ locked }: { locked: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        d={locked ? "M12 3l8 8h-4v5H8v-5H4l8-8zM8 20h8" : "M12 4l8 9h-4v6H8v-6H4l8-9z"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface TextKeyboardProps {
  field: TextField;
  /** The app writes this field in capitals. */
  capitals: boolean;
  onPhoneKeyboard: () => void;
}

function TextKeyboard({ field, capitals, onPhoneKeyboard }: TextKeyboardProps) {
  const [home] = useState(() => padHome(field));
  const [page, setPage] = useState<"letters" | "symbols">("letters");
  const [shift, setShift] = useState<Shift>(() => (startsSentence(field) ? "once" : "off"));
  const [picks, setPicks] = useState(() => readPicks(field));
  const boardRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const shiftedAt = useRef(0);
  const typedAt = useRef(Number.NEGATIVE_INFINITY);
  const slipped = useRef(false);
  const settledAt = useRef("");
  const [, setLength] = useState(field.value.length);

  const enter = enterAction(field);
  const hasPicks = !!picks?.length;
  const hasPrevious = neighbourField(field, -1) !== null;
  const hasNext = neighbourField(field, 1) !== null;
  const upper = capitals || shift !== "off";

  useBackCloses(field);
  useOneKeyboard(field, onPhoneKeyboard);

  useLayoutEffect(() => {
    const release = holdPadInset("letters");
    const form = neighbourField(field, 1) ? null : field.form;
    revealField(field, form && submitButton(form));
    return release;
  }, [field]);

  const settle = useCallback(() => {
    const at = `${field.value}|${field.selectionStart}`;
    // The browser reports a key's caret move late, maybe after a tap on shift.
    if (!field.isConnected || at === settledAt.current) return;
    settledAt.current = at;
    setPicks(readPicks(field));
    // Typing can show or hide fields around this one, so the arrows look again.
    setLength(field.value.length);
    setShift((s) => (s === "lock" ? s : startsSentence(field) ? "once" : "off"));
  }, [field]);

  useEffect(() => {
    settledAt.current = `${field.value}|${field.selectionStart}`;
    // The caret also moves by tapping, pasting or the page itself.
    document.addEventListener("selectionchange", settle);
    field.addEventListener("input", settle);
    return () => {
      document.removeEventListener("selectionchange", settle);
      field.removeEventListener("input", settle);
    };
  }, [field, settle]);

  useEffect(() => {
    const read = () => setPicks(readPicks(field));
    read();
    return onFieldPicks(field, read);
  }, [field]);

  function choose(shown: FieldPick, at: number) {
    const isSlip = slipped.current;
    slipped.current = false;
    if (isSlip) return;
    const pick = readPicks(field)?.[at];
    // The list may have changed under the finger.
    if (pick?.label !== shown.label || pick.note !== shown.note) return;
    if (pick.onPick) pick.onPick();
    else replaceAll(field, pick.label);
    if (isSearchField(field)) field.blur();
    else requestAnimationFrame(settle);
  }

  function pressShift() {
    const now = performance.now();
    const double = now - shiftedAt.current < DOUBLE_TAP;
    shiftedAt.current = now;
    setShift((s) => (double ? "lock" : s === "off" ? "once" : "off"));
  }

  useKeyTouches(boardRef, {
    onKey: (key) => {
      typedAt.current = performance.now();
      if (key === "shift") pressShift();
      else if (key === "symbols" || key === "letters") setPage(key);
      else if (key === "enter") pressEnter(field);
      else if (key === "space") insertText(field, " ");
      else insertText(field, upper ? key.toUpperCase() : key);
    },
    onDelete: (wholeWord) => {
      typedAt.current = performance.now();
      deleteBack(field, wholeWord);
    },
    onSlide: (by) => moveCaret(field, by),
    onPreview: (key) => {
      const bubble = previewRef.current;
      const board = boardRef.current;
      if (!bubble || !board) return;
      const name = key?.dataset.key ?? "";
      bubble.style.display = key && isChar(name) ? "flex" : "none";
      if (!key || !isChar(name)) return;
      const cell = key.getBoundingClientRect();
      const frame = board.getBoundingClientRect();
      const left = cell.left - frame.left + cell.width / 2 - 26;
      bubble.textContent = key.textContent;
      bubble.style.left = `${Math.min(Math.max(left, 0), Math.max(frame.width - 52, 0))}px`;
      bubble.style.top = `${cell.top - frame.top - 54}px`;
    },
  });

  function cap(key: string) {
    if (key === "shift") return <ShiftIcon locked={shift === "lock"} />;
    if (key === "delete") return <Delete size={22} aria-hidden="true" />;
    if (key === "symbols") return "!#?";
    if (key === "letters") return "ABC";
    if (key === "space") return "";
    if (key === "enter") return enter === "newline" ? "↵" : ENTER_LABEL[enter];
    return upper ? key.toUpperCase() : key;
  }

  return createPortal(
    <div
      role="group"
      aria-label="Keyboard teks"
      className="aurum-text-keyboard"
      onPointerDown={stop}
      onMouseDown={keepFocus}
      onClick={stop}
      onContextMenu={keepFocus}
    >
      <div className="aurum-text-keyboard__bar" onPointerDown={(e) => e.preventDefault()}>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Pakai keyboard HP"
          className="aurum-text-keyboard__tool"
          onClick={onPhoneKeyboard}
        >
          <Keyboard size={20} aria-hidden="true" />
          {!hasPicks && "Keyboard HP"}
        </button>
        {/* A new list starts at its first choice again. */}
        <div
          key={picks?.map((p) => p.label).join("|")}
          className="aurum-text-keyboard__picks aurum-quick"
          onPointerDown={() => {
            slipped.current = performance.now() - typedAt.current < SLIP;
          }}
        >
          {picks?.map((pick, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              className="aurum-quick__pick"
              onClick={() => choose(pick, i)}
            >
              {pick.label} {pick.note && <span className="aurum-quick__note">{pick.note}</span>}
            </button>
          ))}
        </div>
        {!hasPicks && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Isian sebelumnya"
            className="aurum-text-keyboard__tool"
            disabled={!hasPrevious}
            onClick={() => neighbourField(field, -1)?.focus()}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        )}
        {/* Enter makes a new line in a textarea, so it always gets the arrow. */}
        {(!hasPicks || enter === "newline") && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Isian berikutnya"
            className="aurum-text-keyboard__tool"
            disabled={!hasNext}
            onClick={() => neighbourField(field, 1)?.focus()}
          >
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          className="aurum-text-keyboard__tool"
          onClick={() => field.blur()}
        >
          Tutup
        </button>
      </div>
      <div ref={boardRef} className="aurum-text-keyboard__keys">
        {(page === "letters" ? LETTERS : SYMBOLS).map((row, i) => (
          <div key={row[0]?.key ?? i} className="aurum-text-keyboard__row">
            {row.map(({ key, width }) => (
              // Not a <button>: a screen reader would take the focus out of the field.
              <div
                key={key}
                role="button"
                data-key={key}
                aria-label={key === "enter" ? ENTER_LABEL[enter] : KEY_LABEL[key]}
                aria-pressed={key === "shift" ? upper : undefined}
                className={[
                  "aurum-key",
                  SIDE_KEYS.includes(key) && "aurum-key--side",
                  key === "enter" && "aurum-key--side aurum-key--enter",
                  key === "shift" && upper && "aurum-key--on",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={width ? ({ "--w": width } as CSSProperties) : undefined}
              >
                <span className="aurum-key__cap">{cap(key)}</span>
              </div>
            ))}
          </div>
        ))}
        <div ref={previewRef} className="aurum-key-preview" aria-hidden="true" />
      </div>
    </div>,
    home,
  );
}

export interface TextKeyboardHostProps {
  /** The app turns one-line text fields into capitals by itself. */
  capitalInputs?: boolean;
}

/** Mount once per app: gives every text field on a phone the app's own keyboard. */
export function TextKeyboardHost({ capitalInputs = false }: TextKeyboardHostProps) {
  const touch = useTouchDevice();
  // The count starts each visit fresh: capitals, page and place in the document.
  const [visit, setVisit] = useState<{ field: TextField | null; count: number }>({
    field: null,
    count: 0,
  });
  const watcher = useRef<TextFieldWatcher | null>(null);

  useEffect(() => {
    if (!touch) return;
    const setField = (field: TextField | null) => setVisit((v) => ({ field, count: v.count + 1 }));
    const started = watchTextFields(setField);
    watcher.current = started;
    return () => {
      started.stop();
      setField(null);
    };
  }, [touch]);

  const { field, count } = visit;
  const toPhone = () => watcher.current?.switchToPhone();
  if (!field) return null;
  if (isPhoneNumberField(field)) {
    return (
      <NumberPad
        key={count}
        field={field}
        extraKey="+"
        onKey={(text) => insertText(field, text)}
        onDelete={() => deleteBack(field)}
        onClear={() => replaceAll(field, "")}
        onStuck={toPhone}
      />
    );
  }
  const capitals = typesCapitals(field) || (capitalInputs && field.type === "text");
  return <TextKeyboard key={count} field={field} capitals={capitals} onPhoneKeyboard={toPhone} />;
}
