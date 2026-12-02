import {
  ArrowUpRight,
  Lock,
  ScanBarcode,
  ShieldCheck,
  Store,
} from "lucide-react";
import { STOREFRONT_URL } from "@/lib/config";

const WORKSPACE_MODULES = [
  {
    title: "Admin Operations",
    route: "/admin",
    description:
      "Catalog taxonomy, seller onboarding, user permissions, promotions, and platform analytics.",
    icon: ShieldCheck,
    iconStyle: "bg-[#F1F0FF] text-[#5B4FE9] border-[#E3E0FF]",
  },
  {
    title: "Seller Center",
    route: "/seller",
    description:
      "Merchant inventory, variant pricing, order fulfillment, customer reviews, and payouts.",
    icon: Store,
    iconStyle: "bg-[#EEF5FF] text-[#2563EB] border-[#DCE9FF]",
  },
  {
    title: "Retail Point of Sale",
    route: "/admin/pos",
    description:
      "Barcode register, split tender, parked carts, shift reconciliation, and thermal receipts.",
    icon: ScanBarcode,
    iconStyle: "bg-[#E8F8EE] text-[#12A150] border-[#CBEED9]",
  },
] as const;

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#EEF0F5] p-0 lg:p-3 flex">
      <div className="w-full flex-1 bg-white lg:rounded-[24px] lg:border lg:border-[#E2E5EC] lg:shadow-[0_18px_50px_rgba(15,23,42,0.05)] flex flex-col lg:flex-row overflow-hidden">
        {/* Left Enterprise Context Column (Desktop) */}
        <aside
          aria-label="Blue Panda Management Console overview"
          className="hidden lg:flex lg:w-[46%] xl:w-[47%] flex-col justify-between bg-[#F8F9FB] border-r border-[#ECEDF2] p-9 xl:p-12 select-none"
        >
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/logo_panda_blue.png"
                alt="Blue Panda"
                width={36}
                height={36}
                className="w-9 h-9 rounded-[11px] border border-[#E2E5EC] bg-white object-cover shadow-2xs"
              />
              <div className="flex items-center gap-2.5">
                <span className="text-[15px] font-bold tracking-[-0.02em] text-[#14171F]">
                  Blue Panda
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F1F0FF] text-[#5B4FE9] border border-[#E2DFFF]">
                  Management Console
                </span>
              </div>
            </div>
          </div>

          {/* Center Operational Preview */}
          <div className="my-auto py-8 space-y-6 max-w-[460px]">
            <div className="space-y-2.5">
              <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#8C93A3]">
                Back-Office &amp; Merchant Workspace
              </p>
              <h2 className="text-[26px] xl:text-[28px] leading-[1.22] font-bold tracking-[-0.025em] text-[#14171F]">
                Catalog, fulfillment, and retail POS in one workspace
              </h2>
              <p className="text-[13.5px] leading-relaxed text-[#525866]">
                Role-isolated administration for platform staff and verified
                marketplace sellers.
              </p>
            </div>

            {/* Zentra-style Workspace Architecture Card */}
            <div className="bg-white rounded-[18px] border border-[#ECEDF2] shadow-[0_8px_28px_rgba(15,23,42,0.035)] p-4 space-y-2.5">
              <div className="flex items-center justify-between px-1 pb-1">
                <span className="text-[12px] font-semibold text-[#14171F]">
                  Authorized Modules
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E8F8EE] text-[#0F7B3E] text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#12A150]" />
                  Role-Verified Access
                </span>
              </div>

              {WORKSPACE_MODULES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.route}
                    className="rounded-[13px] bg-[#F8F9FB] border border-[#EFF0F5] p-3 flex items-start gap-3"
                  >
                    <div
                      className={`w-9 h-9 rounded-[10px] border flex items-center justify-center shrink-0 mt-0.5 ${item.iconStyle}`}
                    >
                      <Icon size={17} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13px] font-semibold text-[#14171F]">
                          {item.title}
                        </p>
                        <code className="text-[11px] font-medium text-[#6B7280] bg-white border border-[#E6E8EF] px-1.5 py-0.5 rounded-md">
                          {item.route}
                        </code>
                      </div>
                      <p className="text-[12px] leading-relaxed text-[#525866] mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Left Footer */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#ECEDF2]/80 text-[12px] text-[#8C93A3]">
            <span className="inline-flex items-center gap-1.5">
              <Lock size={13} className="text-[#8C93A3]" aria-hidden="true" />
              Isolated staff session storage
            </span>
            <a
              href={STOREFRONT_URL}
              className="inline-flex items-center gap-1 font-semibold text-[#525866] hover:text-[#5B4FE9] transition-colors"
            >
              Customer Storefront
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </aside>

        {/* Right Authentication Form Column */}
        <div className="flex-1 flex flex-col min-w-0 bg-white">
          {/* Compact Mobile Header (keeps inputs high above mobile keyboard) */}
          <header className="flex lg:hidden items-center justify-between px-4 sm:px-6 py-3 border-b border-[#ECEDF2] bg-[#F8F9FB]">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/logo_panda_blue.png"
                alt="Blue Panda"
                width={30}
                height={30}
                className="w-7.5 h-7.5 rounded-[9px] border border-[#E2E5EC] bg-white object-cover"
              />
              <span className="text-[14px] font-bold tracking-[-0.02em] text-[#14171F]">
                Blue Panda
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#F1F0FF] text-[#5B4FE9]">
                Console
              </span>
            </div>
            <a
              href={STOREFRONT_URL}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#525866] hover:text-[#5B4FE9] py-1.5 px-2 rounded-lg transition-colors"
            >
              Storefront
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </header>

          {/* Form Workspace */}
          <main className="flex-1 flex flex-col justify-start sm:justify-center items-center px-5 py-6 sm:px-10 sm:py-10">
            <div className="w-full max-w-[400px]">{children}</div>
          </main>

          {/* Subtle Bottom Bar */}
          <footer className="hidden sm:flex items-center justify-between px-8 py-4 border-t border-[#F2F3F7] text-[12px] text-[#8C93A3]">
            <span>Authorized administrators &amp; verified sellers</span>
            <a
              href={STOREFRONT_URL}
              className="inline-flex items-center gap-1 font-medium text-[#525866] hover:text-[#5B4FE9] transition-colors"
            >
              Looking to shop? Open Storefront
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </footer>
        </div>
      </div>
    </div>
  );
}
