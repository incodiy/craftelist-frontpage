"use client";

import { useSyncExternalStore } from "react";

export type ViewportMode = "unknown" | "mobile" | "tablet" | "desktop";

function subscribe(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mqMobile = window.matchMedia("(max-width: 767px)");
  const mqTablet = window.matchMedia("(min-width: 768px) and (max-width: 1023px)");
  const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  mqMobile.addEventListener("change", cb);
  mqTablet.addEventListener("change", cb);
  mqMotion.addEventListener("change", cb);
  window.addEventListener("resize", cb);
  return () => {
    mqMobile.removeEventListener("change", cb);
    mqTablet.removeEventListener("change", cb);
    mqMotion.removeEventListener("change", cb);
    window.removeEventListener("resize", cb);
  };
}

function getSnapshot(): ViewportMode {
  if (typeof window === "undefined") return "unknown";
  if (window.matchMedia("(max-width: 767px)").matches) return "mobile";
  if (window.matchMedia("(min-width: 768px) and (max-width: 1023px)").matches) return "tablet";
  return "desktop";
}

function getServerSnapshot(): ViewportMode {
  return "unknown";
}

export function useViewportMode(): ViewportMode {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function getMotionSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getMotionSnapshot, () => false);
}
