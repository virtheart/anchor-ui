import Image from "next/image";
import Link from "next/link";
import { Shell } from "@/components/SiteChrome";
import { PhoneFrame } from "@/components/PhoneFrame";

const invite = "mailto:vhsys@virtheart.com?subject=HostBox%20%E5%86%85%E6%B5%8B%E7%94%B3%E8%AF%B7";

const features = [
  ["任务与收件箱", "想到就记，稍后整理。优先级、截止时间与重复任务，都在同一个清单里。"],
  ["日历", "月视图与今天视图，把任务放进时间里，会议和待办一起看。"],
  ["专注计时", "每个任务都能进入专注，结束后记录真实的专注时长。"],
  ["习惯打卡", "每天固定的小事，连续记录，随时回看自己的节奏。"],
  ["共享项目", "邀请成员、分配任务、评论与附件，一起把事情推完。"],
  ["提醒与通知", "提前提醒、免打扰时段；应用退到后台也不会错过。"],
];

const logins = [
  ["小米一键登录", "在小米手机上，不用输密码。"],
  ["微信登录", "在微信里授权后直接进入。"],
  ["手机号或邮箱", "验证码登录，换设备也方便。"],
];

export function AnchorTodoLanding() {
  return (
    <Shell>
      <section className="mx-auto max-w-[1080px] px-6 pb-12 pt-20 text-center sm:pt-28">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">iPhone · Android · 内测中</p>
        <h1 className="mx-auto mt-6 max-w-3xl text-[44px] font-semibold leading-[1.06] tracking-[-0.035em] sm:text-[80px]">把每一天，<br />安排明白。</h1>
        <p className="mx-auto mt-8 max-w-xl text-lg leading-[1.55] text-[#6e6e73] sm:text-2xl">任务、日历、专注与习惯，收在同一个地方。还有一位只在你确认后才动手的 AI 助手。</p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <a href={invite} className="rounded-full bg-[#0071e3] px-6 py-2.5 text-[17px] text-white transition hover:bg-[#0077ed]">申请内测</a>
          <Link href="/desktop" className="text-[17px] text-[#0066cc] hover:underline">桌面版 HostBox ›</Link>
        </div>
        <p className="mt-5 text-[13px] text-[#86868b]">尚未上架任何应用市场，当前通过邮件邀请体验。</p>
      </section>

      <section className="mx-auto max-w-[1080px] px-6">
        <div className="overflow-hidden rounded-[36px] bg-[#f5f5f7] px-6 pt-14 sm:px-14 sm:pt-20">
          <div className="flex items-start justify-center gap-5">
            <PhoneFrame src="/app/01-login.png" alt="登录页，支持小米一键登录与微信登录" className="mt-10 hidden w-[176px] sm:block lg:w-[196px]" />
            <PhoneFrame src="/app/02-today.png" alt="今天页，显示今天的任务、会议与完成进度" className="w-[230px] sm:w-[250px] lg:w-[276px]" />
            <PhoneFrame src="/app/03-ask.png" alt="AI 助手，可以规划一天、拆解任务、倾倒大脑" className="mt-10 hidden w-[176px] lg:block lg:w-[196px]" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1080px] px-6 py-24 sm:py-36">
        <div className="grid items-center gap-14 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">今天</p>
            <h2 className="mt-5 text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[52px]">只看今天，<br />要紧的事。</h2>
            <p className="mt-6 max-w-md text-[17px] leading-[1.6] text-[#6e6e73]">打开应用，先看到今天。任务和会议放进同一条时间轴，完成进度一目了然。</p>
            <div className="mt-8 divide-y divide-[#d2d2d7] border-y border-[#d2d2d7] text-[15px]">
              <div className="flex items-baseline justify-between py-3.5"><span className="font-medium text-[#1d1d1f]">你的一天</span><span className="text-[#6e6e73]">任务与会议放进时间轴</span></div>
              <div className="flex items-baseline justify-between py-3.5"><span className="font-medium text-[#1d1d1f]">Top 3</span><span className="text-[#6e6e73]">决定今天走向的三件事</span></div>
              <div className="flex items-baseline justify-between py-3.5"><span className="font-medium text-[#1d1d1f]">手势</span><span className="text-[#6e6e73]">左滑改期，右滑完成</span></div>
            </div>
          </div>
          <div className="flex justify-center rounded-[36px] bg-[#f5f5f7] px-8 py-14">
            <PhoneFrame src="/app/02-today.png" alt="今天页" className="w-[248px] sm:w-[260px]" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1080px] px-6">
        <div className="rounded-[36px] bg-[#f5f5f7] px-6 py-20 sm:px-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6e6e73]">AI 助手</p>
            <h2 className="mt-5 text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[52px]">说一句，<br />计划就绪。</h2>
            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-[1.6] text-[#6e6e73]">它能看见你的任务、日历与习惯，把一天排进会议之间，或把一件事拆成具体步骤。它不会自动改动任何东西——你确认之后，计划才生效。</p>
          </div>
          <div className="mt-14 flex justify-center gap-5 sm:gap-8">
            <PhoneFrame src="/app/03-ask.png" alt="向助手提出需求" className="w-[210px] sm:w-[238px]" />
            <PhoneFrame src="/app/04-plan.png" alt="助手给出计划，确认后生效" className="mt-10 hidden w-[210px] sm:block sm:w-[238px]" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1080px] px-6 py-24 sm:py-36">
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

      <section className="mx-auto max-w-[1080px] px-6 pb-24 sm:pb-36">
        <div className="grid items-end gap-10 sm:grid-cols-2">
          <h2 className="text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[56px]">登录，<br />不用记密码。</h2>
          <div>
            <div className="divide-y divide-[#d2d2d7] border-y border-[#d2d2d7]">
              {logins.map(([t, d]) => (
                <div key={t} className="flex items-baseline justify-between gap-6 py-3.5 text-[15px]"><span className="font-medium text-[#1d1d1f]">{t}</span><span className="text-right text-[#6e6e73]">{d}</span></div>
              ))}
            </div>
            <p className="mt-6 text-[15px] leading-[1.6] text-[#6e6e73]">登录后，任务、日历、专注与习惯在多台设备之间实时同步。</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1080px] px-6 pb-28 sm:pb-40">
        <div className="rounded-[28px] bg-[#f5f5f7] px-6 py-20 text-center">
          <Image src="/app/icon.png" width={56} height={56} alt="" className="mx-auto rounded-[14px]" />
          <h2 className="mt-6 text-[32px] font-semibold tracking-[-0.02em] sm:text-[44px]">正在内测</h2>
          <p className="mx-auto mt-4 max-w-lg text-[17px] leading-[1.6] text-[#6e6e73]">HostBox 尚未上架任何应用市场。想先体验，发一封邮件告诉我们你的设备型号，我们会把内测版本发给你。</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <a href={invite} className="rounded-full bg-[#0071e3] px-6 py-2.5 text-[17px] text-white transition hover:bg-[#0077ed]">申请内测</a>
            <Link href="/privacy" className="text-[17px] text-[#0066cc] hover:underline">隐私政策 ›</Link>
            <Link href="/terms" className="text-[17px] text-[#0066cc] hover:underline">服务条款 ›</Link>
          </div>
        </div>
      </section>
    </Shell>
  );
}
