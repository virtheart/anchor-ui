import type { Metadata } from "next";
import { PageHead, Shell } from "@/components/SiteChrome";
import { Icon } from "@/components/Icons";
import MacDownload from "@/components/MacDownload";

export const metadata: Metadata = { title: "下载 · HostBox" };

const WINDOWS_STORE_URL = "https://apps.microsoft.com/store/detail/9NMHBG5H07HJ?cid=DevShareMCLPCS";

const cards = [
  { os: "macOS", req: "macOS 14 或更高版本", note: "原生 SwiftUI 应用，支持菜单栏模式与 Apple 提醒事项同步。", href: null },
  { os: "Windows", req: "Windows 10 (1809) 或更高版本", note: "WinUI 3 原生应用，与 Mac 端数据互通；通过 Microsoft Store 安装并自动更新。", href: WINDOWS_STORE_URL },
];

export default function Page() {
  return (
    <Shell>
      <div className="mx-auto max-w-[1080px] px-6">
        <PageHead eyebrow="下载" title="下载 HostBox。" lead="安装后，在「设置 → 账号」中登录，即可开启跨设备同步。" />
        <div className="grid gap-5 py-14 sm:grid-cols-2">
          {cards.map((c) => (
            <div key={c.os} className="rounded-[28px] bg-[#f5f5f7] p-10">
              <h2 className="text-[32px] font-semibold tracking-[-0.025em]">{c.os}</h2>
              <p className="mt-1 text-sm text-[#86868b]">{c.req}</p>
              <p className="mt-6 min-h-12 text-[17px] leading-[1.55] text-[#6e6e73]">{c.note}</p>
              {c.os === "macOS" ? (
                <MacDownload />
              ) : c.href ? (
                <>
                  <a
                    href={c.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0077ed]"
                  >
                    前往 Microsoft Store 下载
                    <Icon name="external-link" size={15} />
                  </a>
                  <p className="mt-3 text-xs text-[#86868b]">将在新标签页打开微软商店</p>
                </>
              ) : (
                <span className="mt-8 inline-block rounded-full border border-[#d2d2d7] px-5 py-2 text-sm text-[#6e6e73]">安装包即将发布</span>
              )}
            </div>
          ))}
        </div>
        <p className="pb-24 text-[15px] text-[#6e6e73]">尚未上架应用市场，<a className="text-[#0066cc] hover:underline" href="mailto:vhsys@virtheart.com?subject=HostBox%20%E5%86%85%E6%B5%8B%E7%94%B3%E8%AF%B7">申请内测 ›</a></p>
      </div>
    </Shell>
  );
}
