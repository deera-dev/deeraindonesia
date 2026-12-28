import { GlobalSearch, useAccountPlaces } from "@deera/shared/components/search";
import { useMemo } from "react";
import { useAdminSearchResults } from "../hooks";
import { ADMIN_PLACES } from "../places";

export default function AdminSearch() {
  const account = useAccountPlaces({
    logoutMessage: "Kamu perlu masuk lagi untuk memakai Admin.",
    afterLogout: "/login",
  });
  const places = useMemo(() => [...ADMIN_PLACES, ...account.places], [account.places]);
  return (
    <>
      <GlobalSearch
        places={places}
        useResults={useAdminSearchResults}
        examples="Contoh: kode produk, nama pelanggan, no surat jalan, vendor CMT, atau nama fitur."
      />
      {account.dialog}
    </>
  );
}
