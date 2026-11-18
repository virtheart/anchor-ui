import type { Metadata } from "next";
import { PageHead, Shell } from "@/components/SiteChrome";
import { Icon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "联系我们 · HostBox",
  description: "HostBox 的支持邮箱、工作时间与回复时效；可邮件申请内测。",
};

const invite = "mailto:vhsys@virtheart.com?subject=HostBox%20%E5%86%85%E6%B5%8B%E7%94%B3%E8%AF%B7";

export default function ContactPage() {
  return (
    <Shell>
      <div className="mx-auto max-w-[1080px] px-6">
        <PageHead
          eyebrow="Contact"
          title="联系我们"
          lead="遇到问题、想要新功能，或者想申请内测，都可以直接发邮件给我们。"
        />

        <div className="grid gap-10 py-16 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section>
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0071e3]/10 text-[#0066cc]">
                <Icon name="mail" size={18} />
              </span>
              <div>
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">邮件联系</h2>
                <p className="text-[12px] text-[#86868b]">我们会按来信顺序逐条回复</p>
              </div>
            </div>

            <a
              href="mailto:support@virtheart.com"
              className="mt-5 flex items-center justify-between rounded-2xl border border-black/[0.07] bg-white px-5 py-4 transition hover:border-[#0071e3]/40"
            >
              <span className="text-[17px] font-medium tracking-[-0.01em]">support@virtheart.com</span>
              <span className="text-[13px] text-[#0066cc]">写信 ›</span>
            </a>

            <p className="mt-4 max-w-xl text-[13px] leading-[1.8] text-[#6e6e73]">
              反馈问题时，请尽量附上设备型号、系统版本与相关截图，能帮我们更快定位。涉及账号安全（邮箱、手机号、密码）的问题会优先处理。
            </p>

            <div className="mt-6 rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/[0.05] px-4 py-3.5">
              <div className="text-[13px] font-medium text-[#1d1d1f]">申请内测</div>
              <p className="mt-1 text-[13px] leading-[1.7] text-[#424245]">
                HostBox 暂未上架应用市场。想先体验 iPhone 或 Android 版本，可写信到{" "}
                <a className="font-medium text-[#0066cc] hover:underline" href={invite}>vhsys@virtheart.com</a>
                ，注明设备型号即可。
              </p>
            </div>
          </section>

          <div className="h-fit rounded-2xl border border-black/[0.07] bg-white p-6">
            <div className="text-[15px] font-medium text-[#1d1d1f]">其他联系方式</div>
            <dl className="mt-4 space-y-4 text-[13px]">
              <div>
                <dt className="text-[#86868b]">支持邮箱</dt>
                <dd className="mt-1 font-medium text-[#1d1d1f]">support@virtheart.com</dd>
              </div>
              <div>
                <dt className="text-[#86868b]">内测申请</dt>
                <dd className="mt-1 font-medium text-[#1d1d1f]">vhsys@virtheart.com</dd>
              </div>
              <div>
                <dt className="text-[#86868b]">工作时间</dt>
                <dd className="mt-1 font-medium text-[#1d1d1f]">工作日 10:00 – 19:00</dd>
              </div>
              <div>
                <dt className="text-[#86868b]">回复时效</dt>
                <dd className="mt-1 font-medium text-[#1d1d1f]">一般 24 小时内</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </Shell>
  );
}
