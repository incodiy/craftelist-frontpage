"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  MapPin,
  normalizeHexColor,
  pickContrastTextColor,
} from "@craftelist/ui/primitives";
import { formatLiveHoursBadge } from "../../lib/hours";
import type { DirectoryOutlet } from "../../lib/storefront-api";

export interface GroupedBrand {
  slug: string;
  name: string;
  tagline: string | null;
  brandColor: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  productsCount: number;
  cities: string[];
  minDistanceKm: number | null;
  anyOpen: boolean;
  liveLabel: string;
  outlets: DirectoryOutlet[];
}

export function groupDirectoryByBrand(rows: DirectoryOutlet[]): GroupedBrand[] {
  const map = new Map<string, GroupedBrand>();
  for (const r of rows) {
    const live = formatLiveHoursBadge(r.operating_hours_json, "Asia/Jakarta", r.is_open);
    const dist = r.distance_km ? Number(r.distance_km) : NaN;
    const existing = map.get(r.tenant_slug);
    if (!existing) {
      map.set(r.tenant_slug, {
        slug: r.tenant_slug,
        name: r.tenant_name,
        tagline: r.tagline ?? null,
        brandColor: normalizeHexColor(r.brand_primary_color, "#A95335"),
        logoUrl: r.logo_public_url ?? null,
        bannerUrl: r.banner_public_url ?? null,
        productsCount: r.published_products_count,
        cities: r.city ? [r.city] : [],
        minDistanceKm: Number.isFinite(dist) ? dist : null,
        anyOpen: live.openNow,
        liveLabel: live.label,
        outlets: [r],
      });
      continue;
    }
    existing.outlets.push(r);
    if (r.city && !existing.cities.includes(r.city)) existing.cities.push(r.city);
    if (live.openNow && !existing.anyOpen) {
      existing.anyOpen = true;
      existing.liveLabel = live.label;
    }
    if (Number.isFinite(dist) && (existing.minDistanceKm === null || dist < existing.minDistanceKm)) {
      existing.minDistanceKm = dist;
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.bannerUrl && !b.bannerUrl) return -1;
    if (!a.bannerUrl && b.bannerUrl) return 1;
    return b.productsCount - a.productsCount;
  });
}

export function SpotlightBrandCard({ brand }: { brand: GroupedBrand }) {
  const fg = pickContrastTextColor(brand.brandColor);
  return (
    <Link
      href={`/s/${brand.slug}`}
      className="group grid overflow-hidden rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] shadow-sm transition hover:shadow-lg lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#2A201A] lg:aspect-auto lg:min-h-[380px]">
        {brand.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={brand.bannerUrl}
            alt={brand.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ backgroundColor: brand.brandColor }}
          >
            <span className="font-display-store text-4xl text-white">{brand.name}</span>
          </div>
        )}
        <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              brand.anyOpen ? "bg-emerald-400" : "bg-amber-300"
            }`}
          />
          {brand.liveLabel}
        </span>
      </div>

      <div className="flex flex-col justify-between gap-6 p-7 sm:p-10">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {brand.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={brand.logoUrl}
                alt={`Logo ${brand.name}`}
                className="h-12 w-12 rounded-2xl border border-[var(--store-border)] object-cover"
              />
            ) : (
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl font-bold"
                style={{ backgroundColor: brand.brandColor, color: fg }}
              >
                {brand.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--store-brand)]">
              Sorotan Utama
            </span>
          </div>
          <h3 className="font-display-store text-3xl font-semibold leading-tight sm:text-4xl">
            {brand.name}
          </h3>
          {brand.tagline ? (
            <p className="text-sm leading-relaxed text-[var(--store-ink-muted)] sm:text-base">
              {brand.tagline}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 pt-1">
            {brand.outlets.map((o) => (
              <span
                key={o.id}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 py-1 text-[11px] font-medium text-[var(--store-ink)]"
              >
                <MapPin className="h-3 w-3 text-[var(--store-brand)]" aria-hidden="true" />
                {o.outlet_name}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--store-border)] pt-5">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-[var(--store-ink-muted)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {brand.productsCount} menu aktif · {brand.cities.join(", ")}
          </span>
          <span
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition group-hover:brightness-110"
            style={{ backgroundColor: brand.brandColor, color: fg }}
          >
            Kunjungi Toko
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function BrandCardItem({ brand }: { brand: GroupedBrand }) {
  const fg = pickContrastTextColor(brand.brandColor);
  return (
    <Link
      href={`/s/${brand.slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#2A201A]">
        {brand.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={brand.bannerUrl}
            alt={brand.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center font-display-store text-3xl text-white/90"
            style={{
              background: `linear-gradient(135deg, ${brand.brandColor} 0%, #241B15 100%)`,
            }}
          >
            {brand.name.slice(0, 2).toUpperCase()}
          </div>
        )}
        <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              brand.anyOpen ? "bg-emerald-400" : "bg-amber-300"
            }`}
          />
          {brand.liveLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="flex items-center gap-3">
          {brand.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={brand.logoUrl}
              alt={`Logo ${brand.name}`}
              className="h-10 w-10 rounded-xl border border-[var(--store-border)] object-cover"
            />
          ) : (
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xs font-bold"
              style={{ backgroundColor: brand.brandColor, color: fg }}
            >
              {brand.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h3 className="font-display-store text-xl font-semibold leading-tight">{brand.name}</h3>
            <p className="text-[11px] text-[var(--store-ink-muted)]">
              {brand.outlets.length} cabang · {brand.cities.join(", ")}
            </p>
          </div>
        </div>
        {brand.tagline ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--store-ink-muted)]">
            {brand.tagline}
          </p>
        ) : null}
        <div className="mt-auto flex items-center justify-between border-t border-[var(--store-border)] pt-4 text-xs">
          <span className="font-mono text-[11px] tabular-nums text-[var(--store-ink-muted)]">
            {brand.productsCount} menu
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--store-brand)]">
            Masuk ke Toko
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
