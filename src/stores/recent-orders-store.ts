import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface RecentGuestOrder {
  orderNo: string;
  trackingToken: string;
  totalAmount: string;
  createdAt: string;
  outletName?: string | null;
}

interface RecentOrdersState {
  bySlug: Record<string, RecentGuestOrder[]>;
  saveOrder: (slug: string, order: RecentGuestOrder) => void;
  getOrdersForSlug: (slug: string) => RecentGuestOrder[];
  removeOrder: (slug: string, orderNo: string) => void;
}

const MAX_ORDERS_PER_TENANT = 15;

/**
 * Remembers recent guest order tracking links per tenant slug on this device.
 * Strictly partitioned by `slug` so storefronts stay sterile from each other.
 */
export const useRecentOrdersStore = create<RecentOrdersState>()(
  persist(
    (set, get) => ({
      bySlug: {},
      saveOrder: (slug, order) => {
        const key = slug.trim().toLowerCase();
        const existing = get().bySlug[key] ?? [];
        const deduped = [order, ...existing.filter((o) => o.orderNo !== order.orderNo)].slice(
          0,
          MAX_ORDERS_PER_TENANT,
        );
        set({ bySlug: { ...get().bySlug, [key]: deduped } });
      },
      getOrdersForSlug: (slug) => get().bySlug[slug.trim().toLowerCase()] ?? [],
      removeOrder: (slug, orderNo) => {
        const key = slug.trim().toLowerCase();
        const next = (get().bySlug[key] ?? []).filter((o) => o.orderNo !== orderNo);
        set({ bySlug: { ...get().bySlug, [key]: next } });
      },
    }),
    {
      name: "craftelist_recent_orders_v1",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
      ),
    },
  ),
);
