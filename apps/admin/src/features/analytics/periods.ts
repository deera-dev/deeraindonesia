import { addDaysTo, localDateStr } from "./utils";

const DAY_MS = 86_400_000;
/** Beyond this the days before are often from before the records began. */
const MAX_COMPARED_DAYS = 92;

const toDate = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00`);
const say = (d: Date, options: Intl.DateTimeFormatOptions) =>
  d.toLocaleDateString("id-ID", options);

export interface Range {
  fromDate: string;
  toDate: string;
}

export const daysIn = ({ fromDate, toDate: to }: Range) =>
  Math.round((toDate(to).getTime() - toDate(fromDate).getTime()) / DAY_MS) + 1;

/** The same number of days right before. Null when they can't be compared fairly. */
export function rangeBefore(range: Range): Range | null {
  const days = daysIn(range);
  if (!(days > 0) || days > MAX_COMPARED_DAYS) return null;
  return { fromDate: addDaysTo(range.fromDate, -days), toDate: addDaysTo(range.fromDate, -1) };
}

/** "7–13 Des", "28 Des–3 Jan" */
export function rangeText({ fromDate, toDate: to }: Range): string {
  const [a, b] = [toDate(fromDate), toDate(to)];
  const end = say(b, { day: "numeric", month: "short" });
  if (fromDate === to) return end;
  const isSameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  return `${isSameMonth ? a.getDate() : say(a, { day: "numeric", month: "short" })}–${end}`;
}

export function bucketRange(periode: string, granularity: string): Range {
  const start = periode.slice(0, 10);
  const d = toDate(start);
  if (granularity === "week") return { fromDate: start, toDate: addDaysTo(start, 6) };
  if (granularity === "month")
    return {
      fromDate: start,
      toDate: localDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
    };
  if (granularity === "year")
    return { fromDate: start, toDate: localDateStr(new Date(d.getFullYear(), 11, 31)) };
  return { fromDate: start, toDate: start };
}

export interface BucketName {
  tick: string;
  under?: string;
  title: string;
}

export function bucketName(periode: string, granularity: string): BucketName {
  const d = toDate(periode);
  if (granularity === "year") return { tick: String(d.getFullYear()), title: `${d.getFullYear()}` };
  if (granularity === "month")
    return {
      tick: say(d, { month: "short" }),
      under: String(d.getFullYear()),
      title: say(d, { month: "long", year: "numeric" }),
    };
  const short = { tick: String(d.getDate()), under: say(d, { month: "short" }) };
  if (granularity === "week")
    return { ...short, title: rangeText(bucketRange(periode, granularity)) };
  return { ...short, title: say(d, { weekday: "long", day: "numeric", month: "short" }) };
}

/** True for a week, month or year the period on screen only partly covers, or that still runs. */
export function isUnfinished(
  periode: string,
  granularity: string,
  range: Range,
  today: string = localDateStr(),
): boolean {
  if (granularity === "day") return false;
  const bucket = bucketRange(periode, granularity);
  return bucket.fromDate < range.fromDate || bucket.toDate > range.toDate || bucket.toDate >= today;
}

/** "Minggu ini", "Minggu lalu", "Minggu depan", or the dates. */
export function weekName(monday: string, today: string = localDateStr()): string {
  const start = monday.slice(0, 10);
  const [from, to] = [start, addDaysTo(start, 6)];
  if (from <= today && today <= to) return "Minggu ini";
  if (addDaysTo(from, 7) <= today && today <= addDaysTo(to, 7)) return "Minggu lalu";
  if (addDaysTo(from, -7) <= today && today <= addDaysTo(to, -7)) return "Minggu depan";
  return `Minggu ${rangeText({ fromDate: from, toDate: to })}`;
}

export const WORD: Record<string, string> = {
  day: "hari",
  week: "minggu",
  month: "bulan",
  year: "tahun",
};
