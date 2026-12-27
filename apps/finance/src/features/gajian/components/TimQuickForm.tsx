import { useState } from "react";
import type { Karyawan } from "../../karyawan/schema";
import { useFinishing } from "../hooks";
import type { TimKey } from "../utils";
import CmtForm from "./CmtForm";
import FinishingForm from "./FinishingForm";
import JahitForm from "./JahitForm";
import KreatifForm from "./KreatifForm";
import PotongForm from "./PotongForm";
import QCForm from "./QCForm";

interface TimQuickFormProps {
  tim: TimKey;
  gajianId: string;
  karyawanList: Karyawan[];
  onClose: () => void;
}

function FinishingQuickForm({ gajianId, karyawanList, onClose }: Omit<TimQuickFormProps, "tim">) {
  const { record, loading } = useFinishing(gajianId);
  if (loading) return null;
  return (
    <FinishingForm
      gajianId={gajianId}
      initial={record}
      karyawanList={karyawanList}
      onClose={onClose}
      onSave={onClose}
    />
  );
}

export default function TimQuickForm({ tim, gajianId, karyawanList, onClose }: TimQuickFormProps) {
  const [formKey, setFormKey] = useState(0);
  const next = () => setFormKey((k) => k + 1);
  const common = { gajianId, onClose, onSave: onClose, onSaveNext: next };

  switch (tim) {
    case "Potong":
      return <PotongForm key={formKey} {...common} karyawanList={karyawanList} />;
    case "Jahit":
      return <JahitForm key={formKey} {...common} karyawanList={karyawanList} />;
    case "QC":
      return <QCForm key={formKey} {...common} karyawanList={karyawanList} />;
    case "Kreatif":
      return <KreatifForm key={formKey} {...common} karyawanList={karyawanList} />;
    case "CMT":
      return <CmtForm key={formKey} {...common} />;
    case "Finishing":
      return (
        <FinishingQuickForm gajianId={gajianId} karyawanList={karyawanList} onClose={onClose} />
      );
  }
}
