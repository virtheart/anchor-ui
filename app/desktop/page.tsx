import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/SiteChrome";
import HeroVideo from "@/components/HeroVideo";

export const metadata: Metadata = {
  title: "HostBox 桌面版 · 悬浮提醒与任务计时器",
  description: "HostBox 桌面版是一款悬浮的提醒与任务计时器。一个账号，Mac 与 Windows 实时同步所有提醒、任务与历史记录。",
};

const features = [
  ["悬浮小组件", "桌面上一个小小的 + 按钮。点一下创建，拖一拖定时长，不打断手头的事。"],
  ["提醒与任务", "同一个计时器，既可以是到点提醒，也可以是带专注音效的任务，随时切换。"],
  ["全屏提醒", "到点时整屏柔和模糊，想忽略也难。需要的话，一键稍后再提醒。"],
  ["完整历史", "每一次完成都留在云端。登录网页控制台，随时回看、搜索、整理。"],
];

function Ring({ label, time, p }: { label: string; time: string; p: number }) {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#e8e8ed" strokeWidth="3" />
        <circle cx="44" cy="44" r={r} fill="none" stroke="#1d1d1f" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
      </svg>
      <div className="text-center"><div className="font-mono text-sm tabular-nums">{time}</div><div className="mt-0.5 text-xs text-[#6e6e73]">{label}</div></div>
    </div>
  );
}

export default function DesktopHome() {
  return (
    <Shell>
      <section className="mx-auto max-w-[1080px] px-6 pb-14 pt-20 text-center sm:pt-28">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">macOS · Windows</p>
        <h1 className="mx-auto mt-6 max-w-4xl text-[48px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[88px]">让每个提醒，<br />稳稳落地。</h1>
        <p className="mx-auto mt-8 max-w-xl text-xl leading-[1.5] text-[#6e6e73] sm:text-2xl">HostBox 是桌面上的提醒与任务计时器。在 Mac 添加的任务，Windows 上即刻出现。</p>
        <div className="mt-9 flex items-center justify-center gap-7 text-xl">
          <Link href="/download" className="rounded-full bg-[#0071e3] px-6 py-2.5 text-[17px] text-white transition hover:bg-[#0077ed]">下载</Link>
          <Link href="/features" className="text-[17px] text-[#0066cc] hover:underline">了解更多 ›</Link>
        </div>
        <p className="mt-6 text-[15px] text-[#6e6e73]">也在手机上：<Link href="/" className="text-[#0066cc] hover:underline">HostBox 待办 ›</Link></p>
      </section>

      <HeroVideo />

      <section className="mx-auto max-w-[1080px] px-6">
        <div className="rounded-[28px] bg-[#f5f5f7] px-6 py-20 sm:py-28">
          <div className="mx-auto flex max-w-md justify-between">
            <Ring label="专注任务" time="18:42" p={0.25} />
            <Ring label="喝水提醒" time="07:15" p={0.62} />
            <Ring label="开会提醒" time="01:30" p={0.9} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1080px] px-6 py-28 sm:py-40">
        <p className="mx-auto max-w-3xl text-center font-serif text-[32px] leading-[1.35] tracking-[-0.01em] sm:text-[48px]">
          提醒不该是一件需要「管理」的事。想到的事会被稳稳收好，在你需要的时候，重新送到眼前。
        </p>
      </section>

      <section className="mx-auto max-w-[1080px] px-6">
        <div className="grid border-t border-[#d2d2d7] sm:grid-cols-2">
          {features.map(([t, d], i) => (
            <div key={t} className={`border-b border-[#d2d2d7] py-12 sm:px-0 ${i % 2 === 0 ? "sm:border-r sm:pr-12" : "sm:pl-12"}`}>
              <div className="text-xs font-semibold tracking-[0.16em] text-[#86868b]">0{i + 1}</div>
              <h3 className="mt-4 text-[28px] font-semibold tracking-[-0.02em]">{t}</h3>
              <p className="mt-3 max-w-sm text-[17px] leading-[1.6] text-[#6e6e73]">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1080px] px-6 py-28 sm:py-40">
        <div className="grid items-end gap-10 sm:grid-cols-2">
          <h2 className="text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[56px]">一个账号，<br />所有设备。</h2>
          <div>
            <p className="text-xl leading-[1.55] text-[#6e6e73]">在任意设备登录，提醒、任务与历史通过实时连接即刻同步。新增、暂停、完成、删除，另一端马上可见。</p>
            <div className="mt-6 flex gap-7 text-[17px]"><a href="mailto:vhsys@virtheart.com?subject=HostBox%20%E5%86%85%E6%B5%8B%E7%94%B3%E8%AF%B7" className="text-[#0066cc] hover:underline">申请内测 ›</a><Link href="/pricing" className="text-[#0066cc] hover:underline">查看定价 ›</Link><Link href="/download" className="text-[#0066cc] hover:underline">下载 ›</Link></div>
          </div>
        </div>
      </section>
    </Shell>
  );
}
