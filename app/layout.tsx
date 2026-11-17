import type { Metadata } from "next";
import localFont from "next/font/local";

import "./admin.css";

const misans = localFont({
  src: [
    { path: "./fonts/MiSans-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/MiSans-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/MiSans-Semibold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-misans",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Anchor 管理后台",
    template: "%s · Anchor 管理后台",
  },
  description: "Anchor 待办应用内部管理后台",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={misans.variable}>
      <body className="vh-root">{children}</body>
    </html>
  );
}
