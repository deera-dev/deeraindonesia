import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useBackButtonClose } from "../../hooks/useBackButtonClose";
import { useDock } from "../../hooks/useDock";
import { PhotoThumb } from "./PhotoRow";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isTopmost(el: HTMLElement): boolean {
  const dialogs = document.querySelectorAll(".aurum-modal");
  return dialogs[dialogs.length - 1] === el;
}

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "default" | "wide";
  /** Second line of the title bar, e.g. price and stock. */
  subtitle?: ReactNode;
  /** Product photo beside the title. Pass null to keep the empty frame. */
  photo?: string | null;
  /** Tighter title bar and body, for sheets that hold a list. */
  compact?: boolean;
  /** The phone's back button closes the sheet. */
  closeOnBack?: boolean;
  /** For details of a list row: on a wide screen it stands beside the list, which stays usable. */
  dock?: boolean;
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="aurum-modal__close" onClick={onClick} aria-label="Tutup">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d="M2 2l12 12M14 2L2 14"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  size = "default",
  subtitle,
  photo,
  compact,
  closeOnBack = false,
  dock = false,
}: ModalProps) {
  const docked = useDock(open && dock, size);
  useBackButtonClose(open && closeOnBack, onClose);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const openerRef = useRef<HTMLElement | null>(null);
  if (!open) openerRef.current = null;
  else if (!openerRef.current && document.activeElement instanceof HTMLElement) {
    openerRef.current = document.activeElement;
  }

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previous = openerRef.current;
    if (!dialog.contains(document.activeElement)) dialog.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (!dialog || !isTopmost(dialog)) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || docked) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        e.preventDefault();
        return;
      }
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !dialog.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previous?.isConnected) previous.focus();
    };
  }, [open, docked]);

  if (!open) return null;

  return createPortal(
    <div
      className={docked ? "aurum-modal-overlay aurum-modal-overlay--dock" : "aurum-modal-overlay"}
      role="presentation"
    >
      {!docked && <div className="aurum-modal-scrim" onClick={onClose} />}
      <div
        ref={dialogRef}
        className={[
          "aurum-modal",
          size === "wide" && "aurum-modal--wide",
          compact && "aurum-modal--compact",
        ]
          .filter(Boolean)
          .join(" ")}
        role="dialog"
        aria-modal={docked ? undefined : "true"}
        aria-label={title}
        tabIndex={-1}
      >
        <div className="aurum-modal__header">
          {photo !== undefined && <PhotoThumb photo={photo} />}
          <div className="aurum-modal__heading">
            <h2 className="aurum-modal__title">{title}</h2>
            {subtitle && <p className="aurum-modal__subtitle">{subtitle}</p>}
          </div>
          <CloseButton onClick={onClose} />
        </div>
        <div className="aurum-modal__body">{children}</div>
        {footer && <div className="aurum-modal__footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
