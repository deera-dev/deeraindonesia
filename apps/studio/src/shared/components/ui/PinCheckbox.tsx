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
    <label className={`flex min-h-11 items-start gap-3 text-base text-aurum-text ${className}`}>
      <input
        type="checkbox"
        className="mt-0.5 h-5 w-5 shrink-0"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        Pakai pin DEERA
        <span className="block text-sm text-aurum-text-muted">
          Hanya kalau produk asli pakai pin.
        </span>
      </span>
    </label>
  );
}
