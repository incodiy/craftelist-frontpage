import { NextResponse, type NextRequest } from "next/server";

export const TENANT_SLUG_HEADER = "x-craftelist-tenant-slug";
const RESERVED_SUBDOMAINS = new Set(["admin", "app", "www", "api"]);
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function extractTenantSlug(hostHeader: string | null, baseDomain: string): string | null {
  if (!hostHeader) {
    return null;
  }
  const hostname = hostHeader.split(":")[0].trim().toLowerCase();
  const root = baseDomain.trim().toLowerCase();
  if (!hostname || hostname === root || !hostname.endsWith(`.${root}`)) {
    return null;
  }
  const candidate = hostname.slice(0, -(root.length + 1));
  if (!candidate || candidate.includes(".") || RESERVED_SUBDOMAINS.has(candidate)) {
    return null;
  }
  return SLUG_RE.test(candidate) ? candidate : null;
}

export function middleware(request: NextRequest) {
  const baseDomain = process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN ?? "";
  const slug = baseDomain ? extractTenantSlug(request.headers.get("host"), baseDomain) : null;
  const response = NextResponse.next();
  if (slug) {
    response.headers.set(TENANT_SLUG_HEADER, slug);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
