import { GlobalSearch, useAccountPlaces } from "@deera/shared/components/search";
import type { SearchPlace } from "@deera/shared/features/search/hooks";
import { Printer } from "lucide-react";
import { useMemo, useState } from "react";
import PrinterSettingsModal from "../../../shared/components/PrinterSettingsModal";
import { usePosSearchResults } from "../hooks";
import { POS_PLACES } from "../places";

export default function PosSearch() {
  const [showPrinter, setShowPrinter] = useState(false);
  const account = useAccountPlaces({
    logoutMessage:
      "Kamu perlu masuk lagi untuk memakai POS. Transaksi yang belum terkirim tetap tersimpan di HP ini.",
  });
  const places = useMemo<SearchPlace[]>(
    () => [
      ...POS_PLACES,
      {
        id: "printer",
        title: "Pengaturan Printer",
        detail: "Printer struk dan label",
        words: "print cetak bluetooth nota thermal kertas",
        Icon: Printer,
        run: () => setShowPrinter(true),
      },
      ...account.places,
    ],
    [account.places],
  );
  return (
    <>
      <GlobalSearch
        places={places}
        useResults={usePosSearchResults}
        examples="Contoh: kode produk, warna, nama pembeli, keep, atau nama fitur."
        hasHeaderButton={false}
      />
      {showPrinter && <PrinterSettingsModal open onClose={() => setShowPrinter(false)} />}
      {account.dialog}
    </>
  );
}
