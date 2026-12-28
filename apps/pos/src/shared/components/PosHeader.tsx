import { SearchButton } from "@deera/shared/components/search";
import { usePosShell } from "../posShell";
import DataStatus from "./DataStatus";
import LocationPicker from "./LocationPicker";
import ProfileMenu from "./ProfileMenu";

export default function PosHeader() {
  const { location, setLocation, sync } = usePosShell();
  return (
    <header className="flex items-center justify-between gap-2 px-3 pt-3 pb-2 bg-aurum-bg shrink-0">
      <LocationPicker location={location} onChange={setLocation} />
      <div className="flex items-center gap-2 shrink-0">
        <SearchButton />
        <DataStatus sync={sync} />
        <ProfileMenu />
      </div>
    </header>
  );
}
