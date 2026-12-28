"use client";

import dynamic from "next/dynamic";
import {
  Clock,
  CreditCard,
  ExternalLink,
  MapPin,
  Phone,
  SafeRichHtml,
  SkeletonBlock,
  Truck,
} from "@craftelist/ui/primitives";
import { buildWhatsappLink, formatWeeklySchedule } from "@/lib/hours";
import { formatIdr } from "@/lib/money";
import type { PublicOutlet, PublicStorefront } from "@/lib/storefront-api";

const CraftLocation = dynamic(
  () => import("@craftelist/ui/location").then((m) => m.CraftLocation),
  {
    ssr: false,
    loading: () => <SkeletonBlock className="h-60 w-full rounded-2xl" />,
  },
);

interface StoryAndOutletSectionProps {
  storefront: PublicStorefront;
  activeOutlet: PublicOutlet | null;
}

export function StoryAndOutletSection({
  storefront,
  activeOutlet,
}: StoryAndOutletSectionProps) {
  const schedule = formatWeeklySchedule(activeOutlet?.operating_hours_json);
  const zones = activeOutlet
    ? storefront.delivery_zones.filter((z) => z.outlet_id === activeOutlet.outlet_id)
    : storefront.delivery_zones;
  const waHref = buildWhatsappLink(
    activeOutlet?.whatsapp_number || storefront.whatsapp_number,
    `Halo ${storefront.business_name}, saya ingin bertanya tentang menu di ${activeOutlet?.outlet_name ?? "toko Anda"}.`,
  );
  const igClean = storefront.instagram_handle?.trim().replace(/^@+/, "");
  const latNum = activeOutlet?.latitude ? Number(activeOutlet.latitude) : NaN;
  const lngNum = activeOutlet?.longitude ? Number(activeOutlet.longitude) : NaN;
  const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);

  return (
    <section id="info-toko" className="grid overflow-hidden rounded-3xl border border-[var(--store-border)] shadow-sm lg:grid-cols-2">
      {/* Dramatic Deep Espresso Story Panel */}
      <div className="flex flex-col justify-between gap-8 bg-[#211914] p-7 text-[#F5EDE2] sm:p-10">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-3">
            <span className="h-px w-8 bg-amber-300/80" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-200">
              Cerita Dapur Kami
            </span>
          </div>
          <h2 className="font-display-store text-3xl font-semibold leading-tight sm:text-4xl">
            {storefront.tagline?.trim() || storefront.business_name}
          </h2>
          {storefront.story_html ? (
            <SafeRichHtml
              html={storefront.story_html}
              className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed text-[#D8CBBF]"
            />
          ) : (
            <p className="text-sm leading-relaxed text-[#D8CBBF]">
              Setiap pesanan diracik segar dengan bahan pilihan dan dikirim langsung dari cabang terdekat Anda.
            </p>
          )}
        </div>

        <div className="space-y-6">
          <div className="flex flex-wrap gap-2.5">
            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                Chat WhatsApp Cabang
              </a>
            ) : null}
            {igClean ? (
              <a
                href={`https://instagram.com/${encodeURIComponent(igClean)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                @{igClean}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ) : null}
          </div>

          {storefront.payment_methods.length > 0 ? (
            <div className="space-y-2 border-t border-white/15 pt-5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-amber-200/90">
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                Pembayaran Diterima
              </p>
              <div className="flex flex-wrap gap-2">
                {storefront.payment_methods.map((pm) => (
                  <span
                    key={pm.id}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-[#F5EDE2]"
                  >
                    {pm.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Warm Cream Location, Map & Schedule Panel */}
      <div className="space-y-6 bg-[var(--store-surface)] p-7 sm:p-10">
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--store-brand)]">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Lokasi &amp; Jam Buka
          </p>
          <h3 className="font-display-store text-2xl font-semibold">
            {activeOutlet?.outlet_name ?? storefront.business_name}
          </h3>
          {activeOutlet?.address ? (
            <p className="text-sm text-[var(--store-ink-muted)]">
              {activeOutlet.address}
              {activeOutlet.district ? `, ${activeOutlet.district}` : ""}
              {activeOutlet.city ? `, ${activeOutlet.city}` : ""}
            </p>
          ) : null}
        </div>

        {hasCoords ? (
          <div className="overflow-hidden rounded-2xl border border-[var(--store-border)]">
            <CraftLocation
              tier="enterprise"
              locale="id"
              mapHeight={210}
              zoom={15}
              showAutoInputs={false}
              initialCoords={{ lat: latNum, lng: lngNum }}
              initialAddress={activeOutlet?.address ?? ""}
              initialCity={activeOutlet?.city ?? ""}
              enableFullscreen
              enableDarkTiles
              enableGeofencing={false}
              enableTravelRouting={false}
              enableNearbyRadar={false}
              enableMapExport={false}
              enableMultiLocation={false}
              enableGeoSpatialImportExport={false}
              enableRoutePlanner={false}
              enableLiveTracking={false}
              enableRideDispatch={false}
              enableSavedPlaces={false}
              enableHeatmap={false}
              enableLiveTraffic={false}
              enableWeatherAqi={false}
              onLocationSelected={() => {}}
            />
          </div>
        ) : null}

        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--store-ink-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--store-brand)]" aria-hidden="true" />
            Jadwal Operasional ({storefront.timezone})
          </p>
          <dl className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
            {schedule.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between border-b border-[var(--store-border)]/70 py-1.5"
              >
                <dt className="text-[var(--store-ink-muted)]">{row.label}</dt>
                <dd className="font-mono font-semibold tabular-nums text-[var(--store-ink)]">
                  {row.text}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {zones.length > 0 ? (
          <div className="space-y-2 pt-1">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--store-ink-muted)]">
              <Truck className="h-3.5 w-3.5 text-[var(--store-brand)]" aria-hidden="true" />
              Area &amp; Tarif Pengantaran
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {zones.map((z) => (
                <div
                  key={z.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 py-2 text-xs"
                >
                  <span className="font-medium text-[var(--store-ink)]">{z.name}</span>
                  <span className="font-mono font-bold tabular-nums text-[var(--store-brand)]">
                    {formatIdr(z.flat_fee)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {hasCoords ? (
          <a
            href={`https://www.google.com/maps?q=${latNum},${lngNum}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--store-border)] bg-[var(--store-canvas)] px-4 text-xs font-semibold text-[var(--store-ink)] transition hover:border-[var(--store-brand)]"
          >
            Petunjuk Arah Google Maps
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : null}
      </div>
    </section>
  );
}
