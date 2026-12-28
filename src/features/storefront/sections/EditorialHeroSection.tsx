"use client";

import Link from "next/link";
import { Calendar, Clock, MapPin, Monitor } from "@craftelist/ui/primitives";
import { formatLiveHoursBadge } from "@/lib/hours";
import type { PublicOutlet, PublicQueueBoard, PublicStorefront } from "@/lib/storefront-api";

interface EditorialHeroSectionProps {
  storefront: PublicStorefront;
  activeOutlet: PublicOutlet | null;
  queue: PublicQueueBoard | null;
  kioskHref: string;
  onJumpToMenu: () => void;
  onJumpToInfo: () => void;
  compact?: boolean;
}

export function EditorialHeroSection({
  storefront,
  activeOutlet,
  queue,
  kioskHref,
  onJumpToMenu,
  onJumpToInfo,
  compact = false,
}: EditorialHeroSectionProps) {
  const live = activeOutlet
    ? formatLiveHoursBadge(activeOutlet.operating_hours_json, storefront.timezone, activeOutlet.is_open)
    : { openNow: false, label: "Belum ada cabang" };
  const activeQueueCount = (queue?.preparing.length ?? 0) + (queue?.ready.length ?? 0);
  const initials = storefront.business_name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <section
      className={`relative w-full overflow-hidden bg-[#211914] text-white ${
        compact ? "min-h-[300px]" : "min-h-[440px] lg:min-h-[500px]"
      }`}
    >
      {storefront.hero_banner_public_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={storefront.hero_banner_public_url}
          alt={storefront.business_name}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(125deg, var(--store-brand) 0%, #241B15 70%, #17110D 100%)",
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#1A130F]/92 via-[#1A130F]/65 to-[#1A130F]/30" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1A130F]/90 via-transparent to-[#1A130F]/30" />

      <div
        className={`relative mx-auto flex h-full max-w-7xl flex-col justify-between gap-8 ${
          compact ? "min-h-[300px] px-4 py-6" : "min-h-[440px] px-6 py-10 lg:min-h-[500px] lg:px-8 lg:py-12"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border border-white/15 px-3.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
              live.openNow ? "bg-emerald-950/65 text-emerald-100" : "bg-black/55 text-amber-100"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${live.openNow ? "bg-emerald-400" : "bg-amber-300"}`} />
            {live.label}
          </span>
          <Link
            href={kioskHref}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            Mode Kiosk
          </Link>
        </div>

        <div className="max-w-2xl space-y-5">
          <div className="flex items-center gap-3.5">
            {storefront.logo_public_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={storefront.logo_public_url}
                alt={`Logo ${storefront.business_name}`}
                className={`shrink-0 rounded-2xl border border-white/25 bg-white object-cover shadow-lg ${
                  compact ? "h-12 w-12" : "h-16 w-16"
                }`}
              />
            ) : (
              <div
                className={`flex shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-[var(--store-brand)] font-display-store font-bold text-[var(--store-brand-fg)] ${
                  compact ? "h-12 w-12 text-base" : "h-16 w-16 text-xl"
                }`}
              >
                {initials || "BK"}
              </div>
            )}
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-200/95">
                Toko Resmi · Pesan Langsung
              </p>
              <h1 className={`font-display-store font-semibold leading-[1.05] tracking-tight ${compact ? "text-3xl" : "text-4xl sm:text-6xl"}`}>
                {storefront.business_name}
              </h1>
            </div>
          </div>

          <p className={`max-w-xl leading-relaxed text-white/90 ${compact ? "text-xs" : "text-sm sm:text-base"}`}>
            {storefront.tagline?.trim() ||
              "Dipanggang hangat setiap pagi langsung dari dapur kami. Pesan siap saji atau atur jadwal Pre-Order sesuai kebutuhan Anda."}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={onJumpToMenu}
              className="min-h-11 cursor-pointer rounded-full bg-[var(--store-brand)] px-6 text-xs font-semibold uppercase tracking-wider text-[var(--store-brand-fg)] shadow-md transition hover:brightness-110"
            >
              Jelajahi Menu
            </button>
            <button
              type="button"
              onClick={onJumpToInfo}
              className="min-h-11 cursor-pointer rounded-full border border-white/35 bg-white/10 px-5 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition hover:bg-white/20"
            >
              Cerita &amp; Lokasi
            </button>
          </div>
        </div>

        {/* Hairline Translucent Bottom Stats Strip */}
        <div className="grid grid-cols-2 gap-4 border-t border-white/20 pt-4 text-xs sm:grid-cols-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/65">Antrian Aktif</p>
              <p className="font-mono font-bold tabular-nums">
                {activeQueueCount > 0 ? `${activeQueueCount} pesanan` : "Sedang lengang"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-emerald-200" aria-hidden="true" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/65">Jadwal Pre-Order</p>
              <p className="font-mono font-bold tabular-nums">
                {activeOutlet?.po_cutoff_time
                  ? `Batas ${activeOutlet.po_cutoff_time.slice(0, 5)} · ${activeOutlet.daily_po_quota} slot`
                  : activeOutlet?.daily_po_quota
                    ? `${activeOutlet.daily_po_quota} slot / hari`
                    : "Tersedia sesuai jadwal"}
              </p>
            </div>
          </div>
          {activeOutlet ? (
            <div className="col-span-2 flex items-center gap-2.5 sm:col-span-1">
              <MapPin className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-white/65">Cabang Aktif</p>
                <p className="truncate font-semibold">{activeOutlet.outlet_name}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
