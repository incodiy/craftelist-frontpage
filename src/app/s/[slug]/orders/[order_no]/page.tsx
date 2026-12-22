import { GuestOrderTrackingView } from "@/features/storefront/GuestOrderTrackingView";

export default async function TenantGuestOrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; order_no: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { slug, order_no } = await params;
  const sp = await searchParams;
  return (
    <GuestOrderTrackingView
      slug={slug}
      orderNo={order_no}
      initialToken={sp.token ?? ""}
      basePath={`/s/${slug}`}
    />
  );
}
