import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import { CheckProvider } from "@/components/check-state";
import { Shell } from "@/components/shell";
import "./globals.css";

const sans = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["400", "500", "600"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "MarginProof · Kopi Senja",
  description: "Every voucher, every fee change, every cart, checked before you publish.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <CheckProvider>
          <Shell>{children}</Shell>
        </CheckProvider>
      </body>
    </html>
  );
}
