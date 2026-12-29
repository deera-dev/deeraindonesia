import { BADGE_META } from "../utils";

export default function BadgeIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ?? "w-4 h-4"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={BADGE_META[name]?.icon} />
    </svg>
  );
}
