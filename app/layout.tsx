import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "HostBox · 待办与提醒",
  description: "HostBox 是个人待办与日程管理应用，支持 iPhone 与 Android；HostBox 桌面版提供 Mac 与 Windows 的悬浮提醒与任务计时。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
