"use client";

import { useMemo, useState } from "react";
import { CraftReservationCountdown } from "@craftelist/ui";
import { CraftFileUploadZone, CraftMediaProvider } from "@craftelist/ui/media";
import { ActionButton, MoneyText, SurfaceCard } from "@craftelist/ui/primitives";
import {
  requestGuestProofUploadUrl,
  submitGuestPaymentProof,
  uploadFileToPresignedUrl,
  type PublicOrderStatus,
  type PublicPaymentMethod,
} from "@/lib/storefront-api";

interface GuestPaymentInstructionsProps {
  slug: string;
  order: PublicOrderStatus;
  token: string;
  paymentMethods: PublicPaymentMethod[];
  onSubmitted: (updated: PublicOrderStatus) => void;
}

export function GuestPaymentInstructions({
  slug,
  order,
  token,
  paymentMethods,
  onSubmitted,
}: GuestPaymentInstructionsProps) {
  const manualMethods = paymentMethods.filter((pm) => pm.requires_manual_verification);
  const availableMethods = manualMethods.length > 0 ? manualMethods : paymentMethods;
  const [selectedPmId, setSelectedPmId] = useState(availableMethods[0]?.id ?? "");
  const [amount, setAmount] = useState(order.balance_due || order.total_amount);
  const [uploadedAssetId, setUploadedAssetId] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const selectedPm = availableMethods.find((p) => p.id === selectedPmId);
  const canPay = !["COMPLETED", "VOIDED", "REFUNDED", "EXPIRED"].includes(order.status);

  const cavadiaConfig = useMemo(
    () => ({
      locale: "id",
      maxFileSizeMB: 5,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
      autoConvertToWebP: false,
      customLocales: {
        id: {
          dropzoneTitle: "Seret bukti bayar ke sini atau klik untuk memilih",
          dropzoneSubtitle: "Format JPG, PNG, WebP, atau PDF.",
          browseFiles: "Pilih Bukti Bayar",
          uploading: "Mengunggah bukti bayar...",
          uploadSuccess: "Bukti bayar siap dikirim.",
          uploadFailed: "Gagal mengunggah bukti bayar. Coba lagi.",
        },
      },
      customUpload: async (file: File) => {
        const upRes = await requestGuestProofUploadUrl(slug, order.order_no, {
          tracking_token: token,
          mime_type: file.type || "image/jpeg",
          size_bytes: file.size,
        });
        await uploadFileToPresignedUrl(upRes.data.upload_url, file);
        return {
          success: true,
          item: {
            id: upRes.data.asset_id,
            url: upRes.data.object_key || upRes.data.asset_id,
            title: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
          },
        };
      },
    }),
    [slug, order.order_no, token],
  );

  const handleCopy = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    setMsg(`${label} disalin.`);
    setTimeout(() => setMsg(null), 2000);
  };

  const handleUploadAndSubmit = async () => {
    if (!selectedPmId || !uploadedAssetId) {
      setErr("Pilih metode pembayaran dan unggah bukti transfer terlebih dahulu.");
      return;
    }
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const submitRes = await submitGuestPaymentProof(slug, order.order_no, {
        tracking_token: token,
        payment_method_id: selectedPmId,
        amount,
        proof_asset_id: uploadedAssetId,
      });
      setMsg("Bukti pembayaran terkirim dan menunggu verifikasi toko.");
      setUploadedAssetId(null);
      setUploadedName(null);
      onSubmitted(submitRes.data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal mengirim bukti pembayaran.");
    } finally {
      setBusy(false);
    }
  };

  if (!canPay) return null;

  return (
    <SurfaceCard className="space-y-4 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">Instruksi Pembayaran</p>
        {order.reservation_expires_at ? (
          <CraftReservationCountdown expiresAt={order.reservation_expires_at} />
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {availableMethods.map((pm) => (
          <button
            key={pm.id}
            type="button"
            onClick={() => setSelectedPmId(pm.id)}
            className={`min-h-11 rounded-lg border px-3 text-xs font-semibold ${
              selectedPmId === pm.id
                ? "border-[var(--accent)] bg-[var(--accent)]/10"
                : "border-[var(--border-subtle)]"
            }`}
          >
            {pm.name}
          </button>
        ))}
      </div>

      {selectedPm?.static_qris_public_url ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedPm.static_qris_public_url}
            alt="QRIS Statis Toko"
            className="mx-auto h-48 w-48 object-contain"
          />
          <p className="mt-2 text-xs text-slate-600">Scan QRIS statis resmi toko</p>
        </div>
      ) : null}

      {selectedPm?.account_number ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] p-3">
          <div>
            <p className="text-xs text-[var(--text-muted)]">{selectedPm.account_holder ?? selectedPm.name}</p>
            <p className="font-mono text-base font-bold">{selectedPm.account_number}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(selectedPm.account_number ?? "", "Nomor rekening")}
            className="min-h-10 rounded-lg border border-[var(--border-subtle)] px-3 text-xs font-semibold"
          >
            Salin
          </button>
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>Sisa tagihan</span>
          <MoneyText value={order.balance_due} className="font-semibold tabular-nums" />
        </div>
        <input
          type="text"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Nominal transfer / DP"
          className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3"
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-[var(--text-muted)]">
          Unggah Bukti Bayar
        </p>
        <CraftMediaProvider config={cavadiaConfig}>
          <CraftFileUploadZone
            multiple={false}
            maxFileSizeMB={5}
            allowedMimeTypes={["image/jpeg", "image/png", "image/webp", "application/pdf"]}
            onSuccess={(item) => {
              setErr(null);
              setUploadedAssetId(item.id);
              setUploadedName(item.title ?? "Bukti pembayaran");
            }}
            onError={(message) => setErr(message)}
          />
        </CraftMediaProvider>
        {uploadedName ? (
          <p className="text-xs font-medium text-emerald-600">
            Siap dikirim: {uploadedName}
          </p>
        ) : null}
      </div>

      {err ? <p className="text-xs font-medium text-rose-600">{err}</p> : null}
      {msg ? <p className="text-xs font-medium text-emerald-600">{msg}</p> : null}

      <ActionButton
        type="button"
        disabled={busy || !uploadedAssetId}
        onClick={() => void handleUploadAndSubmit()}
        className="min-h-12 w-full"
      >
        {busy ? "Mengirim..." : "Kirim Bukti Pembayaran"}
      </ActionButton>
    </SurfaceCard>
  );
}
