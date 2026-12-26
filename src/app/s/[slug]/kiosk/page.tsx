import { KioskView } from "@/features/storefront/KioskView";

export default async function KioskPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <KioskView slug={slug} />;
}
