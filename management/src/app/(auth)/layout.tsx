import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { STOREFRONT_URL } from "@/lib/config";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#F4F6FA] flex flex-col justify-start sm:justify-center items-center px-4 py-6 sm:px-6 sm:py-12">
      <div className="w-full max-w-[408px]">
        <main className="rounded-[20px] bg-[#E9EEF5]/80 p-1.5 border border-[#DFE5EF]">
          <div className="rounded-[14px] bg-white border border-[#E3E7F0] p-6 sm:p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-6px_rgba(15,23,42,0.06)]">
            <div className="flex items-center gap-2 pb-5 mb-6 border-b border-[#EEF1F6]">
              <Image
                src="/images/logo_panda_blue.png"
                alt="Blue Panda"
                width={36}
                height={36}
                priority
                className="w-9 h-9 object-contain shrink-0 -ml-1"
              />
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#111827] whitespace-nowrap">
                  Blue Panda
                </span>
                <span className="text-[#CBD5E1] shrink-0" aria-hidden="true">
                  /
                </span>
                <span className="text-[13px] font-normal text-[#64748B] truncate">
                  Management
                </span>
              </div>
            </div>

            {children}
          </div>
        </main>

        <footer className="mt-4 px-2 flex items-center justify-between gap-4 text-[12px] text-[#64748B]">
          <span>Authorized staff &amp; sellers</span>
          <a
            href={STOREFRONT_URL}
            className="inline-flex items-center gap-1 font-medium text-[#4B5565] hover:text-[#111827] transition-colors"
          >
            Storefront
            <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </a>
        </footer>
      </div>
    </div>
  );
}
