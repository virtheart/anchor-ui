import type { Metadata } from "next";
import { PageHead, Shell } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "功能 · HostBox" };

const groups = [
  { n: "01", title: "创建与计时", items: ["点击桌面 + 按钮即可新建，拖拽拉伸设置时长", "提醒与任务一键切换，任务可播放专注音效", "暂停、继续、稍后提醒，剩余时间精准保留", "全局快捷键，随时唤起小组件"] },
  { n: "02", title: "提醒方式", items: ["全屏模糊提醒，或标准系统通知", "可选提示音与触觉反馈", "Mac 端支持与 Apple 提醒事项同步"] },
  { n: "03", title: "账号与同步", items: ["账号密码登录，Mac、Windows、网页共用同一账号", "实时推送：任一端的新增、修改、完成、删除，秒级同步", "云端保存全部历史，网页控制台可查看与管理", "设备管理：查看已登录设备，远程下线"] },
  { n: "04", title: "隐私与安全", items: ["密码经加盐哈希存储，不保存明文", "登录失败限流，防暴力破解", "修改密码后其他设备自动下线"] },
];

export default function Page() {
  return (
    <Shell>
      <div className="mx-auto max-w-[1080px] px-6">
        <PageHead eyebrow="功能" title="简单，且可靠。" lead="HostBox 把「提醒」和「任务」做得足够简单，也足够可靠。" />
        {groups.map((g) => (
          <section key={g.title} className="grid gap-6 border-b border-[#d2d2d7] py-14 sm:grid-cols-[1fr_2fr] sm:gap-12">
            <div><div className="text-xs font-semibold tracking-[0.16em] text-[#86868b]">{g.n}</div><h2 className="mt-3 text-[28px] font-semibold tracking-[-0.02em]">{g.title}</h2></div>
            <ul className="divide-y divide-[#e8e8ed]">
              {g.items.map((i) => <li key={i} className="py-3.5 text-[17px] leading-[1.5] text-[#424245] first:pt-0">{i}</li>)}
            </ul>
          </section>
        ))}
        <div className="h-24" />
      </div>
    </Shell>
  );
}
