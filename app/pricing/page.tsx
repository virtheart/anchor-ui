import Link from "next/link";
import { Logo } from "@/components/SiteChrome";

interface Plan {
  key: "monthly" | "yearly" | "lifetime" | "ultimate";
  priceCents: number;
  title: string;
  period: "month" | "year" | "forever";
  plan: "pro_basic" | "pro_all";
}

const yuan = (cents: number) => (cents / 100).toFixed(cents % 100 === 0 ? 0 : 2);
const periodLabel = (p: Plan["period"]) => (p === "month" ? "/ 月" : p === "year" ? "/ 年" : "一次性");

const COPY: Record<Plan["key"], { desc: string; badge?: string; highlight?: boolean }> = {
  monthly: { desc: "先用一个月，随时可以停" },
  yearly: { desc: "长期使用最划算" },
  lifetime: { desc: "一次买断，基础功能永久可用", badge: "最受欢迎", highlight: true },
  ultimate: { desc: "全功能，并包含之后所有新特性", badge: "一步到位" },
};

function Check({ muted }: { muted?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" className={muted ? "mt-[3px] shrink-0 text-[#c7c7cc]" : "mt-[3px] shrink-0 text-[#0071e3]"}>
      <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.4" opacity={muted ? 1 : 0.25} />
      <path d="M6 10.3l2.6 2.6L14 7.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const PLANS: Plan[] = [
  { key: "monthly", priceCents: 490, title: "PRO 月付", period: "month", plan: "pro_basic" },
  { key: "yearly", priceCents: 1990, title: "PRO 年付", period: "year", plan: "pro_basic" },
  { key: "lifetime", priceCents: 2990, title: "PRO 永久（基础功能）", period: "forever", plan: "pro_basic" },
  { key: "ultimate", priceCents: 5990, title: "PRO 永久（全部高级功能）", period: "forever", plan: "pro_all" },
];

const yearlySave = Math.round((1 - 1990 / (490 * 12)) * 100);
const invite = "mailto:vhsys@virtheart.com?subject=HostBox%20%E5%86%85%E6%B5%8B%E7%94%B3%E8%AF%B7";

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <div className="border-b border-black/[0.06] bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="inline-flex items-center text-[18px] font-semibold tracking-[-0.02em]">
            <Logo />
          </Link>
          <div className="flex items-center gap-5 text-[13px]">
            <Link href="/features" className="hidden text-[#6e6e73] transition hover:text-[#1d1d1f] sm:block">功能</Link>
            <Link href="/download" className="hidden text-[#6e6e73] transition hover:text-[#1d1d1f] sm:block">下载</Link>
            <Link href="/download" className="rounded-full bg-[#1d1d1f] px-4 py-1.5 font-medium text-white transition hover:bg-black">下载</Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/[0.08] px-3 py-1 text-[12px] font-medium text-[#0066cc]">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M13 2L4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" strokeLinejoin="round" />
            </svg>
            HostBox PRO
          </span>
          <h1 className="mt-5 text-[36px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[50px]">
            选一个方案，
            <br />
            让提醒不再被数量限制。
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-[1.7] text-[#6e6e73]">
            免费版可同时保留 3 个进行中的提醒。开通 PRO 后不限数量，并保留完整历史记录；云同步对所有账号免费。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-[#86868b]">
            <span className="inline-flex items-center gap-1.5"><Check />支付宝安全支付</span>
            <span className="inline-flex items-center gap-1.5"><Check />Mac / Windows / 网页通用</span>
            <span className="inline-flex items-center gap-1.5"><Check />升级立即生效</span>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p) => {
            const c = COPY[p.key] ?? { desc: "" };
            const hot = !!c.highlight;
            const badge = p.key === "yearly" && yearlySave ? `省 ${yearlySave}%` : c.badge;
            return (
              <div
                key={p.key}
                className={`relative flex flex-col rounded-[22px] bg-white p-6 transition ${
                  hot
                    ? "border-[1.5px] border-[#0071e3] shadow-[0_18px_50px_-18px_rgba(0,113,227,0.45)]"
                    : "border border-black/[0.08] hover:border-black/[0.16] hover:shadow-[0_14px_40px_-24px_rgba(0,0,0,0.35)]"
                }`}
              >
                {badge && (
                  <span
                    className={`absolute -top-2.5 left-6 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      hot ? "bg-[#0071e3] text-white" : "bg-[#f0f0f2] text-[#6e6e73]"
                    }`}
                  >
                    {badge}
                  </span>
                )}

                <div className="text-[14px] font-medium text-[#1d1d1f]">{p.title}</div>
                <div className="mt-1 min-h-[18px] text-[12px] leading-[1.5] text-[#86868b]">{c.desc}</div>

                <div className="mt-5 flex items-end gap-1">
                  <span className="text-[15px] font-medium text-[#424245]">¥</span>
                  <span className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{yuan(p.priceCents)}</span>
                  <span className="mb-1 text-[12px] text-[#86868b]">{periodLabel(p.period)}</span>
                </div>

                <div className="my-5 h-px bg-black/[0.06]" />

                <ul className="flex-1 space-y-2.5 text-[13px] leading-[1.55] text-[#424245]">
                  <li className="flex gap-2"><Check />不限进行中的提醒数量</li>
                  <li className="flex gap-2"><Check />完整历史记录</li>
                  <li className="flex gap-2"><Check />云同步（Mac / Windows / 网页）</li>
                  <li className="flex gap-2">
                    {p.plan === "pro_all" ? <Check /> : <Check muted />}
                    <span className={p.plan === "pro_all" ? "" : "text-[#a1a1a6]"}>未来全部高级功能</span>
                  </li>
                </ul>

                <a
                  href={invite}
                  className={`mt-6 inline-flex h-11 items-center justify-center rounded-full text-[14px] font-medium transition ${
                    hot
                      ? "bg-[#0071e3] text-white hover:bg-[#0077ed]"
                      : "bg-[#1d1d1f] text-white hover:bg-black"
                  }`}
                >
                  申请内测
                </a>
              </div>
            );
          })}
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {[
            { t: "开通后立即生效", d: "支付宝付款完成会自动开通，回到 App 或网页即可看到新额度，无需重启。" },
            { t: "按方案计费，不自动续费", d: "月付 / 年付到期后自动回到免费版，不会静默扣款；需要时可再手动续费。" },
            { t: "一份订阅，三端通用", d: "同一个账号在 Mac、Windows 与网页版共享额度与历史记录。" },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl bg-white/70 p-5">
              <div className="text-[14px] font-medium">{x.t}</div>
              <p className="mt-1.5 text-[12.5px] leading-[1.7] text-[#86868b]">{x.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 divide-y divide-black/[0.07] border-t border-black/[0.07]">
          {[
            { q: "付款后多久生效？", a: "支付宝回调通常在数秒内完成，App 内会自动刷新权益。若超过 1 分钟仍未生效，请重启 App 或联系我们。" },
            { q: "可以退款吗？", a: "可以。通过支付宝支付的订单，在订单有效期内联系我们即可申请原路退款；退款后会员权益会同步收回。" },
            { q: "永久档和全功能档有什么区别？", a: "永久基础档买断基础会员能力；永久全功能档额外包含后续推出的全部高级功能，适合长期重度使用。" },
          ].map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-medium text-[#1d1d1f]">
                {f.q}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-[#86868b] transition group-open:rotate-45">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="mt-2.5 max-w-2xl text-[13px] leading-[1.75] text-[#6e6e73]">{f.a}</p>
            </details>
          ))}
        </div>

        <p className="mt-10 text-center text-[12px] leading-[1.8] text-[#a1a1a6]">
          支付由支付宝提供。开通即表示同意
          <Link href="/terms" className="mx-1 text-[#0066cc] hover:underline">服务条款</Link>
          与
          <Link href="/privacy" className="mx-1 text-[#0066cc] hover:underline">隐私政策</Link>
          。有疑问？
          <Link href="/contact" className="mx-1 text-[#0066cc] hover:underline">联系我们</Link>
        </p>
      </div>
    </main>
  );
}
