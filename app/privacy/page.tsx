import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/LegalDocumentView";
import { PageHead, Shell } from "@/components/SiteChrome";
import { DEFAULT_PRIVACY } from "@/lib/legal";

export const metadata: Metadata = {
  title: "隐私政策 · HostBox",
  description: "HostBox 如何收集、使用、存储与保护你的个人信息，以及你享有的权利。",
};

export default function Page() {
  const doc = DEFAULT_PRIVACY;
  return (
    <Shell>
      <div className="mx-auto max-w-[1080px] px-6">
        <PageHead eyebrow="法律条款" title={doc.title} lead={`生效日期：${doc.effective}`} />
        <LegalDocumentView doc={doc} />
      </div>
    </Shell>
  );
}
