import type { Metadata } from "next";
import { Suspense } from "react";
import Providers from "./_components/layout/Providers";
import { FONTS_URL } from "./_lib/features";
import "./globals.css";

export const metadata: Metadata = {
  title: "DineFlow — Management Panel",
  description: "DineFlow multi-restaurant management admin panel",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS_URL} />
      </head>
      <body>
        <Suspense fallback={null}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
