export function PinCheckbox({
  checked,
  onChange,
  className = "",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}) {
  return (
    <label className={`flex items-start gap-2 text-sm text-aurum-text ${className}`}>
      <input
        type="checkbox"
        className="mt-1"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        Pakai pin DEERA
        <span className="block text-xs text-aurum-text-muted">
          Hanya kalau produk asli pakai pin.
        </span>
      </span>
    </label>
  );
}
