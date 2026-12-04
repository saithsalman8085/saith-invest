
"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showAppeal, setShowAppeal] = useState(false);
  const [appealMessage, setAppealMessage] = useState("");
  const [appealLoading, setAppealLoading] = useState(false);
  const [appealError, setAppealError] = useState("");
  const [appealSuccess, setAppealSuccess] = useState("");

  useEffect(() => {
  const reason = new URLSearchParams(window.location.search).get("reason");

  if (reason === "suspended") {
    setError("Your account has been suspended. Please contact support or submit an appeal.");
  } else if (reason === "blocked") {
    setError("Your account access has been blocked. Please contact support.");
  }
}, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    setShowAppeal(false);
    setAppealError("");
    setAppealSuccess("");

    if (!contact.trim() || !password) {
      setError("Please enter your email/phone and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: contact.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Login failed.");

        if (response.status === 403) {
          if (
            String(data.error || "").toLowerCase().includes("suspended")
          ) {
            setShowAppeal(true);
          } else if (
            String(data.error || "").toLowerCase().includes("blocked")
          ) {
            setShowAppeal(false);
          }
        }

        return;
      }

      if (rememberMe) {
        localStorage.setItem("cloudinvest_remember", "true");
      } else {
        localStorage.removeItem("cloudinvest_remember");
      }

      setMessage("Login successful. Redirecting...");
      window.location.href = "/dashboard";
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAppealSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAppealError("");
    setAppealSuccess("");

    if (!appealMessage.trim()) {
      setAppealError("Please explain why your account should be reactivated.");
      return;
    }

    setAppealLoading(true);

    try {
      const response = await fetch("/api/auth/appeal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: appealMessage.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setAppealError(data.error || "Unable to submit your appeal.");
        return;
      }

      setAppealSuccess(data.message || "Your appeal has been submitted.");
      setAppealMessage("");
    } catch {
      setAppealError("Something went wrong. Please try again.");
    } finally {
      setAppealLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#fffdf9] text-black">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-yellow-300/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-orange-200/20 blur-3xl" />
      </div>

      <div className="relative flex min-h-screen items-center justify-center px-4 py-4 sm:py-6">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-yellow-600 transition hover:text-yellow-700 sm:text-sm"
          >
            ← Back to cloudinvest
          </Link>

          <div className="overflow-hidden rounded-2xl border border-yellow-200 bg-white shadow-[0_10px_40px_rgba(234,179,8,0.10)] sm:rounded-3xl">
            <div className="border-b border-yellow-200 bg-linear-to-r from-yellow-100 via-yellow-50 to-orange-50 px-5 py-4 text-center sm:px-7 sm:py-5">
              <div className="flex items-center justify-center gap-2">
                <img
                  src="/cloudinvest-logo.svg"
                  alt="cloudinvest logo"
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-xl object-contain"
                />

                <div className="text-xl font-bold tracking-tight sm:text-2xl">
  <span className="text-black">Cloud</span>
  <span className="text-yellow-600">Invest</span>
</div>
              </div>

              <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                Welcome back
              </h1>

              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                Sign in to your cloudinvest account.
              </p>
            </div>

            <div className="p-4 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Email or Phone Number
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    autoComplete="username"
                    className="w-full rounded-xl border-2 border-yellow-100 bg-[#fffdf9] px-4 py-3 text-sm text-black outline-none transition focus:border-yellow-400 focus:bg-white focus:ring-4 focus:ring-yellow-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      className="w-full rounded-xl border-2 border-yellow-100 bg-[#fffdf9] px-4 py-3 pr-20 text-sm text-black outline-none transition focus:border-yellow-400 focus:bg-white focus:ring-4 focus:ring-yellow-100"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-yellow-600 transition hover:bg-yellow-50 hover:text-yellow-700"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 py-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-500 sm:text-sm">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-yellow-300 accent-yellow-400"
                    />
                    Remember me
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setMessage(
                        "Please contact the administrator to reset your password."
                      )
                    }
                    className="text-xs font-semibold text-yellow-600 transition hover:text-yellow-700 sm:text-sm"
                  >
                    Forgot password?
                  </button>
                </div>

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                    {error}
                  </div>
                )}

                {message && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-600">
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-yellow-400 px-4 py-3 text-sm font-bold text-black shadow-md shadow-yellow-200 transition hover:bg-yellow-300 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Signing in..." : "Sign In"}
                </button>
              </form>

              {showAppeal && (
                <div className="mt-4 rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
                  <h2 className="text-lg font-bold text-gray-900">
                    Account Appeal
                  </h2>

                  <p className="mt-1 text-sm text-gray-600">
                    Your account is suspended. Explain why you believe it
                    should be reactivated.
                  </p>

                  <form onSubmit={handleAppealSubmit} className="mt-3 space-y-2">
                    <textarea
                      value={appealMessage}
                      onChange={(e) => setAppealMessage(e.target.value)}
                      maxLength={2000}
                      rows={4}
                      placeholder="Write your appeal here..."
                      className="w-full resize-y rounded-xl border border-yellow-200 bg-white px-3 py-3 text-sm text-black outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                    />

                    <p className="text-right text-xs text-gray-500">
                      {appealMessage.length}/2000
                    </p>

                    {appealError && (
                      <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                        {appealError}
                      </div>
                    )}

                    {appealSuccess && (
                      <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                        {appealSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={appealLoading}
                      className="w-full rounded-xl bg-yellow-400 px-4 py-3 text-sm font-bold text-black transition hover:bg-yellow-300 disabled:opacity-60"
                    >
                      {appealLoading ? "Submitting..." : "Submit Appeal"}
                    </button>
                  </form>
                </div>
              )}

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-yellow-100" />
                <span className="text-xs font-medium text-gray-400">OR</span>
                <div className="h-px flex-1 bg-yellow-100" />
              </div>

              <p className="text-center text-sm text-gray-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-bold text-yellow-600 transition hover:text-yellow-700"
                >
                  Create account
                </Link>
              </p>
            </div>
          </div>

          <p className="mt-3 text-center text-[10px] text-gray-400 sm:text-xs">
            <span className="font-bold">
  <span className="text-black">Cloud</span>
  <span className="text-yellow-600">Invest</span>
</span>
{" "}© 2025
          </p>
        </div>
      </div>
    </main>
  );
}
