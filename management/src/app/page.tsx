"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { validateManagementSession } from "@/lib/management-session";

export default function ManagementRootPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    void validateManagementSession().then((user) => {
      if (cancelled) return;
      router.replace(user?.role === "admin" ? "/admin/dashboard" : user?.role === "seller" ? "/seller" : "/login");
    });
    return () => { cancelled = true; };
  }, [router]);

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#F4F5F8]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-3 border-[#5B4FE9] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-[#8C93A3] tracking-wide">
          Routing to Portal…
        </p>
      </div>
    </div>
  );
}
