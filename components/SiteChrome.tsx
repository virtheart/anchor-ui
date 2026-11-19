import Link from "next/link";
import { BrandMark } from "./Icons";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <BrandMark size={22} alt="" />
      <span className="text-[19px] font-semibold tracking-[-0.02em]">HostBox</span>
    </span>
  );
}

const nav = [
  { href: "/", label: "HostBox" },
  { href: "/desktop", label: "桌面版" },
  { href: "/pricing", label: "定价" },
  { href: "/download", label: "下载" },
  { href: "/contact", label: "联系我们" },
  { href: "/about", label: "关于我们" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-12 max-w-[1080px] items-center justify-between px-6">
        <Link href="/"><Logo /></Link>
        <nav className="hidden gap-9 text-xs text-[#1d1d1f]/80 sm:flex">
          {nav.map((n) => <Link key={n.href} href={n.href} className="transition hover:text-black">{n.label}</Link>)}
        </nav>
        <Link href="/download" className="rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-black">下载</Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-[#f5f5f7] text-xs text-[#6e6e73]">
      <div className="mx-auto max-w-[1080px] px-6 py-12">
        <div className="grid gap-10 border-b border-[#d2d2d7] pb-10 sm:grid-cols-4">
          <div className="sm:col-span-2"><Logo className="text-[#1d1d1f]" /><p className="mt-3 max-w-xs leading-5">手机上的待办应用，桌面上的提醒与任务计时器。</p></div>
          <div className="space-y-2.5">
            <div className="font-semibold text-[#1d1d1f]">产品</div>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/">HostBox</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/desktop">桌面版 HostBox</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/features">桌面版功能</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/pricing">定价与开通</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/download">下载</Link>
          </div>
          <div className="space-y-2.5">
            <div className="font-semibold text-[#1d1d1f]">公司</div>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/contact">联系我们</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/about">关于我们</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/privacy">隐私政策</Link>
            <Link className="block hover:text-[#1d1d1f] hover:underline" href="/terms">服务条款</Link>
          </div>
        </div>
        <p className="pt-5">Copyright © HostBox. 保留所有权利。</p>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-[#1d1d1f]">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

/** 杂志式页眉：小号大写标签 + 大标题 + 导语 */
export function PageHead({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <header className="border-b border-[#d2d2d7] pb-14 pt-20 sm:pt-28">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">{eyebrow}</p>
      <h1 className="mt-5 text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[64px]">{title}</h1>
      {lead && <p className="mt-6 max-w-2xl text-xl leading-[1.5] text-[#6e6e73] sm:text-2xl">{lead}</p>}
    </header>
  );
}
