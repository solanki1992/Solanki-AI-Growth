import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Solanki AI Growth",
  description: "An AI-assisted workspace for authentic Instagram growth.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
