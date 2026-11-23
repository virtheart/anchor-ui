import Link from "next/link";
import { Logo } from "@/components/SiteChrome";

interface MainPlan {
  key: "free" | "pro";
  price: string;
  title: string;
  desc: string;
  badge?: string;
  highlight?: boolean;
  features: { text: string; muted?: boolean }[];
}

interface CreditPack {
  points: number;
  price: string;
  desc: string;
  highlight?: boolean;
}

const MAIN_PLANS: MainPlan[] = [
  {
    key: "free",
    price: "0",
    title: "HostBox Free",
    desc: "个人使用完全够用的基础能力",
    features: [
      { text: "任务、项目、日历、习惯与专注" },
      { text: "云同步（Mac / Windows / 手机）" },
      { text: "3 个进行中的提醒" },
      { text: "最近 7 天历史与基础统计" },
      { text: "每天 5 个免费 AI 点数" },
    ],
  },
  {
    key: "pro",
    price: "39.90",
    title: "HostBox Pro",
    desc: "一次买断，永久解锁全部非 AI 功能",
    badge: "一次买断",
    highlight: true,
    features: [
      { text: "不限进行中的提醒数量" },
      { text: "完整历史记录与高级统计" },
      { text: "项目协作与数据导出" },
      { text: "开通即送 100 AI 点，永久有效" },
      { text: "后续非 AI 功能小版本免费更新" },
    ],
  },
];

const CREDIT_PACKS: CreditPack[] = [
  { points: 100, price: "9.90", desc: "偶尔用 AI 规划与拆解" },
  { points: 300, price: "24.90", desc: "日常使用更从容", highlight: true },
  { points: 1000, price: "69.90", desc: "重度使用，单价最低" },
];

function Check({ muted }: { muted?: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="15"
      height="15"
      fill="none"
      className={
        muted
          ? "mt-[3px] shrink-0 text-[#c7c7cc]"
          : "mt-[3px] shrink-0 text-[#0071e3]"
      }
    >
      <circle
        cx="10"
        cy="10"
        r="9"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity={muted ? 1 : 0.25}
      />
      <path
        d="M6 10.3l2.6 2.6L14 7.6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const download = "/download";

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <div className="border-b border-black/[0.06] bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link
            href="/"
            className="inline-flex items-center text-[18px] font-semibold tracking-[-0.02em]"
          >
            <Logo />
          </Link>
          <div className="flex items-center gap-5 text-[13px]">
            <Link
              href="/features"
              className="hidden text-[#6e6e73] transition hover:text-[#1d1d1f] sm:block"
            >
              功能
            </Link>
            <Link
              href={download}
              className="hidden text-[#6e6e73] transition hover:text-[#1d1d1f] sm:block"
            >
              下载
            </Link>
            <Link
              href={download}
              className="rounded-full bg-[#1d1d1f] px-4 py-1.5 font-medium text-white transition hover:bg-black"
            >
              下载
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-16 sm:pt-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/[0.08] px-3 py-1 text-[12px] font-medium text-[#0066cc]">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path
                d="M13 2L4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z"
                strokeLinejoin="round"
              />
            </svg>
            HostBox 定价
          </span>
          <h1 className="mt-5 text-[36px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[50px]">
            一次买断，
            <br />
            永久使用。
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-[1.7] text-[#6e6e73]">
            核心任务与云同步永久免费；Pro 一次付费买断全部非 AI 功能。
            AI 按点数单独购买，用多少买多少，不设包月，点数永久有效。
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-[#86868b]">
            <span className="inline-flex items-center gap-1.5">
              <Check />
              支付宝 App 支付
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check />
              Mac / Windows / 手机通用
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check />
              付款后自动开通
            </span>
          </div>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
          {MAIN_PLANS.map((plan) => {
            const hot = !!plan.highlight;
            return (
              <div
                key={plan.key}
                className={`relative flex flex-col rounded-[22px] bg-white p-6 transition ${
                  hot
                    ? "border-[1.5px] border-[#0071e3] shadow-[0_18px_50px_-18px_rgba(0,113,227,0.45)]"
                    : "border border-black/[0.08] hover:border-black/[0.16] hover:shadow-[0_14px_40px_-24px_rgba(0,0,0,0.35)]"
                }`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-2.5 left-6 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      hot
                        ? "bg-[#0071e3] text-white"
                        : "bg-[#f0f0f2] text-[#6e6e73]"
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div className="text-[14px] font-medium text-[#1d1d1f]">
                  {plan.title}
                </div>
                <div className="mt-1 min-h-[18px] text-[12px] leading-[1.5] text-[#86868b]">
                  {plan.desc}
                </div>

                <div className="mt-5 flex items-end gap-1">
                  <span className="text-[15px] font-medium text-[#424245]">
                    ¥
                  </span>
                  <span className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular-nums">
                    {plan.price}
                  </span>
                  <span className="mb-1 text-[12px] text-[#86868b]">
                    {plan.key === "pro" ? "一次性" : "永久免费"}
                  </span>
                </div>

                <div className="my-5 h-px bg-black/[0.06]" />

                <ul className="flex-1 space-y-2.5 text-[13px] leading-[1.55] text-[#424245]">
                  {plan.features.map((feature) => (
                    <li key={feature.text} className="flex gap-2">
                      <Check muted={feature.muted} />
                      <span className={feature.muted ? "text-[#a1a1a6]" : ""}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={download}
                  className={`mt-6 inline-flex h-11 items-center justify-center rounded-full text-[14px] font-medium transition ${
                    hot
                      ? "bg-[#0071e3] text-white hover:bg-[#0077ed]"
                      : "bg-[#1d1d1f] text-white hover:bg-black"
                  }`}
                >
                  {plan.key === "pro" ? "下载 App 购买" : "免费下载"}
                </Link>
              </div>
            );
          })}
        </div>

        <section className="mx-auto mt-14 max-w-4xl">
          <div className="text-center">
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">
              AI 点数包
            </h2>
            <p className="mt-2 text-[13px] leading-[1.7] text-[#86868b]">
              日规划 2 点、对话 1 点、任务拆解 1 点、收集箱整理 2 点、重新排期 3 点。
              点数永久有效，Pro 会员每日同样享受 5 个免费点数。
            </p>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {CREDIT_PACKS.map((pack) => (
              <div
                key={pack.points}
                className={`relative flex flex-col rounded-[20px] bg-white p-5 ${
                  pack.highlight
                    ? "border-[1.5px] border-[#0071e3]"
                    : "border border-black/[0.08]"
                }`}
              >
                {pack.highlight && (
                  <span className="absolute -top-2.5 left-5 rounded-full bg-[#0071e3] px-2.5 py-1 text-[11px] font-medium text-white">
                    最划算
                  </span>
                )}
                <div className="text-[13px] font-medium text-[#1d1d1f]">
                  {pack.points} 点
                </div>
                <div className="mt-1 text-[12px] text-[#86868b]">
                  {pack.desc}
                </div>
                <div className="mt-4 flex items-end gap-1">
                  <span className="text-[13px] font-medium text-[#424245]">
                    ¥
                  </span>
                  <span className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
                    {pack.price}
                  </span>
                </div>
                <div className="mt-3 text-[12px] text-[#86868b]">
                  约 ¥{(Number(pack.price) / pack.points).toFixed(2)} / 点
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-[12px] text-[#86868b]">
            点数包在 App 内通过支付宝购买，购买后立即到账。
          </p>
        </section>

        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {[
            {
              t: "开通后立即生效",
              d: "支付宝付款完成会自动开通，回到 App 即可看到永久 Pro 与新点数，无需重启。",
            },
            {
              t: "没有订阅，不自动续费",
              d: "Pro 与点数包都是一次性付款，不会按月扣款，也不存在忘记取消的问题。",
            },
            {
              t: "一份权益，三端通用",
              d: "同一个账号在 Mac、Windows 与手机端共享 Pro 状态、AI 点数与历史记录。",
            },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl bg-white/70 p-5">
              <div className="text-[14px] font-medium">{x.t}</div>
              <p className="mt-1.5 text-[12.5px] leading-[1.7] text-[#86868b]">
                {x.d}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 divide-y divide-black/[0.07] border-t border-black/[0.07]">
          {[
            {
              q: "Pro 永久版包含 AI 吗？",
              a: "Pro 是永久解锁全部非 AI 功能，并一次性赠送 100 AI 点。之后 AI 用量可通过点数包补充，点数永久有效。",
            },
            {
              q: "免费版有哪些限制？",
              a: "免费版可同时保留 3 个进行中的提醒、查看最近 7 天历史，每天有 5 个免费 AI 点数；任务、项目、日历、习惯、专注与云同步不受限制。",
            },
            {
              q: "付款后多久生效？",
              a: "支付宝回调通常在数秒内完成，App 内会自动刷新权益。若超过 1 分钟仍未生效，请在 App 内下拉刷新或联系我们。",
            },
            {
              q: "可以退款吗？",
              a: "可以。通过支付宝支付的订单，在订单有效期内联系我们即可申请原路退款；退款后对应权益会同步收回。",
            },
          ].map((f) => (
            <details key={f.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-medium text-[#1d1d1f]">
                {f.q}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="text-[#86868b] transition group-open:rotate-45"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="mt-2.5 max-w-2xl text-[13px] leading-[1.75] text-[#6e6e73]">
                {f.a}
              </p>
            </details>
          ))}
        </div>

        <p className="mt-10 text-center text-[12px] leading-[1.8] text-[#a1a1a6]">
          支付由支付宝提供。开通即表示同意
          <Link href="/terms" className="mx-1 text-[#0066cc] hover:underline">
            服务条款
          </Link>
          与
          <Link href="/privacy" className="mx-1 text-[#0066cc] hover:underline">
            隐私政策
          </Link>
          。有疑问？
          <Link href="/contact" className="mx-1 text-[#0066cc] hover:underline">
            联系我们
          </Link>
        </p>
      </div>
    </main>
  );
}
