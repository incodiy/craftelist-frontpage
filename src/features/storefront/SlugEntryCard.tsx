"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ActionButton, StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";

export function SlugEntryCard({ defaultSlug }: { defaultSlug?: string }) {
  const router = useRouter();
  const [slug, setSlug] = useState(defaultSlug ?? "");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = slug.trim().toLowerCase();
    if (!cleaned) return;
    router.push(`/s/${encodeURIComponent(cleaned)}`);
  };

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <SurfaceCard elevated className="space-y-4 p-6">
        <StatusBadge label="Storefront Publik" tone="success" />
        <h1 className="text-2xl font-bold">Craftelist Storefront</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Masukkan alamat toko bakery untuk membuka katalog Ruang A steril dan melacak pesanan.
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            required
            placeholder="Slug toko (contoh: oven-ibu)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3 text-sm"
          />
          <ActionButton type="submit" className="min-h-11 w-full">
            Buka Storefront
          </ActionButton>
        </form>
      </SurfaceCard>
    </main>
  );
}
