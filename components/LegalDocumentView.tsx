import type { ReactNode } from "react";

import type { LegalDoc } from "@/lib/legal";

/** 只支持 ## / ### 小标题、- 列表与空行分段：正文以文本节点渲染，后台粘贴的内容不会变成 HTML。 */
export function renderLegalBody(md: string): ReactNode[] {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (!list.length) return;
    out.push(
      <ul key={`ul-${out.length}`} className="my-4 list-disc space-y-1.5 pl-6">
        {list.map((item, i) => <li key={i}>{item}</li>)}
      </ul>,
    );
    list = [];
  };
  for (const raw of md.split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (line.startsWith("### ")) {
      flush();
      out.push(<h3 key={`h3-${out.length}`} className="mt-8 text-[17px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">{line.slice(4)}</h3>);
    } else if (line.startsWith("## ")) {
      flush();
      out.push(<h2 key={`h2-${out.length}`} className="mt-12 text-[22px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">{line.slice(3)}</h2>);
    } else if (line.startsWith("- ")) {
      list.push(line.slice(2));
    } else {
      flush();
      out.push(<p key={`p-${out.length}`} className="mt-4">{line}</p>);
    }
  }
  flush();
  return out;
}

export function LegalDocumentView({ doc }: { doc: LegalDoc }) {
  return (
    <article className="max-w-3xl py-14 text-[16px] leading-[1.8] text-[#424245]">
      {renderLegalBody(doc.body)}
    </article>
  );
}
