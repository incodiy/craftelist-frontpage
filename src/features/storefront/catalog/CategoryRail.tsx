"use client";

import { Calendar, Flame, Search, Zap } from "@craftelist/ui/primitives";

export interface CategoryOption {
  id: string;
  name: string;
}

export interface CategoryRailProps {
  categories: CategoryOption[];
  activeCategoryId: string;
  fulfillment: "" | "READY" | "PO";
  onlyBestSeller: boolean;
  search: string;
  sort: string;
  onCategoryChange: (id: string) => void;
  onFulfillmentChange: (val: "" | "READY" | "PO") => void;
  onToggleBestSeller: () => void;
  onSearchChange: (val: string) => void;
  onSortChange: (val: string) => void;
}

export function CategoryRail({
  categories,
  activeCategoryId,
  fulfillment,
  onlyBestSeller,
  search,
  sort,
  onCategoryChange,
  onFulfillmentChange,
  onToggleBestSeller,
  onSearchChange,
  onSortChange,
}: CategoryRailProps) {
  const tabCls = (active: boolean) =>
    `inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-1 py-2.5 text-xs font-semibold tracking-wide transition ${
      active
        ? "border-[var(--store-brand)] text-[var(--store-ink)]"
        : "border-transparent text-[var(--store-ink-muted)] hover:border-[var(--store-border)] hover:text-[var(--store-ink)]"
    }`;

  return (
    <div className="border-b border-[var(--store-border)] bg-[var(--store-canvas)]/95 pt-2 backdrop-blur-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex items-center gap-5 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              onCategoryChange("");
              onFulfillmentChange("");
            }}
            className={tabCls(activeCategoryId === "" && fulfillment === "" && !onlyBestSeller)}
          >
            Semua
          </button>
          <button type="button" onClick={onToggleBestSeller} className={tabCls(onlyBestSeller)}>
            <Flame className="h-3.5 w-3.5 text-[var(--store-brand)]" aria-hidden="true" />
            Terlaris
          </button>
          <button
            type="button"
            onClick={() => onFulfillmentChange(fulfillment === "READY" ? "" : "READY")}
            className={tabCls(fulfillment === "READY")}
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            Ready
          </button>
          <button
            type="button"
            onClick={() => onFulfillmentChange(fulfillment === "PO" ? "" : "PO")}
            className={tabCls(fulfillment === "PO")}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Pre-Order
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(activeCategoryId === cat.id ? "" : cat.id)}
              className={tabCls(activeCategoryId === cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2 pb-2">
          <div className="relative flex-1 sm:w-52 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--store-ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari menu..."
              className="min-h-9 w-full rounded-full border border-[var(--store-border)] bg-[var(--store-surface)] pl-8 pr-3 text-xs text-[var(--store-ink)] placeholder:text-[var(--store-ink-muted)] focus:border-[var(--store-brand)] focus:outline-none"
            />
          </div>
          <select
            aria-label="Urutkan menu"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            className="min-h-9 cursor-pointer rounded-full border border-[var(--store-border)] bg-[var(--store-surface)] px-3 text-xs font-semibold text-[var(--store-ink)] focus:border-[var(--store-brand)] focus:outline-none"
          >
            <option value="featured">Pilihan</option>
            <option value="price_asc">Termurah</option>
            <option value="price_desc">Termahal</option>
            <option value="prep_asc">Tercepat</option>
            <option value="name_asc">A–Z</option>
          </select>
        </div>
      </div>
    </div>
  );
}
