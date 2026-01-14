import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SKEM Luxury Vehicle Financing",
  description:
    "Interactive sales terminal for Sylvia Kimani Exclusive Motors with smart-contract style summaries and export previews."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
