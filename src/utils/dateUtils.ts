import type { LanguageCode, WeekStartDay } from '../types/models';

export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDateString(new Date());
}

export function parseIsoDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const clean = dateStr.split('T')[0];
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isOverdueDate(dueDate?: string | null): boolean {
  if (!dueDate || typeof dueDate !== 'string') return false;
  return dueDate.split('T')[0] < getTodayIso();
}

export function isTodayDate(dueDate?: string | null): boolean {
  if (!dueDate || typeof dueDate !== 'string') return false;
  return dueDate.split('T')[0] === getTodayIso();
}

export function getWeekStartIndex(weekStart: WeekStartDay): number {
  switch (weekStart) {
    case 'saturday':
      return 6;
    case 'sunday':
      return 0;
    case 'monday':
      return 1;
  }
}

export function getMonthGridDates(year: number, month: number, weekStart: WeekStartDay): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const startDayIdx = getWeekStartIndex(weekStart);
  const firstWeekday = firstOfMonth.getDay();
  const offset = (firstWeekday - startDayIdx + 7) % 7;

  const gridStart = new Date(year, month, 1 - offset);
  const dates: Date[] = [];
  for (let i = 0; i < 42; i++) {
    dates.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
  }
  return dates;
}

export function getWeekDates(anchorDate: Date, weekStart: WeekStartDay): Date[] {
  const startDayIdx = getWeekStartIndex(weekStart);
  const weekday = anchorDate.getDay();
  const offset = (weekday - startDayIdx + 7) % 7;
  const start = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() - offset
  );
  return Array.from({ length: 7 }, (_, i) => {
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
  });
}

export function getWeekdayLabels(lang: LanguageCode, weekStart: WeekStartDay): string[] {
  const baseLabels =
    lang === 'ar'
      ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const startIdx = getWeekStartIndex(weekStart);
  return Array.from({ length: 7 }, (_, i) => baseLabels[(startIdx + i) % 7]);
}

export function formatTimeString(timeStr: string, lang: LanguageCode): string {
  if (!timeStr || typeof timeStr !== 'string') return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return timeStr;
  }
}

export function combineDateAndTime(dueDate?: string | null, dueTime?: string | null): Date | null {
  const parsed = parseIsoDate(dueDate);
  if (!parsed) return null;
  if (dueTime && /^\d{1,2}:\d{2}$/.test(dueTime)) {
    const [h, m] = dueTime.split(':').map(Number);
    parsed.setHours(h, m, 0, 0);
  } else {
    parsed.setHours(9, 0, 0, 0);
  }
  return parsed;
}
