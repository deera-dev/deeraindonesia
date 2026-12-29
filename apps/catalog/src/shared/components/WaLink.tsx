import type { ReactNode } from "react";
import { WhatsApp } from "./WhatsApp";

interface WaLinkProps {
  href: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  variant?: "highlight" | "outline";
}

export default function WaLink({
  href,
  onClick,
  children,
  className = "",
  variant = "highlight",
}: WaLinkProps) {
  return (
    <a
      href={href}
      onClick={onClick}
      target="_blank"
      rel="noopener noreferrer"
      className={`aurum-btn aurum-btn--${variant} aurum-btn--md text-center leading-tight ${className}`}
    >
      <WhatsApp className="w-5 h-5 shrink-0" />
      <span>{children}</span>
    </a>
  );
}
