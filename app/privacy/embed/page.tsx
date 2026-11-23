import type { Metadata } from "next";

import { LegalDocumentView } from "@/components/LegalDocumentView";
import { DEFAULT_PRIVACY } from "@/lib/legal";

/** 移动端 App 内置 WebView 专用：只渲染正文，不含站点头部导航与底部 footer。 */
export const metadata: Metadata = {
  title: "隐私政策 · HostBox",
  description: "HostBox 如何收集、使用、存储与保护你的个人信息，以及你享有的权利。",
  robots: { index: false, follow: false },
};

export default function Page() {
  const doc = DEFAULT_PRIVACY;
  return (
    <main className="min-h-dvh" style={{ background: "var(--paper)" }}>
      <div className="mx-auto max-w-[760px] px-5 pb-16 pt-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">法律条款</p>
        <h1 className="mt-3 text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#1d1d1f]">{doc.title}</h1>
        <p className="mt-3 text-[15px] text-[#6e6e73]">生效日期：{doc.effective}</p>
        <LegalDocumentView doc={doc} />
      </div>
    </main>
  );
}
