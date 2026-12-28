export const chipCls = (on: boolean) =>
  `inline-flex items-center min-h-11 px-4 rounded-full border font-body text-sm font-bold transition ${
    on
      ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
      : "bg-aurum-surface border-aurum-border-strong text-aurum-text hover:border-aurum-accent"
  }`;

export const labelCls = "block font-body text-sm font-bold text-aurum-text-muted mb-2";

export const cardCls = "bg-aurum-surface rounded-[22px] p-4";
