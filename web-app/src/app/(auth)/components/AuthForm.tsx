"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  User,
} from "lucide-react";
import { authApi } from "@/lib/api";
import {
  getCurrentUser,
  getSafeRoleDestination,
  isLoggedIn,
  saveAuthSession,
} from "@/lib/auth";

type Mode = "login" | "register";

interface AuthFormProps {
  mode: Mode;
}

function AuthFormInner({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");

  const [isLogin, setIsLogin] = useState(mode === "login");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setIsLogin(mode === "login");
    setErrorMessage(null);
  }, [mode]);

  useEffect(() => {
    if (isLoggedIn()) {
      const current = getCurrentUser();
      router.replace(getSafeRoleDestination(current?.role, redirectParam));
    }
  }, [router, redirectParam]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const fillDemoAccount = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      if (isLogin) {
        const res = await authApi.login({ email, password });
        saveAuthSession(res.data.access_token, res.data.user);
        router.push(getSafeRoleDestination(res.data.user.role, redirectParam));
      } else {
        if (password !== confirmPassword) {
          setErrorMessage("Passwords do not match.");
          setLoading(false);
          return;
        }
        const res = await authApi.register({ name, email, password });
        saveAuthSession(res.data.access_token, res.data.user);
        router.push(getSafeRoleDestination(res.data.user.role, redirectParam));
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const switchToRegister = () => {
    setIsLogin(false);
    setErrorMessage(null);
    router.push(
      redirectParam
        ? `/register?redirect=${encodeURIComponent(redirectParam)}`
        : "/register"
    );
  };

  const switchToLogin = () => {
    setIsLogin(true);
    setErrorMessage(null);
    router.push(
      redirectParam
        ? `/login?redirect=${encodeURIComponent(redirectParam)}`
        : "/login"
    );
  };

  return (
    <div className="w-full max-w-4xl space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to Blue Panda Store
        </Link>
      </div>

      <div className="w-full bg-white rounded-2xl border border-slate-200/85 shadow-[0_20px_50px_rgba(15,23,42,0.08)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <div className="hidden md:flex md:col-span-5 bg-slate-950 text-white p-8 lg:p-10 flex-col justify-between border-r border-slate-800">
          <div className="space-y-6">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/images/logo_panda_blue.png"
                alt="Blue Panda"
                width={40}
                height={40}
                priority
                className="w-10 h-10 rounded-xl"
              />
              <span className="text-base font-extrabold tracking-tight">
                Blue Panda
              </span>
            </Link>

            <div className="space-y-2.5 pt-2">
              <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
                {isLogin
                  ? "Welcome back to your Blue Panda account."
                  : "One account for web and mobile shopping."}
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed">
                {isLogin
                  ? "Sign in to manage saved addresses, review server-confirmed orders, and keep your bag in sync."
                  : "Create an account to save items to your wishlist, store delivery addresses, and track orders across devices."}
              </p>
            </div>

            <ul className="space-y-3 pt-2 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-white/[0.07] border border-white/10 flex items-center justify-center shrink-0">
                  <ShoppingBag size={14} className="text-blue-400" />
                </span>
                <span>Shared bag and wishlist state</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-white/[0.07] border border-white/10 flex items-center justify-center shrink-0">
                  <Smartphone size={14} className="text-blue-400" />
                </span>
                <span>Works with the Blue Panda mobile app</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-white/[0.07] border border-white/10 flex items-center justify-center shrink-0">
                  <ShieldCheck size={14} className="text-blue-400" />
                </span>
                <span>Role-verified customer, seller & admin access</span>
              </li>
            </ul>
          </div>

          <div className="pt-8 border-t border-white/10">
            <p className="text-xs text-slate-400 mb-2.5">
              {isLogin
                ? "New to Blue Panda?"
                : "Already have a Blue Panda account?"}
            </p>
            <button
              type="button"
              onClick={isLogin ? switchToRegister : switchToLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] active:scale-[0.98] border border-white/15 text-xs font-bold text-white transition-[background-color,transform] duration-150 cursor-pointer"
            >
              {isLogin ? "Create an account" : "Sign in instead"}
            </button>
          </div>
        </div>

        {/* Right Active Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div className="flex items-center gap-3 md:hidden">
              <Image
                src="/images/logo_panda_blue.png"
                alt="Blue Panda"
                width={38}
                height={38}
                priority
                className="w-9.5 h-9.5 rounded-xl"
              />
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                Blue Panda
              </span>
            </div>

            <div>
              <h2
                id="auth-form-heading"
                className="text-2xl font-extrabold tracking-tight text-slate-900"
              >
                {isLogin ? "Sign In" : "Create Account"}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isLogin
                  ? "Enter your email and password to continue."
                  : "Fill in your details below to create your shopper account."}
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                aria-live="polite"
                className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2"
              >
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form
              aria-labelledby="auth-form-heading"
              method="post"
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {!isLogin && (
                <div>
                  <label
                    htmlFor="auth-full-name"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <User
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="auth-full-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      enterKeyHint="next"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Alex Rivera"
                      className="w-full bg-slate-50 border border-slate-200 text-sm text-slate-900 rounded-xl py-2.5 pl-10 pr-3.5 focus:outline-none focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder="you@example.com"
                    className="w-full bg-slate-50 border border-slate-200 text-sm text-slate-900 rounded-xl py-2.5 pl-10 pr-3.5 focus:outline-none focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {isLogin ? "Password" : "Password (6+ characters)"}
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    minLength={isLogin ? undefined : 6}
                    enterKeyHint={isLogin ? "done" : "next"}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    placeholder={
                      isLogin ? "Enter your password" : "At least 6 characters"
                    }
                    className="w-full bg-slate-50 border border-slate-200 text-sm text-slate-900 rounded-xl py-2.5 pl-10 pr-10 focus:outline-none focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-pressed={showPassword}
                    aria-label="Show password"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-xs font-bold text-slate-700 mb-1.5"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="auth-confirm-password"
                      name="confirm_password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={6}
                      enterKeyHint="done"
                      required
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Re-enter your password"
                      className="w-full bg-slate-50 border border-slate-200 text-sm text-slate-900 rounded-xl py-2.5 pl-10 pr-3.5 focus:outline-none focus:ring-3 focus:ring-blue-600/15 focus:border-blue-600 focus:bg-white transition-colors"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold rounded-xl py-3 mt-1 transition-[background-color,transform] duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : isLogin ? (
                  "Sign In"
                ) : (
                  "Create Account"
                )}
              </button>
            </form>

            {isLogin && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-[11px] font-semibold text-slate-400 mb-2">
                  Demo accounts (local development)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      fillDemoAccount("customer@ecommerce.com", "password123")
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      fillDemoAccount("seller@ecommerce.com", "seller123")
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Seller
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      fillDemoAccount("admin@ecommerce.com", "admin123")
                    }
                    className="py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Admin
                  </button>
                </div>
              </div>
            )}

            <p className="text-center text-xs text-slate-600 md:hidden pt-1">
              {isLogin ? "New to Blue Panda? " : "Already have an account? "}
              <button
                type="button"
                onClick={isLogin ? switchToRegister : switchToLogin}
                className="text-blue-600 font-bold hover:underline cursor-pointer"
              >
                {isLogin ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthForm({ mode }: AuthFormProps) {
  return (
    <Suspense
      fallback={
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      }
    >
      <AuthFormInner mode={mode} />
    </Suspense>
  );
}
