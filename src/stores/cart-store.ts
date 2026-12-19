import { create } from "zustand";

export interface CartItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: string;
}

export interface StorefrontCartState {
  tenantSlug: string | null;
  outletId: string | null;
  items: CartItem[];
  switchScope: (tenantSlug: string, outletId: string) => void;
  addItem: (tenantSlug: string, outletId: string, item: CartItem) => void;
  clear: () => void;
}

/**
 * Single-Outlet Cart Guard (SP-12): switching tenant or outlet clears prior items.
 */
export const useStorefrontCartStore = create<StorefrontCartState>((set, get) => ({
  tenantSlug: null,
  outletId: null,
  items: [],
  switchScope: (tenantSlug, outletId) => {
    const state = get();
    if (state.tenantSlug !== tenantSlug || state.outletId !== outletId) {
      set({ tenantSlug, outletId, items: [] });
    }
  },
  addItem: (tenantSlug, outletId, item) => {
    const state = get();
    const sameScope = state.tenantSlug === tenantSlug && state.outletId === outletId;
    const baseItems = sameScope ? state.items : [];
    set({ tenantSlug, outletId, items: [...baseItems, item] });
  },
  clear: () => set({ tenantSlug: null, outletId: null, items: [] }),
}));
