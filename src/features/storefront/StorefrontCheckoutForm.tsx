"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Calendar,
  EmptyState,
  ErrorState,
  MapPin,
  ShieldCheck,
  SkeletonBlock,
  STOREFRONT_THEME_COOKIE_NAME,
  ThemeToggle,
  Truck,
} from "@craftelist/ui/primitives";
import {
  addScale4,
  computeCheckoutPreviewExact,
  formatIdrFromScale4,
  mulScale4Int,
  parseScale4,
} from "@/lib/money";
import {
  createPublicOrder,
  fetchPublicPoSlots,
  fetchPublicPromotions,
  fetchPublicStorefront,
  makeIdemKey,
  type PoSlotDay,
  type PublicPromotion,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { StorefrontThemeProvider } from "@/providers/StorefrontThemeProvider";
import { useStorefrontCartStore } from "@/stores/cart-store";
import { useRecentOrdersStore } from "@/stores/recent-orders-store";
import { CheckoutSummarySidebar } from "./checkout/CheckoutSummarySidebar";

interface StorefrontCheckoutFormProps {
  slug: string;
  basePath: string;
}

export function StorefrontCheckoutForm({ slug, basePath }: StorefrontCheckoutFormProps) {
  const router = useRouter();
  const items = useStorefrontCartStore((s) => s.items);
  const outletId = useStorefrontCartStore((s) => s.outletId);
  const promoCode = useStorefrontCartStore((s) => s.promoCode);
  const setPromoCode = useStorefrontCartStore((s) => s.setPromoCode);
  const clear = useStorefrontCartStore((s) => s.clear);
  const saveRecentOrder = useRecentOrdersStore((s) => s.saveOrder);

  const [storefront, setStorefront] = useState<PublicStorefront | null>(null);
  const [promos, setPromos] = useState<PublicPromotion[]>([]);
  const [poSlots, setPoSlots] = useState<PoSlotDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [orderType, setOrderType] = useState<"WALK_IN" | "PRE_ORDER">("PRE_ORDER");
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [pickupDate, setPickupDate] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [manualPromo, setManualPromo] = useState(promoCode ?? "");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const sfRes = await fetchPublicStorefront(slug);
      setStorefront(sfRes.data);
      const oid =
        outletId ||
        sfRes.data.outlets.find((o) => o.is_open)?.outlet_id ||
        sfRes.data.outlets[0]?.outlet_id ||
        "";
      const zone = sfRes.data.delivery_zones.find((z) => z.outlet_id === oid);
      if (zone) setZoneId(zone.id);
      if (oid) {
        const [promoRes, slotRes] = await Promise.allSettled([
          fetchPublicPromotions(slug, oid),
          fetchPublicPoSlots(slug, oid, 14),
        ]);
        if (promoRes.status === "fulfilled") setPromos(promoRes.value.data);
        if (slotRes.status === "fulfilled") {
          setPoSlots(slotRes.value.data);
          const firstOpen = slotRes.value.data.find(
            (d) => d.status === "AVAILABLE" || d.status === "UNLIMITED",
          );
          if (firstOpen) setPickupDate((prev) => prev || firstOpen.date);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat data checkout.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, outletId]);

  const activeOutlet = useMemo(
    () =>
      storefront?.outlets.find((o) => o.outlet_id === outletId) ??
      storefront?.outlets.find((o) => o.is_open) ??
      storefront?.outlets[0] ??
      null,
    [storefront, outletId],
  );
  const outletZones = useMemo(
    () => storefront?.delivery_zones.filter((z) => z.outlet_id === activeOutlet?.outlet_id) ?? [],
    [storefront, activeOutlet],
  );
  const selectedZone = outletZones.find((z) => z.id === zoneId) ?? null;

  const subtotalScale4 = useMemo(
    () =>
      items.reduce(
        (sum, it) =>
          sum +
          mulScale4Int(
            addScale4(parseScale4(it.unitPrice), parseScale4(it.modifierDelta)),
            it.quantity,
          ),
        0n,
      ),
    [items],
  );
  const totalQty = items.reduce((s, it) => s + it.quantity, 0);
  const matchedPromo = useMemo(() => {
    const code = manualPromo.trim().toUpperCase();
    return code ? promos.find((p) => p.code.toUpperCase() === code) ?? null : null;
  }, [manualPromo, promos]);

  const preview = computeCheckoutPreviewExact({
    subtotal: subtotalScale4,
    deliveryFee: fulfillment === "DELIVERY" && selectedZone ? parseScale4(selectedZone.flat_fee) : 0n,
    totalQty,
    promo: matchedPromo,
    taxEnabled: Boolean(storefront?.tax_enabled),
    taxRatePct: storefront?.tax_rate_pct ?? "0",
    serviceChargePct: storefront?.service_charge_pct ?? "0",
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeOutlet || items.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitErr("Lengkapi nama pemesan dan nomor WhatsApp aktif.");
      return;
    }
    if (orderType === "PRE_ORDER" && !pickupDate) {
      setSubmitErr("Pilih tanggal pengambilan atau pengiriman Pre-Order.");
      return;
    }
    if (fulfillment === "DELIVERY" && (!zoneId || !address.trim())) {
      setSubmitErr("Pilih zona antar dan tuliskan alamat pengiriman lengkap.");
      return;
    }
    if (!privacyConsent) {
      setSubmitErr("Centang persetujuan penyimpanan data pesanan untuk melanjutkan.");
      return;
    }

    setSubmitting(true);
    setSubmitErr(null);
    try {
      const created = await createPublicOrder(
        slug,
        {
          outlet_id: activeOutlet.outlet_id,
          order_type: orderType,
          fulfillment_type: fulfillment,
          pickup_date: orderType === "PRE_ORDER" ? pickupDate : undefined,
          delivery_zone_id: fulfillment === "DELIVERY" ? zoneId : undefined,
          delivery_address: fulfillment === "DELIVERY" ? address.trim() : undefined,
          notes: notes.trim() || undefined,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          promo_code: manualPromo.trim() ? manualPromo.trim().toUpperCase() : undefined,
          privacy_consent_accepted: true,
          items: items.map((it) => ({
            product_variant_id: it.variantId,
            qty: String(it.quantity),
            modifier_ids: it.modifierIds,
            notes: it.notes,
          })),
        },
        makeIdemKey("sf-ord"),
      );
      saveRecentOrder(slug, {
        orderNo: created.data.order_no,
        trackingToken: created.data.tracking_token,
        totalAmount: created.data.total_amount,
        createdAt: new Date().toISOString(),
        outletName: activeOutlet.outlet_name,
      });
      clear();
      router.push(
        `${basePath}/orders/${encodeURIComponent(created.data.order_no)}?token=${encodeURIComponent(created.data.tracking_token)}`,
      );
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : "Gagal membuat pesanan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <SkeletonBlock className="h-14 rounded-2xl" />
        <SkeletonBlock className="h-96 rounded-3xl" />
      </main>
    );
  }
  if (error || !storefront) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <ErrorState message={error ?? "Toko tidak ditemukan."} onRetry={() => void loadData()} />
      </main>
    );
  }

  return (
    <StorefrontThemeProvider
      brandPrimaryColor={storefront.brand_primary_color}
      displayFontKey={storefront.display_font_key}
    >
      <header className="sticky top-0 z-20 border-b border-[var(--store-border)] bg-[var(--store-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href={basePath || "/"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--store-ink)] hover:text-[var(--store-brand)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Menu
          </Link>
          <p className="truncate font-display-store text-sm font-semibold">
            {storefront.business_name}
          </p>
          <ThemeToggle cookieName={STOREFRONT_THEME_COOKIE_NAME} />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {items.length === 0 ? (
          <div className="mx-auto max-w-md space-y-4 py-12 text-center">
            <EmptyState
              title="Keranjang Anda masih kosong"
              description="Tambahkan roti, pastry, atau cake dari menu terlebih dahulu sebelum melakukan checkout."
            />
            <Link
              href={basePath || "/"}
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--store-brand)] px-6 text-sm font-semibold text-[var(--store-brand-fg)]"
            >
              Lihat Menu
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-5">
              <div className="space-y-1">
                <h1 className="font-display-store text-3xl font-semibold">Selesaikan Pesanan</h1>
                <p className="text-xs text-[var(--store-ink-muted)]">
                  Cabang pemenuhan: <strong>{activeOutlet?.outlet_name}</strong> · Tanpa perlu membuat akun.
                </p>
              </div>

              <section className="space-y-4 rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] p-5 shadow-sm">
                <h2 className="font-display-store text-lg font-semibold">1. Tipe Pesanan &amp; Jadwal</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {(["PRE_ORDER", "WALK_IN"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setOrderType(t)}
                      className={`min-h-12 cursor-pointer rounded-2xl border px-3 text-xs font-semibold transition ${
                        orderType === t
                          ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10 text-[var(--store-ink)]"
                          : "border-[var(--store-border)] bg-[var(--store-canvas)]/60 text-[var(--store-ink-muted)]"
                      }`}
                    >
                      {t === "PRE_ORDER" ? "Pre-Order Terjadwal" : "Pesan Hari Ini (Ready)"}
                    </button>
                  ))}
                </div>

                {orderType === "PRE_ORDER" ? (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--store-ink)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--store-brand)]" aria-hidden="true" />
                      Pilih Tanggal Ambil / Kirim
                    </p>
                    {poSlots.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {poSlots.slice(0, 9).map((slot) => {
                          const disabled = slot.status !== "AVAILABLE" && slot.status !== "UNLIMITED";
                          const selected = pickupDate === slot.date;
                          const label = new Date(`${slot.date}T00:00:00`).toLocaleDateString("id-ID", {
                            weekday: "short",
                            day: "2-digit",
                            month: "short",
                          });
                          return (
                            <button
                              key={slot.date}
                              type="button"
                              disabled={disabled}
                              onClick={() => setPickupDate(slot.date)}
                              className={`cursor-pointer rounded-2xl border px-3 py-2.5 text-left text-xs transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                selected
                                  ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10"
                                  : "border-[var(--store-border)] bg-[var(--store-canvas)]/60 hover:border-[var(--store-brand)]/50"
                              }`}
                            >
                              <p className="font-semibold text-[var(--store-ink)]">{label}</p>
                              <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[var(--store-ink-muted)]">
                                {slot.status === "UNLIMITED"
                                  ? "Tersedia (∞)"
                                  : slot.status === "AVAILABLE"
                                    ? `Sisa ${slot.quota_remaining} slot`
                                    : slot.status === "CLOSED"
                                      ? slot.holiday_name
                                        ? `Libur: ${slot.holiday_name}`
                                        : "Tutup (Libur)"
                                      : slot.status === "CUTOFF_PASSED"
                                        ? "Batas lewat"
                                        : "Penuh"}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        type="date"
                        required
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 text-sm"
                      />
                    )}
                  </div>
                ) : null}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setFulfillment("PICKUP")}
                    className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold ${
                      fulfillment === "PICKUP"
                        ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10"
                        : "border-[var(--store-border)] bg-[var(--store-canvas)]/60 text-[var(--store-ink-muted)]"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    Ambil di Toko
                  </button>
                  <button
                    type="button"
                    disabled={outletZones.length === 0}
                    onClick={() => setFulfillment("DELIVERY")}
                    className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
                      fulfillment === "DELIVERY"
                        ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10"
                        : "border-[var(--store-border)] bg-[var(--store-canvas)]/60 text-[var(--store-ink-muted)]"
                    }`}
                  >
                    <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                    Antar Kurir
                  </button>
                </div>

                {fulfillment === "DELIVERY" ? (
                  <div className="space-y-3 pt-1">
                    <select
                      required
                      value={zoneId}
                      onChange={(e) => setZoneId(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 text-xs font-semibold"
                    >
                      <option value="">Pilih area pengiriman...</option>
                      {outletZones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} (+{formatIdrFromScale4(parseScale4(z.flat_fee))})
                        </option>
                      ))}
                    </select>
                    <textarea
                      required
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Alamat lengkap, nomor rumah, dan patokan untuk kurir..."
                      className="w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 py-2.5 text-xs"
                    />
                  </div>
                ) : null}
              </section>

              <section className="space-y-4 rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] p-5 shadow-sm">
                <h2 className="font-display-store text-lg font-semibold">2. Data Penerima</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Nama Pemesan *</span>
                    <input
                      required
                      maxLength={120}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Contoh: Rina Sari"
                      className="min-h-11 w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 text-sm font-normal"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold">
                    <span>Nomor WhatsApp *</span>
                    <input
                      required
                      type="tel"
                      maxLength={24}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0812..."
                      className="min-h-11 w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 font-mono text-sm font-normal tabular-nums"
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-xs font-semibold">
                  <span>Catatan Tambahan (Opsional)</span>
                  <input
                    maxLength={250}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Contoh: Sertakan kartu ucapan ulang tahun."
                    className="min-h-11 w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 text-xs font-normal"
                  />
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--store-border)] bg-[var(--store-canvas)]/70 p-3.5 text-xs leading-relaxed">
                  <input
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(e) => setPrivacyConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--store-brand)]"
                  />
                  <span className="text-[var(--store-ink-muted)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--store-ink)]">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                      Persetujuan Data Pesanan:
                    </span>{" "}
                    Saya menyetujui {storefront.business_name} menyimpan nama dan nomor WhatsApp saya hanya untuk memproses dan menginformasikan pesanan ini (tanpa spam promosi).
                  </span>
                </label>
              </section>
            </div>

            <CheckoutSummarySidebar
              items={items}
              promoInput={manualPromo}
              preview={preview}
              submitting={submitting}
              submitErr={submitErr}
              onPromoChange={(val) => {
                setManualPromo(val);
                setPromoCode(val || null);
              }}
            />
          </form>
        )}
      </main>
    </StorefrontThemeProvider>
  );
}
