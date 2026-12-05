export default function ConfigGroupHeader({ label }: { label: string }) {
  return (
    <p className="text-xs font-editorial tracking-[0.15em] uppercase text-skin-text3 mt-5 mb-2 first:mt-0">
      {label}
    </p>
  );
}
