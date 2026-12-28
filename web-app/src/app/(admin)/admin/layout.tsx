"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getCurrentUser, isLoggedIn } from "@/lib/auth";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      if (!isLoggedIn()) {
        setReady(false);
        const currentPath =
          typeof window !== "undefined"
            ? window.location.pathname
            : "/admin/dashboard";
        router.replace(`/login?redirect=${encodeURIComponent(currentPath)}`);
        return;
      }

      const user = getCurrentUser();
      const role = (user?.role || "").toLowerCase().trim();

      if (role === "admin") {
        setReady(true);
      } else if (role === "seller") {
        setReady(false);
        router.replace("/seller");
      } else {
        setReady(false);
        router.replace("/account");
      }
    };

    checkAuth();

    window.addEventListener("auth-changed", checkAuth);
    return () => window.removeEventListener("auth-changed", checkAuth);
  }, [router]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">
            Verifying administrator access…
          </p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout role="admin" title="Admin Dashboard">
      {children}
    </DashboardLayout>
  );
}
