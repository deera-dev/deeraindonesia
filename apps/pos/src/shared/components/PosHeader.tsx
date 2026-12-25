import { usePosShell } from "../posShell";
import DataStatus from "./DataStatus";
import LocationPicker from "./LocationPicker";
import ProfileMenu from "./ProfileMenu";

export default function PosHeader() {
  const { location, setLocation, sync } = usePosShell();
  return (
    <header className="flex items-center justify-between gap-2 px-3 py-2 bg-aurum-surface border-b border-aurum-border shrink-0">
      <LocationPicker location={location} onChange={setLocation} />
      <div className="flex items-center gap-2 shrink-0">
        <DataStatus sync={sync} />
        <ProfileMenu />
      </div>
    </header>
  );
}
