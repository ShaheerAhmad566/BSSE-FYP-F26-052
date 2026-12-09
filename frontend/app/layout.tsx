import type { Metadata } from "next";
import { Suspense } from "react";
import Providers from "./_components/layout/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "DineFlow — Management Panel",
  description: "DineFlow multi-restaurant management admin panel",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={null}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
