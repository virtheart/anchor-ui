import Image from "next/image";
import { Suspense } from "react";

import { AdminShell } from "../components/admin-shell";

function ShellFallback() {
  return (
    <div className="vh-boot">
      <div className="vh-boot-mark">
        <Image src="/virtheart/anchor-logo.png" alt="" width={48} height={48} priority />
      </div>
      <div className="vh-boot-title">正在加载后台</div>
      <div className="vh-spinner" />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
