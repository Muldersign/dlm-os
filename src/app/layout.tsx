import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "De Leo Media OS", template: "%s · DLM OS" },
  description: "Interne werkomgeving van De Leo Media",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
