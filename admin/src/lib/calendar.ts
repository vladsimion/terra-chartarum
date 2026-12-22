/** The calendar (D41, task 5.1): releases, past and scheduled, and deadlines. */
import { UNSCHEDULED, type ConsoleEssay, type ConsoleIndex } from './model';

export interface CalendarItem {
  date: string;
  kind: 'essay' | 'map' | 'due';
  title: string;
  /** What is due, on a deadline. */
  label: string | null;
  state: string;
  overdue: boolean;
  href: string;
}

export interface CalendarMonth {
  /** `YYYY-MM`. */
  month: string;
  items: CalendarItem[];
}

/** Past its date, with the stage not moved on that day or after it. */
export function isOverdue(
  essay: Pick<ConsoleEssay, 'due' | 'stageMovedOn'>,
  today: string,
): boolean {
  const { due, stageMovedOn } = essay;
  return due !== null && due.on < today && !(stageMovedOn !== null && stageMovedOn >= due.on);
}

/** Months with something in them, oldest first. Held records have no date. */
export function calendar(index: ConsoleIndex): CalendarMonth[] {
  const items: CalendarItem[] = [];
  for (const essay of index.essays) {
    const { title, state } = essay;
    const href = `/essays/${essay.slug}/`;
    if (essay.releaseAt && essay.releaseAt !== UNSCHEDULED) {
      const date = essay.releaseAt;
      items.push({ date, kind: 'essay', title, label: null, state, overdue: false, href });
    }
    if (essay.due) {
      const overdue = isOverdue(essay, index.today);
      const { on: date, label } = essay.due;
      items.push({ date, kind: 'due', title, label, state, overdue, href });
    }
  }
  for (const map of index.maps) {
    if (map.releaseAt === UNSCHEDULED) continue;
    items.push({
      date: map.releaseAt,
      kind: 'map',
      title: map.title,
      label: null,
      state: map.state,
      overdue: false,
      href: `/maps/${map.id}/`,
    });
  }
  items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  const months = new Map<string, CalendarItem[]>();
  for (const item of items) {
    const month = item.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }
  return [...months].map(([month, list]) => ({ month, items: list }));
}
