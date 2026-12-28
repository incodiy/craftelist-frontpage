import type { Metadata } from "next";
import {
  DM_Serif_Display,
  Fraunces,
  JetBrains_Mono,
  Lora,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { STOREFRONT_THEME_COOKIE_NAME } from "@craftelist/ui/primitives";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-dm-serif",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Craftelist Bakery — Pesan Segar dari Dapur Pilihan",
  description: "Temukan toko bakery artisanal favorit, pesan langsung siap saji maupun Pre-Order, dan lacak status pesanan Anda.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get(STOREFRONT_THEME_COOKIE_NAME)?.value;
  const theme = rawTheme === "dark" ? "dark" : "light";

  const fontVars = [
    plusJakarta.variable,
    jetbrainsMono.variable,
    fraunces.variable,
    playfair.variable,
    lora.variable,
    dmSerif.variable,
  ].join(" ");

  return (
    <html lang="id" data-theme={theme} className={fontVars}>
      <body className="min-h-screen bg-[var(--store-canvas)] font-sans text-[var(--store-ink)] antialiased selection:bg-[var(--store-brand)]/15 selection:text-[var(--store-ink)]">
        {children}
      </body>
    </html>
  );
}
