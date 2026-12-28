"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  normalizeHexColor,
  pickContrastTextColor,
  resolveDisplayFontCss,
} from "@craftelist/ui/primitives";

interface StorefrontThemeProviderProps {
  brandPrimaryColor?: string | null;
  displayFontKey?: string | null;
  children: ReactNode;
}

/**
 * Applies tenant-specific validated CSS variables on top of the Warm Alabaster base.
 * Automatically picks high-contrast foreground text (WCAG AA) for buttons & badges.
 */
export function StorefrontThemeProvider({
  brandPrimaryColor,
  displayFontKey,
  children,
}: StorefrontThemeProviderProps) {
  const brand = normalizeHexColor(brandPrimaryColor, "#A95335");
  const brandFg = pickContrastTextColor(brand);
  const displayFont = resolveDisplayFontCss(displayFontKey);

  const style = {
    "--store-brand": brand,
    "--store-brand-fg": brandFg,
    "--store-display-font": displayFont,
    "--primary": brand,
    "--primary-fg": brandFg,
  } as CSSProperties;

  return (
    <div style={style} className="min-h-screen bg-[var(--store-canvas)] text-[var(--store-ink)]">
      {children}
    </div>
  );
}
