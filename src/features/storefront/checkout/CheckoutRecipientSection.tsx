"use client";

import { ShieldCheck } from "@craftelist/ui/primitives";

interface CheckoutRecipientSectionProps {
  businessName: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  privacyConsent: boolean;
  onCustomerNameChange: (value: string) => void;
  onCustomerPhoneChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onPrivacyConsentChange: (checked: boolean) => void;
}

/**
 * Step 2 recipient details and explicit privacy consent block for guest checkout.
 */
export function CheckoutRecipientSection({
  businessName,
  customerName,
  customerPhone,
  notes,
  privacyConsent,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onNotesChange,
  onPrivacyConsentChange,
}: CheckoutRecipientSectionProps) {
  return (
    <section className="space-y-4 rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] p-5 shadow-sm">
      <h2 className="font-display-store text-lg font-semibold">2. Data Penerima</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-semibold">
          <span>Nama Pemesan *</span>
          <input
            required
            maxLength={120}
            value={customerName}
            onChange={(e) => onCustomerNameChange(e.target.value)}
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
            onChange={(e) => onCustomerPhoneChange(e.target.value)}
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
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Contoh: Sertakan kartu ucapan ulang tahun."
          className="min-h-11 w-full rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 text-xs font-normal"
        />
      </label>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--store-border)] bg-[var(--store-canvas)]/70 p-3.5 text-xs leading-relaxed">
        <input
          type="checkbox"
          checked={privacyConsent}
          onChange={(e) => onPrivacyConsentChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--store-brand)]"
        />
        <span className="text-[var(--store-ink-muted)]">
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--store-ink)]">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Persetujuan Data Pesanan:
          </span>{" "}
          Saya menyetujui {businessName} menyimpan nama dan nomor WhatsApp saya hanya untuk memproses dan menginformasikan pesanan ini (tanpa spam promosi).
        </span>
      </label>
    </section>
  );
}
