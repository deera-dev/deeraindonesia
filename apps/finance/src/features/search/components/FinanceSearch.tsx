import { GlobalSearch, useAccountPlaces } from "@deera/shared/components/search";
import { useMemo } from "react";
import { useFinanceSearchResults } from "../hooks";
import { FINANCE_PLACES } from "../places";

export default function FinanceSearch() {
  const account = useAccountPlaces({
    logoutMessage: "Kamu perlu masuk lagi untuk memakai Finance.",
    afterLogout: "/login",
  });
  const places = useMemo(() => [...FINANCE_PLACES, ...account.places], [account.places]);
  return (
    <>
      <GlobalSearch
        places={places}
        useResults={useFinanceSearchResults}
        examples="Contoh: nama karyawan, kasbon, tanggal gajian, belanja petty cash, atau nama fitur."
      />
      {account.dialog}
    </>
  );
}
