"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
} from "lucide-react";
import { authApi } from "@/lib/api";

interface ResetFieldErrors {
  newPassword?: string;
  confirmPassword?: string;
}

function validateNewPassword(value: string): string | undefined {
  if (!value) return "Enter a new password.";
  if (value.length < 8) return "Password must be at least 8 characters long.";
  if (value.length > 128) return "Password must not exceed 128 characters.";
  if (value.trim().length === 0) return "Password cannot consist only of spaces.";
  if (new Set(value).size === 1) {
    return "Choose a stronger password without repeating a single character.";
  }
  return undefined;
}

function ResetPasswordFormContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [checking, setChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ResetFieldErrors>({});
  const [completed, setCompleted] = useState(false);

  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const checkToken = async () => {
      if (!token) {
        if (active) {
          setTokenValid(false);
          setChecking(false);
        }
        return;
      }
      try {
        const res = await authApi.validateResetToken(token);
        if (active) {
          setTokenValid(Boolean(res.data?.valid));
        }
      } catch {
        if (active) {
          setTokenValid(false);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    };
    void checkToken();
    return () => {
      active = false;
    };
  }, [token]);

  const handleNewPasswordChange = (value: string) => {
    setNewPassword(value);
    if (error) setError(null);
    if (fieldErrors.newPassword || fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({
        newPassword: prev.newPassword ? validateNewPassword(value) : undefined,
        confirmPassword:
          prev.confirmPassword && confirmPassword
            ? value !== confirmPassword
              ? "Passwords do not match."
              : undefined
            : prev.confirmPassword,
      }));
    }
  };

  const handleConfirmPasswordChange = (value: string) => {
    setConfirmPassword(value);
    if (error) setError(null);
    if (fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({
        ...prev,
        confirmPassword:
          value !== newPassword ? "Passwords do not match." : undefined,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const nextErrors: ResetFieldErrors = {
      newPassword: validateNewPassword(newPassword),
      confirmPassword: !confirmPassword
        ? "Confirm your new password."
        : newPassword !== confirmPassword
        ? "Passwords do not match."
        : undefined,
    };

    if (nextErrors.newPassword || nextErrors.confirmPassword) {
      setFieldErrors(nextErrors);
      if (nextErrors.newPassword) {
        newPasswordRef.current?.focus();
      } else if (nextErrors.confirmPassword) {
        confirmPasswordRef.current?.focus();
      }
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await authApi.resetPassword({ token, new_password: newPassword });
      setCompleted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reset password. Request a fresh reset link."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#525866] hover:text-[#14171F] transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>

      <div className="space-y-3">
        <div className="w-10 h-10 rounded-[11px] bg-[#F1F0FF] border border-[#E2DFFF] text-[#5B4FE9] flex items-center justify-center">
          <KeyRound size={18} aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#14171F]">
            Set a new password
          </h1>
          <p className="text-[13.5px] leading-relaxed text-[#525866]">
            Choose a strong password for your Blue Panda Management account.
          </p>
        </div>
      </div>

      {checking ? (
        <div className="rounded-[14px] bg-[#F8F9FB] border border-[#ECEDF2] py-10 px-4 flex flex-col items-center justify-center text-[#525866] text-[13px] gap-2.5">
          <Loader2
            size={21}
            className="animate-spin text-[#5B4FE9]"
            aria-hidden="true"
          />
          <span>Verifying reset link…</span>
        </div>
      ) : completed ? (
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
              <p className="text-[13.5px] font-semibold">Password updated</p>
              <p className="text-[12.5px] leading-relaxed">
                Previous sessions have been revoked. Sign in with your new
                password to open your workspace.
              </p>
            </div>
          </div>

          <Link
            href="/login"
            className="w-full h-11 rounded-[11px] bg-[#5B4FE9] hover:bg-[#4E43DC] text-white text-[14px] font-semibold shadow-[0_6px_16px_-3px_rgba(91,79,233,0.35)] flex items-center justify-center transition-colors"
          >
            Sign in to Management
          </Link>
        </div>
      ) : !tokenValid ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="rounded-[14px] bg-rose-50/90 border border-rose-200 p-4 text-rose-800 flex items-start gap-3"
          >
            <AlertCircle
              size={18}
              className="shrink-0 mt-0.5 text-rose-600"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-[13.5px] font-semibold">
                Reset link invalid or expired
              </p>
              <p className="text-[12.5px] leading-relaxed">
                This password reset token has expired, already been used, or is
                incomplete. Request a fresh link to continue.
              </p>
            </div>
          </div>

          <Link
            href="/forgot-password"
            className="w-full h-11 rounded-[11px] bg-[#5B4FE9] hover:bg-[#4E43DC] text-white text-[14px] font-semibold shadow-[0_6px_16px_-3px_rgba(91,79,233,0.35)] flex items-center justify-center transition-colors"
          >
            Request a new reset link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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

          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="block text-[13px] font-semibold text-[#14171F]"
            >
              New password
            </label>
            <div className="relative">
              <input
                ref={newPasswordRef}
                id="new-password"
                name="new-password"
                type={showNewPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="next"
                value={newPassword}
                onChange={(e) => handleNewPasswordChange(e.target.value)}
                onBlur={() => {
                  if (newPassword.length > 0) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      newPassword: validateNewPassword(newPassword),
                    }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.newPassword)}
                aria-describedby={
                  fieldErrors.newPassword
                    ? "new-password-error"
                    : "new-password-hint"
                }
                placeholder="Minimum 8 characters"
                className={`w-full h-11 rounded-[11px] bg-white pl-3.5 pr-11 text-base sm:text-[14px] text-[#14171F] placeholder:text-[#9CA3B4] border transition-[border-color,box-shadow] focus:outline-none ${
                  fieldErrors.newPassword
                    ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                    : "border-[#CBD2DF] hover:border-[#B4BDCE] focus:border-[#5B4FE9] focus:ring-3 focus:ring-[#5B4FE9]/15"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-pressed={showNewPassword}
                aria-label={
                  showNewPassword ? "Hide new password" : "Show new password"
                }
                className="absolute right-0 top-0 w-11 h-11 rounded-r-[11px] flex items-center justify-center text-[#6B7280] hover:text-[#14171F] transition-colors cursor-pointer"
              >
                {showNewPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.newPassword ? (
              <p
                id="new-password-error"
                className="text-[12px] font-medium text-rose-600"
              >
                {fieldErrors.newPassword}
              </p>
            ) : (
              <p id="new-password-hint" className="text-[12px] text-[#6B7280]">
                Use 8 or more characters. Avoid common or single-character
                passwords.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="block text-[13px] font-semibold text-[#14171F]"
            >
              Confirm new password
            </label>
            <div className="relative">
              <input
                ref={confirmPasswordRef}
                id="confirm-password"
                name="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                enterKeyHint="done"
                value={confirmPassword}
                onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                onBlur={() => {
                  if (confirmPassword.length > 0) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      confirmPassword:
                        confirmPassword !== newPassword
                          ? "Passwords do not match."
                          : undefined,
                    }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? "confirm-password-error"
                    : undefined
                }
                placeholder="Re-enter your new password"
                className={`w-full h-11 rounded-[11px] bg-white pl-3.5 pr-11 text-base sm:text-[14px] text-[#14171F] placeholder:text-[#9CA3B4] border transition-[border-color,box-shadow] focus:outline-none ${
                  fieldErrors.confirmPassword
                    ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-500/15"
                    : "border-[#CBD2DF] hover:border-[#B4BDCE] focus:border-[#5B4FE9] focus:ring-3 focus:ring-[#5B4FE9]/15"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-pressed={showConfirmPassword}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                className="absolute right-0 top-0 w-11 h-11 rounded-r-[11px] flex items-center justify-center text-[#6B7280] hover:text-[#14171F] transition-colors cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p
                id="confirm-password-error"
                className="text-[12px] font-medium text-rose-600"
              >
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-[11px] bg-[#5B4FE9] hover:bg-[#4E43DC] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[14px] font-semibold shadow-[0_6px_16px_-3px_rgba(91,79,233,0.35)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                <span>Updating password…</span>
              </>
            ) : (
              "Update password"
            )}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ManagementResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-[#8C93A3]">
          <Loader2
            size={22}
            className="animate-spin text-[#5B4FE9]"
            aria-hidden="true"
          />
          <span className="text-xs font-medium">Loading password reset…</span>
        </div>
      }
    >
      <ResetPasswordFormContent />
    </Suspense>
  );
}
