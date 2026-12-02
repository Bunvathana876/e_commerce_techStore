"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
} from "lucide-react";
import { authApi } from "@/lib/api";

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your work email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address (for example, name@company.com).";
  }
  return undefined;
}

function ForgotPasswordFormInner() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  const emailInputRef = useRef<HTMLInputElement>(null);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (error) setError(null);
    if (fieldError) {
      setFieldError(validateEmail(value));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmittedMessage(null);
    setDevResetUrl(null);

    const validationError = validateEmail(email);
    if (validationError) {
      setFieldError(validationError);
      emailInputRef.current?.focus();
      return;
    }

    setFieldError(undefined);
    const trimmed = email.trim();
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(trimmed);
      setSubmittedMessage(
        res.message ||
          "If an account exists for this email address, password reset instructions have been sent."
      );
      if (res.data?.reset_url) {
        setDevResetUrl(res.data.reset_url);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process password reset request. Try again shortly."
      );
    } finally {
      setLoading(false);
    }
  };

  const signInHref = email.trim()
    ? `/login?email=${encodeURIComponent(email.trim())}`
    : "/login";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={signInHref}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#525866] hover:text-[#14171F] transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

      <div className="space-y-3">
        <div className="w-10 h-10 rounded-[11px] bg-[#F1F0FF] border border-[#E2DFFF] text-[#5B4FE9] flex items-center justify-center">
          <Mail size={18} aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#14171F]">
            Reset your password
          </h1>
          <p className="text-[13.5px] leading-relaxed text-[#525866]">
            Enter your administrator or seller email address and we will send a
            single-use password reset link.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[12px] bg-rose-50/90 border border-rose-200 px-3.5 py-3 text-[12.5px] text-rose-800 flex items-start gap-2.5"
        >
          <AlertCircle
            size={16}
            className="shrink-0 mt-0.5 text-rose-600"
            aria-hidden="true"
          />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {submittedMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            className="rounded-[14px] bg-[#E8F8EE] border border-[#CBEED9] p-4 text-[#0F5132] flex items-start gap-3"
          >
            <CheckCircle2
              size={18}
              className="shrink-0 mt-0.5 text-[#12A150]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-[13.5px] font-semibold">Check your email inbox</p>
              <p className="text-[12.5px] leading-relaxed">{submittedMessage}</p>
            </div>
          </div>

          {devResetUrl && (
            <div className="rounded-[12px] bg-amber-50 border border-amber-200 p-3.5 text-[12px] text-amber-950 space-y-1.5">
              <p className="font-semibold">Local development reset link</p>
              <a
                href={devResetUrl}
                className="block text-[#5B4FE9] hover:text-[#4E43DC] underline break-all font-mono"
              >
                {devResetUrl}
              </a>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => {
                setSubmittedMessage(null);
                setDevResetUrl(null);
              }}
              className="text-[12.5px] font-semibold text-[#525866] hover:text-[#14171F] transition-colors cursor-pointer"
            >
              Send another link
            </button>
            <Link
              href={signInHref}
              className="text-[12.5px] font-semibold text-[#5B4FE9] hover:text-[#4E43DC] hover:underline"
            >
              Return to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="reset-email"
              className="block text-[13px] font-semibold text-[#14171F]"
            >
              Work email
            </label>
            <input
              ref={emailInputRef}
              id="reset-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="done"
              required
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              onBlur={() => {
                if (email.length > 0) {
                  setFieldError(validateEmail(email));
                }
              }}
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? "reset-email-error" : undefined}
              placeholder="name@bluepanda.store"
              className={`w-full h-11 rounded-[11px] bg-white px-3.5 text-base sm:text-[14px] text-[#14171F] placeholder:text-[#9CA3B4] border transition-[border-color,box-shadow] focus:outline-none ${
                fieldError
                  ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                  : "border-[#CBD2DF] hover:border-[#B4BDCE] focus:border-[#5B4FE9] focus:ring-3 focus:ring-[#5B4FE9]/15"
              }`}
            />
            {fieldError && (
              <p
                id="reset-email-error"
                className="text-[12px] font-medium text-rose-600"
              >
                {fieldError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-[11px] bg-[#5B4FE9] hover:bg-[#4E43DC] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[14px] font-semibold shadow-[0_6px_16px_-3px_rgba(91,79,233,0.35)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                <span>Sending reset link…</span>
              </>
            ) : (
              "Send reset link"
            )}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ManagementForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-[#8C93A3]">
          <Loader2
            size={22}
            className="animate-spin text-[#5B4FE9]"
            aria-hidden="true"
          />
          <span className="text-xs font-medium">Loading password recovery…</span>
        </div>
      }
    >
      <ForgotPasswordFormInner />
    </Suspense>
  );
}
