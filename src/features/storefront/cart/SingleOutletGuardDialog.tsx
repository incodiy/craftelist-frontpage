"use client";

import { AlertTriangle, X } from "@craftelist/ui/primitives";

interface SingleOutletGuardDialogProps {
  open: boolean;
  currentOutletName: string;
  targetOutletName: string;
  itemCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Replaces native `window.confirm()` when switching outlets with active cart items (SP-12).
 */
export function SingleOutletGuardDialog({
  open,
  currentOutletName,
  targetOutletName,
  itemCount,
  onCancel,
  onConfirm,
}: SingleOutletGuardDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="outlet-guard-title"
    >
      <div className="w-full max-w-md space-y-4 rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="outlet-guard-title" className="font-display-store text-lg font-semibold">
                Ganti cabang pesanan?
              </h2>
              <p className="text-xs text-[var(--store-ink-muted)]">
                Satu keranjang hanya berlaku untuk satu cabang.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Batal ganti cabang"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--store-border)] text-[var(--store-ink-muted)] hover:text-[var(--store-ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[var(--store-ink-muted)]">
          Anda memiliki <strong className="font-mono text-[var(--store-ink)]">{itemCount} item</strong> dari{" "}
          <strong className="text-[var(--store-ink)]">{currentOutletName}</strong>. Berpindah ke{" "}
          <strong className="text-[var(--store-ink)]">{targetOutletName}</strong> akan mengosongkan keranjang saat ini agar stok dan jadwal ambil tetap akurat.
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 cursor-pointer rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-4 text-sm font-semibold text-[var(--store-ink)]"
          >
            Tetap di {currentOutletName}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 cursor-pointer rounded-xl bg-[var(--store-brand)] px-4 text-sm font-semibold text-[var(--store-brand-fg)] transition hover:brightness-110"
          >
            Kosongkan &amp; Pindah
          </button>
        </div>
      </div>
    </div>
  );
}
