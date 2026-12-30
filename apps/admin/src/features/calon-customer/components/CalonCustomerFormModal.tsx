import { Button, Input, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useState } from "react";
import { useCreateCalonCustomerMutation, useUpdateCalonCustomerMutation } from "../hooks";
import type { CalonCustomer } from "../schema";

function contactPickerSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "contacts" in navigator &&
    typeof window !== "undefined" &&
    "ContactsManager" in window
  );
}

interface ContactsNavigator extends Navigator {
  contacts: {
    select: (
      props: string[],
      options?: { multiple?: boolean },
    ) => Promise<Array<{ name?: string[]; tel?: string[] }>>;
  };
}

export interface CalonCustomerFormModalProps {
  initial?: CalonCustomer | null;
  onClose: () => void;
  onSaved?: (row: CalonCustomer) => void;
  onDelete?: (row: CalonCustomer) => void;
}

export default function CalonCustomerFormModal({
  initial = null,
  onClose,
  onSaved,
  onDelete,
}: CalonCustomerFormModalProps) {
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [noHp, setNoHp] = useState(initial?.no_hp ?? "");
  const [catatan, setCatatan] = useState(initial?.catatan ?? "");
  const [error, setError] = useState("");
  const [canPickContact, setCanPickContact] = useState(false);

  const createMutation = useCreateCalonCustomerMutation();
  const updateMutation = useUpdateCalonCustomerMutation();
  const saving = createMutation.isPending || updateMutation.isPending;

  useBackButtonClose(true, () => !saving && onClose());

  useEffect(() => {
    setCanPickContact(contactPickerSupported());
  }, []);

  async function handlePickContact() {
    try {
      const [contact] = await (navigator as ContactsNavigator).contacts.select(["name", "tel"], {
        multiple: false,
      });
      if (!contact) return;
      if (contact.name?.[0]) setNama(contact.name[0]);
      if (contact.tel?.[0]) setNoHp(contact.tel[0]);
    } catch {}
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nama.trim()) {
      setError("Nama wajib diisi.");
      return;
    }
    setError("");
    try {
      const patch = { nama, no_hp: noHp, catatan };
      const row = initial
        ? await updateMutation.mutateAsync({ id: initial.id, patch })
        : await createMutation.mutateAsync(patch);
      onSaved?.(row);
      onClose();
    } catch (err: unknown) {
      setError(friendlyError("menyimpan calon pelanggan", err));
    }
  }

  return (
    <Modal
      open
      title={initial ? "Ubah Calon Pelanggan" : "Tambah Calon Pelanggan"}
      onClose={saving ? () => {} : onClose}
      footer={
        <>
          {initial && onDelete && (
            <Button
              variant="danger"
              className="mr-auto"
              onClick={() => onDelete(initial)}
              disabled={saving}
            >
              Hapus
            </Button>
          )}
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="calon-customer-form" loading={saving}>
            {initial ? "Simpan" : "Simpan Calon"}
          </Button>
        </>
      }
    >
      <form id="calon-customer-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
        {canPickContact && !initial && (
          <Button variant="outline" onClick={handlePickContact}>
            Ambil dari Kontak HP
          </Button>
        )}
        <Input
          label="Nama"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Nama calon pelanggan"
          error={error && !nama.trim() ? error : undefined}
        />
        <Input
          label="No HP"
          type="text"
          inputMode="tel"
          value={noHp ?? ""}
          onChange={(e) => setNoHp(e.target.value)}
          placeholder="08xxxxxxxxxx"
        />
        <div className="aurum-field">
          <label className="aurum-field__label" htmlFor="calon-catatan">
            Catatan (boleh kosong)
          </label>
          <textarea
            id="calon-catatan"
            value={catatan ?? ""}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            className="aurum-field__input resize-none"
            placeholder="Mis. sumber kontak atau produk yang diminati"
          />
        </div>
        {error && nama.trim() && (
          <p role="alert" className="font-body text-sm text-aurum-danger">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
