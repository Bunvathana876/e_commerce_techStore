"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { authApi } from "@/lib/api";
import {
  getSafeRoleDestination,
  logout,
  saveAuthSession,
} from "@/lib/auth";
import { STOREFRONT_URL } from "@/lib/config";
import { validateManagementSession } from "@/lib/management-session";

type Mode = "login" | "register";

interface AuthFormProps {
  mode: Mode;
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

function validateNameField(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your full name.";
  if (trimmed.length < 2) return "Full name must be at least 2 characters.";
  return undefined;
}

function validateEmailField(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your work email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address (for example, name@company.com).";
  }
  return undefined;
}

function validatePasswordField(value: string, mode: Mode): string | undefined {
  if (!value) return "Enter your password.";
  if (mode === "register") {
    if (value.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (value.length > 128) {
      return "Password must not exceed 128 characters.";
    }
    if (value.trim().length === 0) {
      return "Password cannot consist only of spaces.";
    }
    if (new Set(value).size === 1) {
      return "Choose a stronger password without repeating a single character.";
    }
  }
  return undefined;
}

function buildModeHref(targetMode: Mode, redirectParam: string | null, email?: string): string {
  const params = new URLSearchParams();
  if (redirectParam) params.set("redirect", redirectParam);
  if (email && email.trim()) params.set("email", email.trim());
  const qs = params.toString();
  const base = targetMode === "login" ? "/login" : "/register";
  return qs ? `${base}?${qs}` : base;
}

function AuthFormInner({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const sessionExpired = searchParams.get("expired") === "true";
  const initialEmail = searchParams.get("email") || "";

  const isLogin = mode === "login";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [customerRoleBlocked, setCustomerRoleBlocked] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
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

  const handleNameChange = (value: string) => {
    setName(value);
    if (errorMessage) setErrorMessage(null);
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({
        ...prev,
        name: validateNameField(value),
      }));
    }
  };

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
        password: validatePasswordField(value, mode),
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setCustomerRoleBlocked(false);

    const nextErrors: FieldErrors = {
      name: isLogin ? undefined : validateNameField(name),
      email: validateEmailField(email),
      password: validatePasswordField(password, mode),
    };

    if (nextErrors.name || nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      if (nextErrors.name) {
        nameInputRef.current?.focus();
      } else if (nextErrors.email) {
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
      if (isLogin) {
        const res = await authApi.login({
          email: normalizedEmail,
          password,
        });
        const userRole = (res.data?.user?.role || "").toLowerCase().trim();
        if (!res.data.user.is_active) {
          logout();
          setErrorMessage(
            "This account is currently inactive. Contact a platform administrator to restore access."
          );
          return;
        }
        if (!["admin", "seller"].includes(userRole)) {
          logout();
          setCustomerRoleBlocked(true);
          setErrorMessage(
            "Access denied: This account does not have Administrator or Seller permissions."
          );
          return;
        }
        saveAuthSession(res.data.access_token, res.data.user);
        router.push(getSafeRoleDestination(res.data.user.role, redirectParam));
      } else {
        const res = await authApi.register({
          name: name.trim(),
          email: normalizedEmail,
          password,
        });
        const userRole = (res.data?.user?.role || "").toLowerCase().trim();
        if (["admin", "seller"].includes(userRole) && res.data.user.is_active) {
          saveAuthSession(res.data.access_token, res.data.user);
          router.push(getSafeRoleDestination(res.data.user.role, redirectParam));
          return;
        }
        logout();
        setRegisteredEmail(res.data?.user?.email || normalizedEmail);
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Authentication failed. Check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isLogin && registeredEmail) {
    return (
      <div className="space-y-6">
        <div className="rounded-[18px] bg-[#F8F9FB] border border-[#E5E8F0] p-6 space-y-4">
          <div className="w-11 h-11 rounded-[12px] bg-[#E8F8EE] border border-[#CBEED9] text-[#12A150] flex items-center justify-center">
            <CheckCircle2 size={21} aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#14171F]">
              Account created
            </h1>
            <p className="text-[13.5px] leading-relaxed text-[#525866]">
              Your account{" "}
              <span className="font-semibold text-[#14171F] break-all">
                {registeredEmail}
              </span>{" "}
              has been registered.
            </p>
          </div>

          <div className="rounded-[12px] bg-white border border-[#ECEDF2] p-3.5 text-[12.5px] leading-relaxed text-[#525866] space-y-1">
            <p className="font-semibold text-[#14171F]">
              Next step: Workspace role assignment
            </p>
            <p>
              New accounts start with standard customer permissions. Ask an
              administrator to assign your account the{" "}
              <strong className="font-semibold text-[#14171F]">Admin</strong> or{" "}
              <strong className="font-semibold text-[#14171F]">Seller</strong>{" "}
              role before signing in to the Management Console.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <Link
            href={buildModeHref("login", redirectParam, registeredEmail)}
            className="w-full h-11 rounded-[12px] bg-[#5B4FE9] hover:bg-[#4E43DC] text-white text-[14px] font-semibold shadow-[0_6px_16px_-3px_rgba(91,79,233,0.35)] flex items-center justify-center transition-colors"
          >
            Continue to Sign In
          </Link>

          <a
            href={STOREFRONT_URL}
            className="w-full h-11 rounded-[12px] bg-white hover:bg-[#F8F9FB] border border-[#D5D9E2] text-[#14171F] text-[13.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            Open Customer Storefront
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    );
  }

  const forgotPasswordHref = email.trim()
    ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
    : "/forgot-password";

  return (
    <div className="space-y-6">
      {/* Segmented Mode Switcher */}
      <nav
        aria-label="Authentication mode"
        className="p-1 rounded-[12px] bg-[#F6F7FA] border border-[#ECEDF2] grid grid-cols-2 gap-1"
      >
        <Link
          href={buildModeHref("login", redirectParam)}
          aria-current={isLogin ? "page" : undefined}
          className={`h-9 rounded-[9px] text-[13px] font-semibold flex items-center justify-center transition-colors ${
            isLogin
              ? "bg-white text-[#14171F] border border-[#E5E7EF] shadow-[0_1px_2px_rgba(15,23,42,0.05)]"
              : "text-[#525866] hover:text-[#14171F]"
          }`}
        >
          Sign in
        </Link>
        <Link
          href={buildModeHref("register", redirectParam)}
          aria-current={!isLogin ? "page" : undefined}
          className={`h-9 rounded-[9px] text-[13px] font-semibold flex items-center justify-center transition-colors ${
            !isLogin
              ? "bg-white text-[#14171F] border border-[#E5E7EF] shadow-[0_1px_2px_rgba(15,23,42,0.05)]"
              : "text-[#525866] hover:text-[#14171F]"
          }`}
        >
          Create account
        </Link>
      </nav>

      {/* Heading */}
      <div className="space-y-1.5">
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#14171F]">
          {isLogin ? "Sign in to Management" : "Create an account"}
        </h1>
        <p className="text-[13.5px] leading-relaxed text-[#525866]">
          {isLogin
            ? "Use your administrator or verified seller credentials to open your workspace."
            : "Register your work credentials to request administrator or seller workspace access."}
        </p>
      </div>

      {/* Session Expired Notice */}
      {isLogin && sessionExpired && !errorMessage && (
        <div
          role="status"
          className="rounded-[12px] bg-[#F8F9FB] border border-[#DFE3EC] px-3.5 py-3 flex items-start gap-2.5 text-[12.5px] text-[#374151]"
        >
          <Clock
            size={16}
            className="shrink-0 mt-0.5 text-[#5B4FE9]"
            aria-hidden="true"
          />
          <span>
            Your previous session expired. Sign in again to continue where you
            left off.
          </span>
        </div>
      )}

      {/* Role Provisioning Notice on Sign Up */}
      {!isLogin && (
        <div className="rounded-[12px] bg-[#F8F9FB] border border-[#E5E8F0] px-3.5 py-3 flex items-start gap-2.5 text-[12px] leading-relaxed text-[#525866]">
          <ShieldAlert
            size={16}
            className="shrink-0 mt-0.5 text-[#5B4FE9]"
            aria-hidden="true"
          />
          <span>
            New accounts require <strong className="font-semibold text-[#14171F]">Admin</strong> or{" "}
            <strong className="font-semibold text-[#14171F]">Seller</strong> role
            assignment by a platform administrator before workspace sign-in.
          </span>
        </div>
      )}

      {/* Form Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] bg-rose-50/90 border border-rose-200 px-3.5 py-3 text-[12.5px] text-rose-800 space-y-2"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              size={16}
              className="shrink-0 mt-0.5 text-rose-600"
              aria-hidden="true"
            />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
          {customerRoleBlocked && (
            <div className="pl-6 pt-0.5">
              <a
                href={STOREFRONT_URL}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5B4FE9] hover:text-[#4E43DC] hover:underline"
              >
                Continue to Customer Storefront
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Active Single Form */}
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        {!isLogin && (
          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="block text-[13px] font-semibold text-[#14171F]"
            >
              Full name
            </label>
            <input
              ref={nameInputRef}
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              onBlur={() => {
                if (name.length > 0) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    name: validateNameField(name),
                  }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
              placeholder="Sokha Chan"
              className={`w-full h-11 rounded-[11px] bg-white px-3.5 text-base sm:text-[14px] text-[#14171F] placeholder:text-[#9CA3B4] border transition-[border-color,box-shadow] focus:outline-none ${
                fieldErrors.name
                  ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                  : "border-[#CBD2DF] hover:border-[#B4BDCE] focus:border-[#5B4FE9] focus:ring-3 focus:ring-[#5B4FE9]/15"
              }`}
            />
            {fieldErrors.name && (
              <p
                id="register-name-error"
                className="text-[12px] font-medium text-rose-600"
              >
                {fieldErrors.name}
              </p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor={isLogin ? "login-email" : "register-email"}
            className="block text-[13px] font-semibold text-[#14171F]"
          >
            Work email
          </label>
          <input
            ref={emailInputRef}
            id={isLogin ? "login-email" : "register-email"}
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
            aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
            placeholder="name@bluepanda.store"
            className={`w-full h-11 rounded-[11px] bg-white px-3.5 text-base sm:text-[14px] text-[#14171F] placeholder:text-[#9CA3B4] border transition-[border-color,box-shadow] focus:outline-none ${
              fieldErrors.email
                ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                : "border-[#CBD2DF] hover:border-[#B4BDCE] focus:border-[#5B4FE9] focus:ring-3 focus:ring-[#5B4FE9]/15"
            }`}
          />
          {fieldErrors.email && (
            <p
              id="auth-email-error"
              className="text-[12px] font-medium text-rose-600"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={isLogin ? "login-password" : "register-password"}
              className="block text-[13px] font-semibold text-[#14171F]"
            >
              Password
            </label>
            {isLogin && (
              <Link
                href={forgotPasswordHref}
                className="text-[12.5px] font-semibold text-[#5B4FE9] hover:text-[#4E43DC] hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>

          <div className="relative">
            <input
              ref={passwordInputRef}
              id={isLogin ? "login-password" : "register-password"}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isLogin ? "current-password" : "new-password"}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              enterKeyHint="done"
              minLength={isLogin ? undefined : 8}
              maxLength={128}
              required
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              onBlur={() => {
                if (password.length > 0) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: validatePasswordField(password, mode),
                  }));
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={
                fieldErrors.password
                  ? "auth-password-error"
                  : !isLogin
                  ? "register-password-hint"
                  : undefined
              }
              placeholder={isLogin ? "Enter your password" : "Minimum 8 characters"}
              className={`w-full h-11 rounded-[11px] bg-white pl-3.5 pr-11 text-base sm:text-[14px] text-[#14171F] placeholder:text-[#9CA3B4] border transition-[border-color,box-shadow] focus:outline-none ${
                fieldErrors.password
                  ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                  : "border-[#CBD2DF] hover:border-[#B4BDCE] focus:border-[#5B4FE9] focus:ring-3 focus:ring-[#5B4FE9]/15"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-0 top-0 w-11 h-11 rounded-r-[11px] flex items-center justify-center text-[#6B7280] hover:text-[#14171F] transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff size={17} aria-hidden="true" />
              ) : (
                <Eye size={17} aria-hidden="true" />
              )}
            </button>
          </div>

          {fieldErrors.password ? (
            <p
              id="auth-password-error"
              className="text-[12px] font-medium text-rose-600"
            >
              {fieldErrors.password}
            </p>
          ) : !isLogin ? (
            <p
              id="register-password-hint"
              className="text-[12px] text-[#6B7280]"
            >
              Use 8 or more characters. Avoid common or single-character
              passwords.
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 mt-1 rounded-[11px] bg-[#5B4FE9] hover:bg-[#4E43DC] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[14px] font-semibold shadow-[0_6px_16px_-3px_rgba(91,79,233,0.35)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
              <span>{isLogin ? "Signing in…" : "Creating account…"}</span>
            </>
          ) : isLogin ? (
            "Sign in"
          ) : (
            "Create account"
          )}
        </button>
      </form>

      {/* Secondary Switch Prompt */}
      <p className="text-center text-[13px] text-[#525866] pt-1">
        {isLogin ? "Need workspace credentials?" : "Already have workspace access?"}{" "}
        <Link
          href={buildModeHref(isLogin ? "register" : "login", redirectParam)}
          className="font-semibold text-[#5B4FE9] hover:text-[#4E43DC] hover:underline"
        >
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}

export default function AuthForm({ mode }: AuthFormProps) {
  return (
    <Suspense
      fallback={
        <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-[#8C93A3]">
          <Loader2
            size={22}
            className="animate-spin text-[#5B4FE9]"
            aria-hidden="true"
          />
          <span className="text-xs font-medium">Loading authentication…</span>
        </div>
      }
    >
      <AuthFormInner mode={mode} />
    </Suspense>
  );
}
