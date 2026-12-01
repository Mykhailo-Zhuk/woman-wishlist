import type { Metadata } from "next";
import { Unbounded } from "next/font/google";
import "./globals.css";

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["cyrillic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Бажання — Особистий вішліст подарунків",
  description:
    "Елегантний вішліст для жіночих подарунків та послуг. Вона формує список бажань, він обирає та відмічає подароване без втрати сюрпризу.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="uk"
      className={`${unbounded.variable} h-full antialiased`}
    >
      <body
        className={`${unbounded.className} min-h-full bg-[#FAF7F2] text-[#1C1917] font-sans selection:bg-[#B4533C]/15 selection:text-[#1C1917]`}
      >
        {children}
      </body>
    </html>
  );
}
