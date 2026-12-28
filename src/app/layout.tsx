import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { NavBar } from "@/components/NavBar";

// Favicon/icon/manifest/og-image tags are generated automatically by Next
// from the special files in this directory (favicon.ico, icon.svg,
// apple-icon.png, opengraph-image.png, manifest.ts) -- no manual <link>
// tags needed.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "DealVui",
  description: "Deal ngon, vui cả ngày.",
};

export const viewport: Viewport = {
  themeColor: "#FFD60A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Providers>
          <NavBar />
          <main className="flex-1">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
