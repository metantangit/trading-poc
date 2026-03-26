import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoTrader | AI 자동매매 시스템",
  description: "AI 기반 미국주식 자동매매 시스템 POC",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
