export const sectionTitleCls =
  "font-body text-lg font-extrabold leading-snug text-aurum-text mb-2.5 sm:mb-3";

export const subTitleCls = "text-base font-bold text-aurum-text mb-2";

export const statLabelCls = "text-sm text-aurum-text-muted leading-[1.15]";

export const statValueCls = "text-sm sm:text-base font-semibold text-aurum-text mt-1 break-words";

/** Lists that stand under each other on a phone and beside each other on a wide screen. */
const boards = "space-y-4 sm:space-y-5 lg:space-y-0 lg:grid lg:gap-5 lg:items-start";
export const boards2 = `${boards} lg:grid-cols-2`;
export const boards3 = `${boards} lg:grid-cols-2 xl:grid-cols-3`;
export const boards4 = `${boards} lg:grid-cols-2 xl:grid-cols-4`;
export const boards5 = `${boards} lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5`;

const sections = "space-y-7 sm:space-y-8 xl:space-y-0 xl:grid xl:items-start xl:gap-x-6 xl:gap-y-8";
/** Two sections beside each other. */
export const sectionPair = `${sections} xl:grid-cols-2`;
