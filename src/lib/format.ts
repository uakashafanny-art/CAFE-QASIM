export const PKT_TIMEZONE = 'Asia/Karachi';

export function formatRs(amount: number | null | undefined): string {
  const n = Math.round(Number(amount ?? 0));
  return `Rs ${n.toLocaleString('en-PK')}`;
}

function getPktDateParts(date: Date): { year: string; month: string; day: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PKT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function getPktToday(now: Date = new Date()): string {
  const { year, month, day } = getPktDateParts(now);
  return `${year}-${month}-${day}`;
}

export function getPktDateDaysAgo(days: number, now: Date = new Date()): string {
  const d = new Date(now.getTime() - days * 86_400_000);
  const { year, month, day } = getPktDateParts(d);
  return `${year}-${month}-${day}`;
}

export function formatPktDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PKT_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatPktDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: PKT_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return `${formatted.replace(/\bam\b/i, 'AM').replace(/\bpm\b/i, 'PM')} PKT`;
}

export function formatPktTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PKT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
    .format(d)
    .replace(/\bam\b/i, 'AM')
    .replace(/\bpm\b/i, 'PM');
}

export function formatPktTimeWithSeconds(date: Date = new Date()): string {
  return `${new Intl.DateTimeFormat('en-GB', {
    timeZone: PKT_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
    .format(date)
    .replace(/\bam\b/i, 'AM')
    .replace(/\bpm\b/i, 'PM')} PKT`;
}

export function toPktBusinessDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return getPktToday();
  const { year, month, day } = getPktDateParts(d);
  return `${year}-${month}-${day}`;
}

export function getPktDayRangeIso(pktDate: string): { startIso: string; endIso: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(pktDate)) return null;
  const start = new Date(`${pktDate}T00:00:00+05:00`);
  const end = new Date(`${pktDate}T23:59:59.999+05:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export function formatCountLabel(count: number, singular: string, plural: string): string {
  const n = Math.max(0, Math.round(Number(count) || 0));
  return `${n} ${n === 1 ? singular : plural}`;
}

export function formatSearchResultsCount(count: number): string {
  const n = Math.max(0, Math.round(Number(count) || 0));
  return n === 1 ? '1 result mila' : `${n} results mile`;
}

export function formatItemsCount(count: number, capitalized = false): string {
  return formatCountLabel(count, capitalized ? 'Item' : 'item', capitalized ? 'Items' : 'items');
}

