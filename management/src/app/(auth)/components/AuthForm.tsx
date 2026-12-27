"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { authApi } from "@/lib/api";
import {
  getSafeRoleDestination,
  logout,
  saveAuthSession,
} from "@/lib/auth";
import { STOREFRONT_URL } from "@/lib/config";
import { validateManagementSession } from "@/lib/management-session";

interface FieldErrors {
  email?: string;
  password?: string;
}

function validateEmailField(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your email address";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address, such as name@company.com";
  }
  return undefined;
}

function validatePasswordField(value: string): string | undefined {
  if (!value) return "Enter your password";
  return undefined;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const sessionExpired = searchParams.get("expired") === "true";
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [customerRoleBlocked, setCustomerRoleBlocked] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    void validateManagementSession().then((user) => {
      if (!cancelled && user) {
        router.replace(getSafeRoleDestination(user.role, redirectParam));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router, redirectParam]);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (errorMessage) {
      setErrorMessage(null);
      setCustomerRoleBlocked(false);
    }
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({
        ...prev,
        email: validateEmailField(value),
      }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (errorMessage) {
      setErrorMessage(null);
      setCustomerRoleBlocked(false);
    }
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({
        ...prev,
        password: validatePasswordField(value),
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setCustomerRoleBlocked(false);

    const nextErrors: FieldErrors = {
      email: validateEmailField(email),
      password: validatePasswordField(password),
    };

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      if (nextErrors.email) {
        emailInputRef.current?.focus();
      } else if (nextErrors.password) {
        passwordInputRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const normalizedEmail = email.trim();
      const res = await authApi.login({
        email: normalizedEmail,
        password,
      });
      const userRole = (res.data?.user?.role || "").toLowerCase().trim();
      if (!res.data.user.is_active) {
        logout();
        setErrorMessage(
          "This account is inactive. Contact your administrator to restore access."
        );
        return;
      }
      if (!["admin", "seller"].includes(userRole)) {
        logout();
        setCustomerRoleBlocked(true);
        setErrorMessage(
          "This account does not have administrator or seller access."
        );
        return;
      }
      saveAuthSession(res.data.access_token, res.data.user);
      router.push(getSafeRoleDestination(res.data.user.role, redirectParam));
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Check your email and password and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const forgotPasswordHref = email.trim()
    ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
    : "/forgot-password";

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1
          id="login-heading"
          className="text-[22px] leading-[1.25] font-semibold tracking-[-0.01em] text-[#111827]"
        >
          Sign in
        </h1>
        <p className="text-[14px] leading-[1.5] text-[#4B5565]">
          Sign in with your administrator or seller account
        </p>
      </div>

      {sessionExpired && !errorMessage && (
        <div
          role="status"
          className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-3 flex items-center gap-2.5 text-[13px] leading-[1.45] text-[#334155]"
        >
          <Clock
            size={16}
            strokeWidth={1.75}
            className="shrink-0 text-[#64748B]"
            aria-hidden="true"
          />
          <span>Session expired. Sign in again to continue</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-3 text-[13px] text-[#991B1B] space-y-2"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              size={16}
              strokeWidth={1.75}
              className="shrink-0 mt-0.5 text-[#DC2626]"
              aria-hidden="true"
            />
            <span className="leading-[1.45]">{errorMessage}</span>
          </div>
          {customerRoleBlocked && (
            <div className="pl-6">
              <a
                href={STOREFRONT_URL}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2347A6] hover:text-[#1B398A] hover:underline"
              >
                Open customer storefront
                <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}

      <form
        aria-labelledby="login-heading"
        method="post"
        action="/login"
        className="space-y-4"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-[13px] font-medium text-[#111827]"
          >
            Email
          </label>
          <input
            ref={emailInputRef}
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="next"
            required
            value={email}
            onChange={(e) => handleEmailChange(e.target.value)}
            onBlur={() => {
              if (email.length > 0) {
                setFieldErrors((prev) => ({
                  ...prev,
                  email: validateEmailField(email),
                }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            placeholder="you@company.com"
            className={`bp-auth-input w-full h-12 sm:h-11 rounded-[10px] bg-white px-3.5 text-[16px] sm:text-[14px] text-[#111827] placeholder:text-[#94A3B8] border transition-[border-color,box-shadow] duration-150 focus:outline-none ${
              fieldErrors.email
                ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-3 focus:ring-[#DC2626]/14"
                : "border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#2347A6] focus:ring-3 focus:ring-[#2347A6]/14"
            }`}
          />
          {fieldErrors.email && (
            <p
              id="login-email-error"
              className="text-[12px] font-medium text-[#DC2626]"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-[13px] font-medium text-[#111827]"
            >
              Password
            </label>
            <Link
              href={forgotPasswordHref}
              className="text-[13px] font-medium text-[#4B5565] hover:text-[#111827] transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          <div className="relative">
            <input
              ref={passwordInputRef}
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="done"
              maxLength={128}
              required
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onBlur={() => {
                if (password.length > 0) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: validatePasswordField(password),
                  }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password ? "login-password-error" : undefined
              }
              placeholder="Enter your password"
              className={`bp-auth-input w-full h-12 sm:h-11 rounded-[10px] bg-white pl-3.5 pr-11 text-[16px] sm:text-[14px] text-[#111827] placeholder:text-[#94A3B8] border transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                fieldErrors.password
                  ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-3 focus:ring-[#DC2626]/14"
                  : "border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#2347A6] focus:ring-3 focus:ring-[#2347A6]/14"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-0 top-0 w-12 h-12 sm:w-11 sm:h-11 rounded-r-[10px] flex items-center justify-center text-[#64748B] hover:text-[#111827] transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>

          {fieldErrors.password && (
            <p
              id="login-password-error"
              className="text-[12px] font-medium text-[#DC2626]"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div className="pt-1">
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
                <span>Signing in…</span>
              </>
            ) : (
              "Sign in"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AuthForm() {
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
      <LoginFormInner />
    </Suspense>
  );
}
