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
      router.replace(
        user?.role === "admin"
          ? "/admin/dashboard"
          : user?.role === "seller"
          ? "/seller"
          : "/login"
      );
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#F4F6FA]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-7 h-7 border-2 border-[#2347A6] border-t-transparent rounded-full animate-spin" />
        <p className="text-[13px] font-medium text-[#64748B]">
          Opening Management…
        </p>
      </div>
    </div>
  );
}
