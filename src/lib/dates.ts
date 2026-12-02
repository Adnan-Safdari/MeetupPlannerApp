import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
  startOfMonth,
} from "date-fns";

export const iso = (d: Date) => format(d, "yyyy-MM-dd");
export const todayIso = () => iso(new Date());
export const pretty = (s: string, f = "EEE, MMM d") => format(parseISO(s), f);

export function daysBetween(start: string, end: string) {
  return eachDayOfInterval({ start: parseISO(start), end: parseISO(end) }).map(iso);
}

export type MonthGrid = { key: string; label: string; cells: (string | null)[] };

/** Monday-first month grids covering the range. Days outside the range are still listed, the UI disables them. */
export function monthGrids(start: string, end: string): MonthGrid[] {
  const out: MonthGrid[] = [];
  let cursor = startOfMonth(parseISO(start));
  const last = parseISO(end);
  while (cursor <= last) {
    const days = eachDayOfInterval({ start: cursor, end: endOfMonth(cursor) });
    const lead = (getDay(cursor) + 6) % 7;
    out.push({
      key: format(cursor, "yyyy-MM"),
      label: format(cursor, "MMMM yyyy"),
      cells: [...Array(lead).fill(null), ...days.map(iso)],
    });
    cursor = startOfMonth(addDays(endOfMonth(cursor), 1));
  }
  return out;
}

export const isWeekend = (s: string) => [0, 6].includes(getDay(parseISO(s)));
