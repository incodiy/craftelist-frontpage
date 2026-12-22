import { headers } from "next/headers";
import { TENANT_SLUG_HEADER } from "@/middleware";
import { SlugEntryCard } from "@/features/storefront/SlugEntryCard";
import { StorefrontCheckoutForm } from "@/features/storefront/StorefrontCheckoutForm";

export default async function SubdomainCheckoutPage() {
  const h = await headers();
  const slug =
    h.get(TENANT_SLUG_HEADER) || process.env.NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG?.trim() || "";
  if (!slug) return <SlugEntryCard />;
  return <StorefrontCheckoutForm slug={slug} basePath="" />;
}
