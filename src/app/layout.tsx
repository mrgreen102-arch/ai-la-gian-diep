import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ai là Gián Điệp? — Who's the Spy",
  description:
    "Web app chơi game Ai là gián điệp (Who's the Spy) bằng tiếng Việt tối ưu cho điện thoại.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0e1014",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-dvh bg-[#0e1014] text-[#f4f1ea] font-sans antialiased selection:bg-[#e85d3f]/30 selection:text-[#f4f1ea]">
        {children}
      </body>
    </html>
  );
}
