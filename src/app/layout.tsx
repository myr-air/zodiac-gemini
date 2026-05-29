import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CraftyPost - Affiliate DIY Hub",
  description: "Your Cozy Command Center for DIY & Craft Affiliate Publishing",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
