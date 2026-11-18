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
    default: "HostBox 管理后台",
    template: "%s · HostBox 管理后台",
  },
  description: "HostBox 应用内部管理后台",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${misans.variable} vh-root`}>{children}</div>;
}
