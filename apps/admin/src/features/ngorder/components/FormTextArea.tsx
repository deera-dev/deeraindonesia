export default function FormTextArea({
  label,
  value,
  onChange,
  rows,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
  placeholder?: string;
}) {
  const id = `isian-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <div className="aurum-field">
      <label className="aurum-field__label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="aurum-field__input resize-none"
      />
    </div>
  );
}
