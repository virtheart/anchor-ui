import type { Metadata } from "next";

import { LegalDocumentView } from "@/components/LegalDocumentView";
import { PageHead, Shell } from "@/components/SiteChrome";
import { DEFAULT_TERMS } from "@/lib/legal";

export const metadata: Metadata = {
  title: "服务条款 · HostBox",
  description: "HostBox 服务条款：账号、用户行为规范、知识产权、AI 助手、订阅付费与免责声明。",
};

export default function Page() {
  const doc = DEFAULT_TERMS;
  return (
    <Shell>
      <div className="mx-auto max-w-[1080px] px-6">
        <PageHead eyebrow="法律条款" title={doc.title} lead={`生效日期：${doc.effective}`} />
        <LegalDocumentView doc={doc} />
      </div>
    </Shell>
  );
}
