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
  Loader2,
} from "lucide-react";
import { authApi } from "@/lib/api";

interface ResetFieldErrors {
  newPassword?: string;
  confirmPassword?: string;
}

function validateNewPassword(value: string): string | undefined {
  if (!value) return "Enter a new password";
  if (value.length < 8) return "Password must be at least 8 characters";
  if (value.length > 128) return "Password must not exceed 128 characters";
  if (value.trim().length === 0) return "Password cannot consist only of spaces";
  if (new Set(value).size === 1) {
    return "Choose a stronger password without repeating a single character";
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
    document.title = "Set new password | Blue Panda Management";
  }, []);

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
              ? "Passwords do not match"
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
          value !== newPassword ? "Passwords do not match" : undefined,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const nextErrors: ResetFieldErrors = {
      newPassword: validateNewPassword(newPassword),
      confirmPassword: !confirmPassword
        ? "Confirm your new password"
        : newPassword !== confirmPassword
        ? "Passwords do not match"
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
      <div className="space-y-1.5">
        <h1
          id="reset-password-heading"
          className="text-[22px] leading-[1.25] font-semibold tracking-[-0.01em] text-[#111827]"
        >
          Set new password
        </h1>
        <p className="text-[14px] leading-[1.5] text-[#4B5565]">
          Choose a new password for your Management account
        </p>
      </div>

      {checking ? (
        <div className="rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0] py-10 px-4 flex flex-col items-center justify-center text-[#4B5565] text-[13px] gap-2.5">
          <Loader2
            size={20}
            strokeWidth={1.75}
            className="animate-spin text-[#2347A6]"
            aria-hidden="true"
          />
          <span>Verifying reset link…</span>
        </div>
      ) : completed ? (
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
              <p className="text-[13px] font-medium">Password updated</p>
              <p className="text-[13px] leading-[1.45] text-[#15803D]">
                Previous sessions have been revoked. Sign in with your new
                password to continue.
              </p>
            </div>
          </div>

          <Link
            href="/login"
            className="w-full h-12 sm:h-11 rounded-[10px] bg-[#2347A6] hover:bg-[#1B398A] text-white text-[14px] font-medium shadow-[0_1px_2px_rgba(15,23,42,0.10),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center transition-colors"
          >
            Sign in
          </Link>
        </div>
      ) : !tokenValid ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] p-4 text-[#991B1B] flex items-start gap-3"
          >
            <AlertCircle
              size={16}
              strokeWidth={1.75}
              className="shrink-0 mt-0.5 text-[#DC2626]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-[13px] font-medium">
                Reset link invalid or expired
              </p>
              <p className="text-[13px] leading-[1.45]">
                This reset link has expired, already been used, or is
                incomplete. Request a new link to continue.
              </p>
            </div>
          </div>

          <Link
            href="/forgot-password"
            className="w-full h-12 sm:h-11 rounded-[10px] bg-[#2347A6] hover:bg-[#1B398A] text-white text-[14px] font-medium shadow-[0_1px_2px_rgba(15,23,42,0.10),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center transition-colors"
          >
            Request new reset link
          </Link>

          <div className="text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#4B5565] hover:text-[#111827] py-1 transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form
          aria-labelledby="reset-password-heading"
          method="post"
          action="/reset-password"
          onSubmit={handleSubmit}
          className="space-y-4"
          noValidate
        >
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

          <div className="space-y-1.5">
            <label
              htmlFor="new-password"
              className="block text-[13px] font-medium text-[#111827]"
            >
              New password
            </label>
            <p id="new-password-hint" className="text-[12px] text-[#64748B]">
              At least 8 characters
            </p>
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
                placeholder="Enter new password"
                className={`bp-auth-input w-full h-12 sm:h-11 rounded-[10px] bg-white pl-3.5 pr-11 text-[16px] sm:text-[14px] text-[#111827] placeholder:text-[#94A3B8] border transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                  fieldErrors.newPassword
                    ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-3 focus:ring-[#DC2626]/14"
                    : "border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#2347A6] focus:ring-3 focus:ring-[#2347A6]/14"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-pressed={showNewPassword}
                aria-label={
                  showNewPassword ? "Hide new password" : "Show new password"
                }
                className="absolute right-0 top-0 w-12 h-12 sm:w-11 sm:h-11 rounded-r-[10px] flex items-center justify-center text-[#64748B] hover:text-[#111827] transition-colors cursor-pointer"
              >
                {showNewPassword ? (
                  <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.newPassword && (
              <p
                id="new-password-error"
                className="text-[12px] font-medium text-[#DC2626]"
              >
                {fieldErrors.newPassword}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="confirm-password"
              className="block text-[13px] font-medium text-[#111827]"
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
                          ? "Passwords do not match"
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
                placeholder="Re-enter new password"
                className={`bp-auth-input w-full h-12 sm:h-11 rounded-[10px] bg-white pl-3.5 pr-11 text-[16px] sm:text-[14px] text-[#111827] placeholder:text-[#94A3B8] border transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                  fieldErrors.confirmPassword
                    ? "border-[#DC2626] focus:border-[#DC2626] focus:ring-3 focus:ring-[#DC2626]/14"
                    : "border-[#CBD5E1] hover:border-[#94A3B8] focus:border-[#2347A6] focus:ring-3 focus:ring-[#2347A6]/14"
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
                className="absolute right-0 top-0 w-12 h-12 sm:w-11 sm:h-11 rounded-r-[10px] flex items-center justify-center text-[#64748B] hover:text-[#111827] transition-colors cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p
                id="confirm-password-error"
                className="text-[12px] font-medium text-[#DC2626]"
              >
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <div className="pt-1 space-y-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 sm:h-11 rounded-[10px] bg-[#2347A6] hover:bg-[#1B398A] active:bg-[#173075] disabled:opacity-60 disabled:cursor-not-allowed text-white text-[14px] font-medium shadow-[0_1px_2px_rgba(15,23,42,0.10),inset_0_1px_0_rgba(255,255,255,0.14)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2
                    size={16}
                    strokeWidth={1.75}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Updating password…</span>
                </>
              ) : (
                "Update password"
              )}
            </button>

            <div className="text-center">
              <Link
                href="/login"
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

export default function ManagementResetPasswordPage() {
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
      <ResetPasswordFormContent />
    </Suspense>
  );
}
