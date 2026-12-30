import {
  Button,
  EmptyState,
  ErrorState,
  fieldInputClass,
  GroupLabel,
  NumberStepper,
  RowList,
  StickyActions,
} from "@deera/shared/components/aurum";
import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { toast, useToastStore } from "@deera/shared/features/toast/hooks";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { matchWords } from "@deera/shared/lib/suggest";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useMemo, useState } from "react";
import { ColorSheet } from "../../transfer";
import { AUTO_COUNT, useNgorderPack } from "../hooks";
import type { PackCandidate } from "../schema";
import PackRow from "./PackRow";

const TRANSFER_PAGE = "/stok/transfer";
const TOAST_MS = 10_000;
const MAX_FOUND = 12;
const link =
  "min-h-11 -my-3 font-body text-sm font-bold text-aurum-text underline underline-offset-4";

/** What to take on a trip: slow movers by themselves, plus codes picked by hand. */
export default function NgorderPack({ children }: { children?: ReactNode }) {
  const pack = useNgorderPack();
  const { candidates, size } = pack;
  const [search, setSearch] = useState("");
  const [colorKode, setColorKode] = useState<string | null>(null);
  const navigate = useNavigate();
  const { setTarget } = useSearchDialog();
  const byKode = useMemo(() => new Map(pack.products.map((p) => [p.kode, p])), [pack.products]);
  const kodes = useMemo(() => candidates.map((c) => c.kode), [candidates]);
  const searchRef = useFieldPicks(matchWords(kodes, search));

  const q = search.trim().toLowerCase();
  const found = candidates.filter((c) => c.kode.toLowerCase().includes(q)).slice(0, MAX_FOUND);
  const slow = candidates.filter((c) => c.isSlow);
  const own = candidates.filter((c) => !c.isSlow && pack.isIn(c.kode));
  const colorItem = colorKode ? pack.lines.get(colorKode) : undefined;

  function openTransfer(transfer: Transfer) {
    setTarget({ page: TRANSFER_PAGE, tab: "pending", open: transfer.id });
    void navigate({ to: TRANSFER_PAGE });
  }

  async function handleSend() {
    const { pcs } = pack;
    try {
      const sent = await pack.send();
      if (!sent) return;
      setSearch("");
      useToastStore
        .getState()
        .push(
          sent.isEarlier ? "error" : "success",
          sent.isEarlier
            ? "Transfer yang tadi ternyata udah masuk. Cek dulu sebelum bikin yang baru."
            : `Transfer ${pcs} pcs ke Ngorder dibuat, tinggal disetujui.`,
          {
            action: { label: "Buka transfer", onClick: () => openTransfer(sent.transfer) },
            duration: TOAST_MS,
          },
        );
    } catch (err) {
      toast.error(friendlyError("membuat transfer", err));
    }
  }

  const row = (c: PackCandidate) => (
    <PackRow
      key={c.kode}
      item={c}
      line={pack.lines.get(c.kode)}
      photo={byKode.get(c.kode)?.image}
      size={size}
      isIn={pack.isIn(c.kode)}
      onToggle={() => {
        // An added pick shows up right under the field, ready for the next code.
        if (!pack.isIn(c.kode)) setSearch("");
        pack.toggle(c);
      }}
      onColors={() => setColorKode(c.kode)}
    />
  );

  if (pack.loading) {
    return (
      <Body>
        {children}
        <p className="py-10 text-center font-body text-sm text-aurum-text-muted">
          Lagi nyari barang slow move...
        </p>
      </Body>
    );
  }
  if (pack.isError && candidates.length === 0) {
    return (
      <Body>
        {children}
        <ErrorState
          message="Data stok dan penjualannya gagal dimuat. Periksa internet lalu coba lagi."
          onRetry={pack.retry}
        />
      </Body>
    );
  }
  if (candidates.length === 0) {
    return (
      <Body>
        {children}
        <EmptyState message="Gudang lagi kosong." />
      </Body>
    );
  }

  return (
    <>
      <Body>
        {children}
        {pack.waitingPcs > 0 && (
          <p className="px-3 py-2 rounded-2xl bg-aurum-warning-soft font-body text-sm font-semibold text-aurum-warning">
            Udah ada {pack.waitingPcs} pcs ke Ngorder yang nunggu disetujui di Transfer Stok.
          </p>
        )}
        <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
          <Amount
            label="Seri per ukuran"
            value={size.seri}
            min={1}
            onChange={(seri) => pack.resize({ ...size, seri })}
          />
          <Amount
            label="Sampel per ukuran"
            value={size.sample}
            min={0}
            onChange={(sample) => pack.resize({ ...size, sample })}
          />
        </div>
        <input
          ref={searchRef}
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Tambah barang pilihan"
          placeholder="Tambah barang pilihan, ketik kodenya"
          className={fieldInputClass}
        />

        {q ? (
          found.length > 0 ? (
            <RowList>{found.map(row)}</RowList>
          ) : (
            <EmptyState message="Kode itu nggak ada stoknya di Gudang." />
          )
        ) : (
          <>
            {own.length > 0 && (
              <section aria-label="Barang pilihan">
                <GroupLabel aside={own.length}>Barang pilihan</GroupLabel>
                <RowList>{own.map(row)}</RowList>
              </section>
            )}
            <section aria-label="Slow move">
              <GroupLabel
                aside={
                  pack.kodeCount > 0 ? (
                    <button type="button" onClick={pack.clear} className={link}>
                      Kosongin
                    </button>
                  ) : (
                    slow.some((c) => c.isAuto) && (
                      <button type="button" onClick={pack.fillAuto} className={link}>
                        Pilihin {AUTO_COUNT} teratas
                      </button>
                    )
                  )
                }
              >
                Slow move, paling numpuk di atas
              </GroupLabel>
              {slow.length > 0 ? (
                <RowList>{slow.map(row)}</RowList>
              ) : (
                <EmptyState message="Nggak ada barang slow move di Gudang." />
              )}
            </section>
          </>
        )}
      </Body>

      <StickyActions
        summary={pack.kodeCount > 0 ? `${pack.kodeCount} kode dari Gudang` : "Belum ada pilihan"}
        total={pack.kodeCount > 0 ? `${pack.pcs} pcs` : undefined}
      >
        <Button
          variant="highlight"
          onClick={handleSend}
          disabled={pack.kodeCount === 0}
          loading={pack.saving}
        >
          Buat Transfer
        </Button>
      </StickyActions>

      {colorItem && (
        <ColorSheet
          item={colorItem}
          photo={byKode.get(colorItem.kode)?.image}
          from="Gudang"
          to="Ngorder"
          form={pack.form}
          onClose={() => setColorKode(null)}
        />
      )}
    </>
  );
}

function Body({ children }: { children: ReactNode }) {
  return <div className="flex-1 px-4 py-3 md:px-8 xl:px-10 2xl:px-12 space-y-3">{children}</div>;
}

function Amount({
  label,
  value,
  min,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  onChange: (n: number) => void;
}) {
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span className="px-1 font-body text-sm font-semibold text-aurum-text-muted">{label}</span>
      <NumberStepper
        label={label}
        value={value}
        min={min}
        max={20}
        onChange={(n) => onChange(n ?? min)}
      />
    </span>
  );
}
