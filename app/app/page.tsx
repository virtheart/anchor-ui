import type { Metadata } from "next";
import { AnchorTodoLanding } from "@/components/AnchorTodoLanding";

export const metadata: Metadata = {
  title: "Anchor 待办 · iPhone 与 Android 的个人待办",
  description:
    "Anchor 待办是个人待办与日程管理应用：任务清单、日历、专注计时、习惯打卡与 AI 助手规划。支持 iPhone 与 Android，当前内测中。",
};

export default function MobileAppPage() {
  return <AnchorTodoLanding />;
}
