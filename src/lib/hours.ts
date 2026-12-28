export interface DayHoursEntry {
  enabled: boolean;
  open: string;
  close: string;
}

export type DayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

const DAY_ORDER: Array<{ key: DayKey; label: string; short: string; jsDay: number }> = [
  { key: "mon", label: "Senin", short: "Sen", jsDay: 1 },
  { key: "tue", label: "Selasa", short: "Sel", jsDay: 2 },
  { key: "wed", label: "Rabu", short: "Rab", jsDay: 3 },
  { key: "thu", label: "Kamis", short: "Kam", jsDay: 4 },
  { key: "fri", label: "Jumat", short: "Jum", jsDay: 5 },
  { key: "sat", label: "Sabtu", short: "Sab", jsDay: 6 },
  { key: "sun", label: "Minggu", short: "Min", jsDay: 0 },
];

const WEEKDAY_TO_KEY: Record<string, DayKey> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

function parseHmMinutes(hm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function getLocalClock(now: Date, timeZone: string): { dayKey: DayKey; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || "Asia/Jakarta",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
    const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    return { dayKey: WEEKDAY_TO_KEY[weekday] ?? "mon", minutes: hour * 60 + minute };
  } catch {
    return { dayKey: "mon", minutes: now.getHours() * 60 + now.getMinutes() };
  }
}

export function extractDayHours(
  raw: Record<string, unknown> | null | undefined,
  key: DayKey,
): DayHoursEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw[key];
  if (!item || typeof item !== "object") return null;
  const rec = item as Record<string, unknown>;
  if (typeof rec.open !== "string" || typeof rec.close !== "string") return null;
  return {
    enabled: Boolean(rec.enabled),
    open: rec.open,
    close: rec.close,
  };
}

export function formatWeeklySchedule(raw: Record<string, unknown> | null | undefined) {
  return DAY_ORDER.map((day) => {
    const entry = extractDayHours(raw, day.key);
    return {
      key: day.key,
      label: day.label,
      short: day.short,
      enabled: entry?.enabled ?? false,
      text: entry?.enabled ? `${entry.open}–${entry.close}` : entry ? "Tutup" : "—",
    };
  });
}

export function formatLiveHoursBadge(
  raw: Record<string, unknown> | null | undefined,
  timeZone: string,
  isOpenFlag: boolean,
  now: Date = new Date(),
): { openNow: boolean; label: string } {
  if (!isOpenFlag) {
    return { openNow: false, label: "Tutup Sementara" };
  }
  const { dayKey, minutes } = getLocalClock(now, timeZone);
  const today = extractDayHours(raw, dayKey);
  if (!today) {
    return { openNow: true, label: "Buka" };
  }
  const openMin = parseHmMinutes(today.open);
  const closeMin = parseHmMinutes(today.close);
  if (today.enabled && openMin !== null && closeMin !== null && minutes >= openMin && minutes < closeMin) {
    return { openNow: true, label: `Buka · Tutup ${today.close.replace(":", ".")}` };
  }
  if (today.enabled && openMin !== null && minutes < openMin) {
    return { openNow: false, label: `Buka pukul ${today.open.replace(":", ".")}` };
  }
  const curIdx = DAY_ORDER.findIndex((d) => d.key === dayKey);
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = DAY_ORDER[(curIdx + offset) % 7];
    const nextEntry = extractDayHours(raw, nextDay.key);
    if (nextEntry?.enabled) {
      const when = offset === 1 ? "Besok" : nextDay.short;
      return { openNow: false, label: `Buka ${when} ${nextEntry.open.replace(":", ".")}` };
    }
  }
  return { openNow: false, label: "Jadwal belum diatur" };
}

export function sanitizeWhatsappDigits(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  return digits.length >= 8 ? digits : null;
}

export function buildWhatsappLink(phone: string | null | undefined, text: string): string | null {
  const digits = sanitizeWhatsappDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
