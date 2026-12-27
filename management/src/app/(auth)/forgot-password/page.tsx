"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { authApi } from "@/lib/api";

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address, such as name@company.com";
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

  useEffect(() => {
    document.title = "Reset password | Blue Panda Management";
  }, []);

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
      <div className="space-y-1.5">
        <h1
          id="forgot-password-heading"
          className="text-[22px] leading-[1.25] font-semibold tracking-[-0.01em] text-[#111827]"
        >
          Reset password
        </h1>
        <p className="text-[14px] leading-[1.5] text-[#4B5565]">
          We will email you a single-use password reset link
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-3 text-[13px] text-[#991B1B] flex items-start gap-2.5"
        >
          <AlertCircle
            size={16}
            strokeWidth={1.75}
            className="shrink-0 mt-0.5 text-[#DC2626]"
            aria-hidden="true"
          />
          <span className="leading-[1.45]">{error}</span>
        </div>
      )}

      {submittedMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            className="rounded-[10px] bg-[#F0FDF4] border border-[#BBF7D0] p-4 text-[#166534] flex items-start gap-3"
          >
            <CheckCircle2
              size={16}
              strokeWidth={1.75}
              className="shrink-0 mt-0.5 text-[#16A34A]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-[13px] font-medium">Check your inbox</p>
              <p className="text-[13px] leading-[1.45] text-[#15803D]">
                {submittedMessage}
              </p>
            </div>
          </div>

          {devResetUrl && (
            <div className="rounded-[10px] bg-[#FFFBEB] border border-[#FDE68A] p-3.5 text-[12px] text-[#92400E] space-y-1.5">
              <p className="font-medium">Local development reset link</p>
              <a
                href={devResetUrl}
                className="block text-[#2347A6] hover:text-[#1B398A] underline break-all font-mono"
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
              className="text-[13px] font-medium text-[#4B5565] hover:text-[#111827] transition-colors cursor-pointer"
            >
              Send another link
            </button>
            <Link
              href={signInHref}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#2347A6] hover:text-[#1B398A] transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form
          aria-labelledby="forgot-password-heading"
          method="post"
          action="/forgot-password"
          onSubmit={handleSubmit}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <label
              htmlFor="reset-email"
              className="block text-[13px] font-medium text-[#111827]"
            >
              Email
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
              placeholder="you@company.com"
              className={`bp-auth-input w-full h-12 sm:h-11 rounded-[10px] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111827] placeholder:text-[#94A3B8] border transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                fieldError
                  ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-3 focus:ring-[#DC2626]/14"
                  : "border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#2347A6] focus:ring-3 focus:ring-[#2347A6]/14"
              }`}
            />
            {fieldError && (
              <p
                id="reset-email-error"
                className="text-[12px] font-medium text-[#DC2626]"
              >
                {fieldError}
              </p>
            )}
          </div>

          <div className="pt-1 space-y-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 sm:h-11 rounded-[10px] bg-[#2347A6] hover:bg-[#1B398A] active:bg-[#173075] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[14px] font-medium shadow-[0_1px_2px_rgba(15,23,42,0.10),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2
                    size={16}
                    strokeWidth={1.75}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Sending reset link…</span>
                </>
              ) : (
                "Send reset link"
              )}
            </button>

            <div className="text-center">
              <Link
                href={signInHref}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4B5565] hover:text-[#111827] py-1 transition-colors"
              >
                <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                Back to sign in
              </Link>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ManagementForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-10 flex flex-col items-center justify-center gap-2.5 text-[#64748B]">
          <Loader2
            size={20}
            strokeWidth={1.75}
            className="animate-spin text-[#2347A6]"
            aria-hidden="true"
          />
          <span className="text-[13px] font-normal">Loading…</span>
        </div>
      }
    >
      <ForgotPasswordFormInner />
    </Suspense>
  );
}
