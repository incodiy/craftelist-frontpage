"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  EmptyState,
  ErrorState,
  Navigation,
  Search,
  SkeletonBlock,
  STOREFRONT_THEME_COOKIE_NAME,
  Store,
  ThemeToggle,
} from "@craftelist/ui/primitives";
import {
  fetchPublicDirectoryOutlets,
  type DirectoryOutlet,
} from "@/lib/storefront-api";
import {
  BrandCardItem,
  groupDirectoryByBrand,
  SpotlightBrandCard,
} from "./DiscoveryBrandCards";

interface DiscoveryPortalProps {
  initialOutlets: DirectoryOutlet[];
}

export function DiscoveryPortal({ initialOutlets }: DiscoveryPortalProps) {
  const router = useRouter();
  const [outlets, setOutlets] = useState<DirectoryOutlet[]>(initialOutlets);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [coords, setCoords] = useState<{ lat: string; lng: string } | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(initialOutlets.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [storeCode, setStoreCode] = useState("");

  const loadDirectory = useCallback(
    async (opts: { q?: string; c?: string; lat?: string; lng?: string } = {}) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchPublicDirectoryOutlets({
          search: opts.q,
          city: opts.c,
          lat: opts.lat,
          lng: opts.lng,
          perPage: 24,
        });
        setOutlets(res.data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal memuat daftar toko bakery.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!search.trim() && !city.trim() && !coords && initialOutlets.length > 0) {
        setOutlets(initialOutlets);
        return;
      }
      void loadDirectory({
        q: search.trim() || undefined,
        c: city.trim() || undefined,
        lat: coords?.lat,
        lng: coords?.lng,
      });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search, city, coords, initialOutlets, loadDirectory]);

  const brands = useMemo(() => groupDirectoryByBrand(outlets), [outlets]);
  const spotlight = brands[0] ?? null;
  const secondaryBrands = brands.slice(1);
  const uniqueCities = useMemo(
    () => Array.from(new Set(outlets.map((o) => o.city).filter(Boolean))).sort(),
    [outlets],
  );
  const heroPhotos = useMemo(
    () =>
      brands
        .map((b) => ({ url: b.bannerUrl, name: b.name }))
        .filter((x): x is { url: string; name: string } => Boolean(x.url)),
    [brands],
  );

  const handleUseLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("Peramban Anda belum mendukung lokasi otomatis. Pilih kota secara manual.");
      return;
    }
    setGeoMessage("Mencari bakery terdekat...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        });
        setGeoMessage("Menampilkan toko terdekat dari lokasi Anda.");
      },
      () => setGeoMessage("Akses lokasi ditolak. Pilih kota atau ketik nama toko."),
      { timeout: 8000 },
    );
  };

  const handleGoStoreCode = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = storeCode.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (!cleaned) return;
    router.push(`/s/${cleaned}`);
  };

  return (
    <div className="min-h-screen bg-[var(--store-canvas)] text-[var(--store-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--store-border)]/80 bg-[var(--store-canvas)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--store-ink)] text-[var(--store-canvas)]">
              <Store className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display-store text-lg font-semibold tracking-tight">
              Craftelist
            </span>
          </Link>
          <div className="flex items-center gap-6">
            <a href="#direktori-toko" className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-[var(--store-ink-muted)] transition hover:text-[var(--store-brand)] sm:inline">
              Direktori
            </a>
            <a href="#buka-kode" className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-[var(--store-ink-muted)] transition hover:text-[var(--store-brand)] sm:inline">
              Kode Toko
            </a>
            <ThemeToggle cookieName={STOREFRONT_THEME_COOKIE_NAME} />
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-[var(--store-border)]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:py-16">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-3">
                <span className="h-px w-8 bg-[var(--store-brand)]" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--store-brand)]">
                  Kurasi Bakery Artisanal
                </span>
              </div>

              <h1 className="font-display-store text-4xl font-semibold leading-[1.06] tracking-tight sm:text-6xl">
                Hangat dari oven, langsung ke meja Anda.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[var(--store-ink-muted)] sm:text-base">
                Temukan toko roti, pastry, dan cake pilihan yang memanggang setiap pagi dalam batch kecil. Pesan langsung tanpa biaya komisi perantara.
              </p>

              <div className="flex max-w-xl flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--store-ink-muted)]" aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama toko, roti, atau kota..."
                    className="min-h-12 w-full rounded-full border border-[var(--store-border)] bg-[var(--store-surface)] pl-11 pr-4 text-sm text-[var(--store-ink)] placeholder:text-[var(--store-ink-muted)] shadow-xs focus:border-[var(--store-brand)] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--store-ink)] px-6 text-xs font-semibold uppercase tracking-wider text-[var(--store-surface)] transition hover:bg-[var(--store-brand)]"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  Terdekat
                </button>
              </div>

              {geoMessage ? (
                <p className="text-xs text-[var(--store-ink-muted)]">{geoMessage}</p>
              ) : null}

              {uniqueCities.length > 0 ? (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {["", ...uniqueCities].map((c) => {
                    const active = city === c;
                    return (
                      <button
                        key={c || "ALL"}
                        type="button"
                        onClick={() => setCity(c)}
                        className={`cursor-pointer border-b-2 px-1 py-1 text-xs font-semibold transition ${
                          active
                            ? "border-[var(--store-brand)] text-[var(--store-ink)]"
                            : "border-transparent text-[var(--store-ink-muted)] hover:text-[var(--store-ink)]"
                        }`}
                      >
                        {c || "Semua Kota"}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-full rounded-b-3xl border border-[var(--store-border)] bg-[#2A201A] shadow-xl">
                {heroPhotos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={heroPhotos[0].url}
                    alt={heroPhotos[0].name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#A95335] to-[#241B15] font-display-store text-4xl text-white/90">
                    Craftelist
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-6 text-white">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-200">
                    {brands.length} Brand Terverifikasi
                  </p>
                  <p className="mt-1 font-display-store text-2xl font-semibold">
                    {spotlight?.name ?? "Dapur Pilihan"}
                  </p>
                </div>
              </div>
              {heroPhotos[1] ? (
                <div className="hidden overflow-hidden rounded-2xl border-4 border-[var(--store-canvas)] bg-[var(--store-surface)] shadow-xl lg:absolute lg:-bottom-6 lg:-left-10 lg:block lg:h-36 lg:w-44">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroPhotos[1].url}
                    alt={heroPhotos[1].name}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <section className="border-b border-[var(--store-border)] bg-[var(--store-surface)]/70">
          <div className="mx-auto grid max-w-7xl divide-y divide-[var(--store-border)] px-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
            {[
              { num: "01", title: "Langsung dari Dapur", body: "Pesan ke cabang resmi toko dengan stok dan harga asli tanpa mark-up." },
              { num: "02", title: "Jadwal Pre-Order Presisi", body: "Pilih tanggal ambil atau kirim sesuai kuota produksi harian toko." },
              { num: "03", title: "Lacak Antrian Real-Time", body: "Pantau status panggangan dan nomor antrian langsung dari tautan pesanan." },
            ].map((item) => (
              <div key={item.num} className="space-y-1.5 py-6 sm:px-6 sm:first:pl-0 sm:last:pr-0">
                <span className="font-mono text-[11px] font-bold tracking-widest text-[var(--store-brand)]">
                  {item.num}
                </span>
                <h2 className="font-display-store text-lg font-semibold">{item.title}</h2>
                <p className="text-xs leading-relaxed text-[var(--store-ink-muted)]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="direktori-toko" className="mx-auto max-w-7xl space-y-10 px-5 py-14 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--store-border)] pb-5">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--store-brand)]">
                Etalase Pilihan
              </p>
              <h2 className="font-display-store text-3xl font-semibold sm:text-4xl">
                Toko Bakery Aktif
              </h2>
            </div>
            <p className="font-mono text-xs tabular-nums text-[var(--store-ink-muted)]">
              {brands.length} brand · {outlets.length} cabang
            </p>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              <SkeletonBlock className="h-80 rounded-3xl" />
              <SkeletonBlock className="h-80 rounded-3xl" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadDirectory({ q: search.trim() || undefined, c: city || undefined })} />
          ) : brands.length === 0 ? (
            <EmptyState
              title="Belum ada toko yang cocok"
              description="Coba kata kunci kota lain, atau kunjungi toko langsung menggunakan kode toko di bagian bawah."
            />
          ) : (
            <div className="space-y-8">
              {spotlight ? <SpotlightBrandCard brand={spotlight} /> : null}
              {secondaryBrands.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {secondaryBrands.map((brand) => (
                    <BrandCardItem key={brand.slug} brand={brand} />
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </section>
      </main>

      <footer id="buka-kode" className="bg-[#211914] text-[#F5EDE2]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300/90">
              Akses Langsung
            </p>
            <h2 className="font-display-store text-2xl font-semibold sm:text-3xl">
              Punya kode alamat toko langganan?
            </h2>
            <p className="max-w-lg text-xs leading-relaxed text-[#C9BBAE]">
              Masukkan nama pendek toko yang Anda terima dari kasir atau media sosial untuk langsung membuka katalog resmi mereka.
            </p>
          </div>
          <form onSubmit={handleGoStoreCode} className="flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={storeCode}
              onChange={(e) => setStoreCode(e.target.value)}
              placeholder="Contoh: oven-ibu"
              className="min-h-12 rounded-full border border-white/20 bg-white/10 px-5 text-sm text-white placeholder:text-white/50 focus:border-amber-300 focus:outline-none sm:w-60"
            />
            <button
              type="submit"
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#C97B55] px-6 text-xs font-semibold uppercase tracking-wider text-[#1B1410] transition hover:brightness-110"
            >
              Buka Toko
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-[11px] text-[#B8A89A]">
          Craftelist Bakery · Pesan langsung dari dapur artisanal tanpa biaya perantara.
        </div>
      </footer>
    </div>
  );
}
