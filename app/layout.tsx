import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "نسمات | منصة صُنّاع المحتوى القرآني",
  description: "منصة موحّدة لتنظيم محتوى القرآن الكريم وإدارة النشر على منصات التواصل.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
