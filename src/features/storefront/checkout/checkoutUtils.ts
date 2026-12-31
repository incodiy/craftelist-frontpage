import { formatIdrFromScale4, parseScale4 } from "../../../lib/money";
import type { PublicPromotion } from "../../../lib/storefront-api";
import type { CartItem } from "../../../stores/cart-store";

export interface PromoFeedback {
  valid: boolean;
  message: string;
}

export interface PromoFeedbackInput {
  promoInput: string;
  matchedPromo: PublicPromotion | null;
  subtotalScale4: bigint;
  items: CartItem[];
  totalQty: number;
}

/**
 * Pure client-side preview validation for checkout promo codes.
 * Final authoritative redemption always occurs on the backend API.
 */
export function evaluateCheckoutPromoFeedback({
  promoInput,
  matchedPromo,
  subtotalScale4,
  items,
  totalQty,
}: PromoFeedbackInput): PromoFeedback | null {
  const code = promoInput.trim().toUpperCase();
  if (!code) return null;
  if (!matchedPromo) {
    return { valid: false, message: `Kode "${code}" tidak ditemukan atau tidak aktif di cabang ini.` };
  }
  const minOrd = parseScale4(matchedPromo.min_order_amount);
  if (subtotalScale4 < minOrd) {
    return {
      valid: false,
      message: `Kurang ${formatIdrFromScale4(minOrd - subtotalScale4)} untuk min. belanja ${formatIdrFromScale4(minOrd)}.`,
    };
  }
  if (matchedPromo.promo_type === "BUNDLE") {
    const reqItems = matchedPromo.bundle_items ?? [];
    if (reqItems.length > 0) {
      const missing = reqItems.find((bi) => {
        const have = items
          .filter((it) => it.variantId === bi.product_variant_id)
          .reduce((sum, it) => sum + it.quantity, 0);
        return have < Number(bi.required_qty);
      });
      if (missing) {
        return {
          valid: false,
          message: `Tambahkan minimal ${Number(missing.required_qty)}× ${missing.product_name} untuk paket ini.`,
        };
      }
    } else {
      const minQty = Math.max(2, matchedPromo.bundle_min_qty ?? 2);
      if (totalQty < minQty) {
        return { valid: false, message: `Promo bundling membutuhkan minimal ${minQty} item.` };
      }
    }
  }
  return { valid: true, message: `Voucher ${matchedPromo.code} siap diterapkan.` };
}

export interface CheckoutValidationInput {
  customerName: string;
  customerPhone: string;
  orderType: "WALK_IN" | "PRE_ORDER";
  pickupDate: string;
  fulfillment: "PICKUP" | "DELIVERY";
  zoneId: string;
  address: string;
  privacyConsent: boolean;
}

/** Validate required checkout fields before invoking the public order API. */
export function validateCheckoutSubmission(input: CheckoutValidationInput): string | null {
  if (!input.customerName.trim() || !input.customerPhone.trim()) {
    return "Lengkapi nama pemesan dan nomor WhatsApp aktif.";
  }
  if (input.orderType === "PRE_ORDER" && !input.pickupDate) {
    return "Pilih tanggal pengambilan atau pengiriman Pre-Order.";
  }
  if (input.fulfillment === "DELIVERY" && (!input.zoneId || !input.address.trim())) {
    return "Pilih zona antar dan tuliskan alamat pengiriman lengkap.";
  }
  if (!input.privacyConsent) {
    return "Centang persetujuan penyimpanan data pesanan untuk melanjutkan.";
  }
  return null;
}
