import { headers } from "next/headers";
import { TENANT_SLUG_HEADER } from "@/middleware";
import { GuestOrderTrackingView } from "@/features/storefront/GuestOrderTrackingView";
import { SlugEntryCard } from "@/features/storefront/SlugEntryCard";

export default async function SubdomainOrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ order_no: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const h = await headers();
  const slug =
    h.get(TENANT_SLUG_HEADER) || process.env.NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG?.trim() || "";
  if (!slug) return <SlugEntryCard />;
  const { order_no } = await params;
  const sp = await searchParams;
  return (
    <GuestOrderTrackingView
      slug={slug}
      orderNo={order_no}
      initialToken={sp.token ?? ""}
      basePath=""
    />
  );
}
