export type DateUnit = 'day' | 'month' | 'year';

const DAY_MS = 86_400_000;
const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function localDateValue(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Represent calendar dates at UTC midnight so local clock changes cannot affect day counts.
export function parseCalendarDate(value: string) {
  const text = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || text.startsWith('0000')) return null;

  const date = new Date(`${text}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === text ? date : null;
}

export function daysBetween(start: Date, end: Date) {
  return (end.getTime() - start.getTime()) / DAY_MS;
}

export function shiftCalendarDate(date: Date, amount: number, unit: DateUnit) {
  if (!Number.isSafeInteger(amount)) return null;

  if (unit === 'day') {
    const result = new Date(date.getTime() + amount * DAY_MS);
    return result.getUTCFullYear() >= 1 && result.getUTCFullYear() <= 9999 ? result : null;
  }

  const monthOffset = unit === 'month' ? amount : amount * 12;
  const monthIndex = date.getUTCFullYear() * 12 + date.getUTCMonth() + monthOffset;
  if (monthIndex < 12 || monthIndex >= 10_000 * 12) return null;

  const year = Math.floor(monthIndex / 12);
  const month = monthIndex % 12;
  const result = new Date(0);
  result.setUTCFullYear(year, month + 1, 0);
  const day = Math.min(date.getUTCDate(), result.getUTCDate());
  result.setUTCFullYear(year, month, day);
  return result;
}

export function formatCalendarDate(date: Date) {
  return { value: date.toISOString().slice(0, 10), weekday: weekdays[date.getUTCDay()] };
}
