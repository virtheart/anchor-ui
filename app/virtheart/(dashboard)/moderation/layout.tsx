"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/moderation", label: "审核队列" },
  { href: "/moderation/usage", label: "成本与用量" },
  { href: "/moderation/keywords", label: "词库与白名单" },
  { href: "/moderation/settings", label: "审核设置" },
];

export default function ModerationLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const route = pathname.replace("/virtheart", "") || "/moderation";

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">内容审核</h1>
          <p className="vh-page-subtitle">
            昵称与头像先审后生效。审核期间用户看到的仍是旧昵称、旧头像。
          </p>
        </div>
      </div>

      <div className="vh-tabs" role="tablist">
        {TABS.map((tab) => {
          const active = tab.href === "/moderation" ? route === "/moderation" : route.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={`/virtheart${tab.href}`}
              role="tab"
              aria-selected={active}
              className={`vh-tab ${active ? "is-active" : ""}`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {children}
    </>
  );
}
