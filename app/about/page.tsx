import type { Metadata } from "next";
import { PageHead, Shell } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "关于我们 · HostBox" };

const values = [["原生体验", "每个平台都是原生应用，启动快、占用低。"], ["实时同步", "改动秒级抵达所有设备。"], ["尊重隐私", "只存必要的数据，密码加盐哈希。"]];

export default function Page() {
  return (
    <Shell>
      <div className="mx-auto max-w-[1080px] px-6">
        <PageHead eyebrow="关于我们" title="把注意力稳稳收好。" />
        <div className="grid gap-10 border-b border-[#d2d2d7] py-16 sm:grid-cols-[1fr_2fr] sm:gap-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">我们的想法</p>
          <div className="space-y-6 font-serif text-[22px] leading-[1.7] text-[#1d1d1f] sm:text-[26px]">
            <p>HostBox 诞生于一个简单的想法：提醒不该是一件需要「管理」的事。想到的事会被稳稳收好，在你需要的时候，重新放到眼前。</p>
            <p>我们用原生技术分别打造 macOS 与 Windows 客户端，保证轻、快、不打扰；再用统一的账号体系和实时同步，让你在任何一台设备上，都看到同一份提醒与任务。</p>
          </div>
        </div>
        <div className="grid border-b border-[#d2d2d7] sm:grid-cols-3">
          {values.map(([t, d], i) => (
            <div key={t} className={`py-12 ${i > 0 ? "sm:border-l sm:border-[#d2d2d7] sm:pl-8" : ""} ${i < 2 ? "sm:pr-8" : ""}`}>
              <h3 className="text-[21px] font-semibold tracking-[-0.015em]">{t}</h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-[#6e6e73]">{d}</p>
            </div>
          ))}
        </div>
        <section id="contact" className="grid gap-6 py-16 sm:grid-cols-[1fr_2fr] sm:gap-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">联系我们</p>
          <p className="text-[19px] leading-[1.6] text-[#424245]">问题反馈、商务合作，欢迎来信：<a className="text-[#0066cc] hover:underline" href="mailto:support@virtheart.com">support@virtheart.com</a></p>
        </section>
        <div className="h-16" />
      </div>
    </Shell>
  );
}
