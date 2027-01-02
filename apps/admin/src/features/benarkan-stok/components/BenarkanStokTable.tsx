import {
  Button,
  DataTable,
  PhotoThumb,
  RowMeta,
  type TableColumn,
  TableItem,
} from "@deera/shared/components/aurum";
import {
  type BenarkanBase,
  type BenarkanItem,
  itemTitle,
  producedText,
  shortageText,
} from "../utils";
import AmbilInfo from "./AmbilInfo";

type Item = BenarkanBase & Partial<BenarkanItem>;

const canFix = (it: Item) => (it.changes?.length ?? 0) > 0;

/** The surplus list for laptop and desktop screens. */
export default function BenarkanStokTable({
  items,
  mode = "benarkan",
  dipilih,
  onToggle,
  openId,
  onRincian,
}: {
  items: Item[];
  mode?: "benarkan" | "cek";
  dipilih?: (id: string) => boolean;
  onToggle?: (id: string) => void;
  openId: string | null;
  onRincian: (id: string) => void;
}) {
  const columns: TableColumn<Item>[] = [
    {
      key: "kode",
      label: "Kode",
      cell: (it) => {
        const name = (
          <TableItem photo={<PhotoThumb photo={it.image} tiny />} note={it.size}>
            <span className="whitespace-nowrap">{it.kode}</span>
          </TableItem>
        );
        if (mode === "cek") return name;
        if (!canFix(it)) return <span className="block pl-8">{name}</span>;
        return (
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="w-5 h-5 shrink-0 accent-aurum-accent"
              checked={!!dipilih?.(it.id)}
              onChange={() => onToggle?.(it.id)}
              aria-label={`Pilih ${itemTitle(it)}`}
            />
            {name}
          </label>
        );
      },
    },
    { key: "produksi", label: "Produksi", align: "right", priority: 2, cell: (it) => it.produksi },
    { key: "laku", label: "Laku", align: "right", priority: 2, cell: (it) => it.sudahLaku },
    {
      key: "stok",
      label: "Stok",
      align: "right",
      cell: (it) => (
        <span className="whitespace-nowrap font-extrabold">
          {canFix(it) ? `${it.stok} → ${it.hasilAkhir}` : it.stok}
        </span>
      ),
    },
    {
      key: "catatan",
      label: mode === "cek" ? "Yang salah" : "Diambil dari",
      grow: true,
      cell: (it) => (
        <>
          {mode === "cek" ? (
            <RowMeta tone="danger">
              Yang laku {it.sudahLaku}, lebih {-it.target} dari {producedText(it)}
            </RowMeta>
          ) : (
            <AmbilInfo ambil={it.ambil} />
          )}
          {(it.sisaKurang ?? 0) > 0 && <RowMeta tone="warning">{shortageText(it)}</RowMeta>}
          {it.adaBelumDibagi && (
            <RowMeta tone="warning">Ada stok yang belum dibagi ke warna</RowMeta>
          )}
        </>
      ),
    },
  ];
  return (
    <DataTable
      caption={mode === "cek" ? "Perlu dicek manual" : "Perlu dibenarkan"}
      columns={columns}
      rows={items}
      rowKey={(it) => it.id}
      selectedKey={openId}
      actions={(it) => (
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Rincian ${itemTitle(it)}`}
          onClick={() => onRincian(it.id)}
        >
          Rincian
        </Button>
      )}
    />
  );
}
