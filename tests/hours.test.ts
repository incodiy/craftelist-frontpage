import { describe, expect, it } from "vitest";
import { buildWhatsappLink, formatLiveHoursBadge, formatWeeklySchedule } from "../src/lib/hours";

describe("operating hours & WhatsApp helpers", () => {
  const sample = {
    mon: { enabled: true, open: "08:00", close: "20:00" },
    tue: { enabled: false, open: "08:00", close: "20:00" },
    wed: { enabled: true, open: "09:00", close: "18:00" },
  };

  it("detects live open state in Jakarta timezone", () => {
    // 2026-01-05 03:00 UTC == Monday 10:00 WIB
    const monMorning = new Date("2026-01-05T03:00:00Z");
    const open = formatLiveHoursBadge(sample, "Asia/Jakarta", true, monMorning);
    expect(open.openNow).toBe(true);
    expect(open.label).toContain("20.00");

    const closedFlag = formatLiveHoursBadge(sample, "Asia/Jakarta", false, monMorning);
    expect(closedFlag.openNow).toBe(false);
    expect(closedFlag.label).toBe("Tutup Sementara");
  });

  it("builds 7-day schedule and sanitizes Indonesian WhatsApp link", () => {
    const rows = formatWeeklySchedule(sample);
    expect(rows).toHaveLength(7);
    expect(rows[0].text).toBe("08:00–20:00");
    expect(rows[1].text).toBe("Tutup");
    expect(buildWhatsappLink("0812-3456-7890", "Halo")).toBe(
      "https://wa.me/6281234567890?text=Halo",
    );
  });
});
