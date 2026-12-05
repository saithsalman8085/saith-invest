
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import MainNav from "@/components/MainNav";
import NotificationsBell from "@/components/NotificationsBell";
import { formatPakistanDate } from "@/lib/date";

type Investment = {
  id: string;
  amount: number;
  durationDays: number;
  collectedDays: number;
  remainingDays: number;
  dailyReturn: number;
  startedAt: string;
  endsAt: string;
  nextCollectionAt: string | null;
  status: string;
};

type DashboardData = {
  user: {
    fullName: string;
    referralCode: string;
    premiumBadge: boolean;
  };
  stats: {
    balance: number;
    totalInvested: number;
    totalEarnings: number;
    totalWithdraw: number;
  };
  activeInvestments: Investment[];
  transactions: {
    id: string;
    type: string;
    status: string;
    amountUSD: number;
    createdAt: string;
  }[];
};

function formatMoney(value: number) {
  return `$${value.toFixed(2)}`;
}

function formatDate(date: string) {
  return formatPakistanDate(date);
}

function formatRemaining(seconds: number) {
  if (seconds <= 0) {
    return "Ready to collect";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return `${hours}h ${minutes}m ${secs}s`;
}

function getTransactionName(type: string) {
  switch (type) {
    case "DEPOSIT":
      return "Deposit";
    case "INVESTMENT":
      return "Investment";
    case "DAILY_EARNING":
      return "Daily Earning";
    case "REFERRAL_COMMISSION":
      return "Referral";
    case "ACTIVE_USER_REWARD":
      return "Active User Reward";
    case "WITHDRAWAL":
      return "Withdrawal";
    case "WITHDRAWAL_FEE":
      return "Withdrawal Fee";
    case "ADMIN_ADJUSTMENT":
      return "Admin Adjustment";
    default:
      return type;
  }
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [collectingId, setCollectingId] =
    useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [finalWarning, setFinalWarning] = useState("");
const [showFinalWarning, setShowFinalWarning] = useState(false);
const [bonusCode, setBonusCode] = useState("");
const [redeeming, setRedeeming] = useState(false);

  const [remainingSeconds, setRemainingSeconds] =
    useState<Record<string, number>>({});

  const [showWhatsAppPopup, setShowWhatsAppPopup] =
    useState(false);

  // Show popup immediately unless dismissed in this session
  useEffect(() => {
  if (!data?.user?.referralCode) return;

  const popupKey = `cloudinvest_whatsapp_popup_dismissed_${data.user.referralCode}`;

  if (sessionStorage.getItem(popupKey) !== "true") {
    setShowWhatsAppPopup(true);
  }
}, [data?.user?.referralCode]);

function dismissWhatsAppPopup() {
  if (data?.user?.referralCode) {
    const popupKey = `cloudinvest_whatsapp_popup_dismissed_${data.user.referralCode}`;
    sessionStorage.setItem(popupKey, "true");
  }

  setShowWhatsAppPopup(false);
}

  async function loadDashboard() {
    try {
      setError("");

      const response = await fetch("/api/dashboard", {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
  if (
    result.code === "ACCOUNT_SUSPENDED"
  ) {
    window.location.replace(
      "/login?reason=suspended"
    );
    return;
  }

  if (
    result.code === "ACCOUNT_BLOCKED"
  ) {
    window.location.replace(
      "/login?reason=blocked"
    );
    return;
  }

  throw new Error(
    result.error || "Unable to load dashboard."
  );
}

      setData(result);

      try {
  const warningResponse = await fetch(
    "/api/account/appeal-warning",
    { cache: "no-store" }
  );

  if (warningResponse.ok) {
    const warningData = await warningResponse.json();

    if (
      typeof warningData.warning === "string" &&
      warningData.warning.trim()
    ) {
      setFinalWarning(warningData.warning);
      setShowFinalWarning(true);
    }
  }
} catch (warningError) {
  console.error("APPEAL_WARNING_FETCH_ERROR:", warningError);
}

      const timers: Record<string, number> = {};

      for (const investment of result.activeInvestments || []) {
        if (investment.nextCollectionAt) {
          timers[investment.id] = Math.max(
            0,
            Math.ceil(
              (new Date(
                investment.nextCollectionAt
              ).getTime() -
                Date.now()) /
                1000
            )
          );
        } else {
          timers[investment.id] = 0;
        }
      }

      setRemainingSeconds(timers);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  loadDashboard();

  const statusCheck = setInterval(() => {
    loadDashboard();
  }, 15000);

  return () => clearInterval(statusCheck);
}, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingSeconds((current) => {
        const updated: Record<string, number> = {};

        for (const [id, seconds] of Object.entries(current)) {
          updated[id] = Math.max(0, seconds - 1);
        }

        return updated;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

    async function collectEarnings(investmentId: string) {
    const investment = data?.activeInvestments.find(
      (item) => item.id === investmentId
    );

    if (!investment) {
      return;
    }

    setCollectingId(investmentId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/investments/earn", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          investmentId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to collect earnings."
        );
      }

      setSuccess(
        `Earning of ${formatMoney(
          Number(result.earning.amount)
        )} collected successfully.`
      );

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to collect earnings."
      );
    } finally {
      setCollectingId(null);
    }
  }

  async function redeemBonus() {
    if (!bonusCode.trim()) {
      setError("Please enter a bonus code.");
      return;
    }

    setRedeeming(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/bonus/redeem", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code: bonusCode.trim().toUpperCase(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Invalid bonus code."
        );
      }

      setSuccess(
        result.message || "Bonus successfully redeemed!"
      );

      setBonusCode("");
      setShowBonusModal(false);

      const [finalWarning, setFinalWarning] = useState("");
const [showFinalWarning, setShowFinalWarning] = useState(false);

      await loadDashboard();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to redeem bonus."
      );
    } finally {
      setRedeeming(false);
    }
  }

  const investments = data?.activeInvestments || [];

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#fffdf9] pb-24 text-black">
      {/* One-Time Final Warning Popup */}
{showFinalWarning && (
  <div className="fixed inset-0 z-120 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm">
    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-yellow-300 bg-white shadow-2xl">
      <div className="h-2 bg-linear-to-r from-yellow-400 via-amber-300 to-yellow-500" />

      <div className="p-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 text-3xl">
          ⚠️
        </div>

        <h2 className="mt-4 text-xl font-extrabold text-gray-900">
          Final Account Warning
        </h2>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Your account appeal has been approved and your account has been reactivated.
          Please read the administrator&apos;s final warning carefully.
        </p>

        <div className="mt-5 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-left">
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6 text-gray-800">
            {finalWarning}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowFinalWarning(false)}
          className="mt-5 w-full rounded-xl bg-yellow-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-yellow-400"
        >
          I Understand
        </button>
      </div>
    </div>
  </div>
)}
      {/* WhatsApp Channel Popup */}
      {showWhatsAppPopup && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 px-4 py-6 backdrop-blur-sm">
          <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-yellow-200 bg-white shadow-2xl">

            {/* Popup Top Decoration */}
            <div className="h-2 bg-linear-to-r from-yellow-400 via-amber-300 to-yellow-500" />

            {/* Close Button */}
            <button
              type="button"
              onClick={dismissWhatsAppPopup}
              aria-label="Close popup"
              className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-lg font-bold text-gray-500 transition hover:bg-gray-200 hover:text-black"
            >
              ×
            </button>

            <div className="px-6 pb-6 pt-7 text-center">

              {/* Existing CloudInvest Logo */}
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-yellow-100 bg-[#fffaf0] shadow-sm">
                <Image
                  src="/cloudinvest-logo.svg"
                  alt="CloudInvest Logo"
                  width={64}
                  height={64}
                  className="h-16 w-16 object-contain"
                />
              </div>

              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-yellow-600">
                CloudInvest Community
              </p>

              <h2 className="mt-2 text-2xl font-extrabold text-gray-900">
                Join Our WhatsApp Channel
              </h2>

              <p className="mt-3 text-sm leading-6 text-gray-500">
                Hamare WhatsApp channel ko join karein aur latest updates, announcements aur important information hasil karein.
              </p>

              {/* Join Button */}
              <a
                href="https://whatsapp.com/channel/0029Vb9LHaaIyPtJNWokxd2o"
                target="_blank"
                rel="noopener noreferrer"
                onClick={dismissWhatsAppPopup}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-200 transition hover:bg-[#1ebe5d] active:scale-[0.98]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-5 w-5"
                >
                  <path d="M20.52 3.48A11.78 11.78 0 0 0 12.13 0C5.6 0 .28 5.32.28 11.85c0 2.09.55 4.13 1.59 5.93L.18 24l6.37-1.67a11.84 11.84 0 0 0 5.57 1.42h.01c6.53 0 11.85-5.32 11.85-11.85a11.78 11.78 0 0 0-3.46-8.42ZM12.13 21.75a9.83 9.83 0 0 1-5.01-1.37l-.36-.21-3.78.99 1.01-3.68-.23-.38a9.83 9.83 0 0 1-1.51-5.25c0-5.44 4.43-9.87 9.88-9.87a9.8 9.8 0 0 1 6.99 2.9 9.8 9.8 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.88 9.88Zm5.42-7.4c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.8-1.49-1.78-1.66-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z" />
                </svg>

                Join WhatsApp Channel
              </a>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={dismissWhatsAppPopup}
                className="mt-3 w-full rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-500 transition hover:bg-gray-50 hover:text-gray-800"
              >
                Maybe Later
              </button>

              <p className="mt-4 text-[10px] text-gray-400">
                Thank you for being part of CloudInvest.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bonus Redeem Modal */}
{showBonusModal && (
  <div className="fixed inset-0 z-110 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm">
    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-yellow-200 bg-white shadow-2xl">

      <div className="h-2 bg-linear-to-r from-yellow-400 via-amber-300 to-yellow-500" />

      <div className="p-5">

        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-yellow-50 text-3xl">
            🎁
          </div>

          <h2 className="text-xl font-bold text-gray-900">
            Redeem Bonus Code
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Enter your bonus code below to claim your reward.
          </p>
        </div>

        <input
          type="text"
          value={bonusCode}
          onChange={(e) =>
            setBonusCode(e.target.value.toUpperCase())
          }
          placeholder="Enter bonus code"
          className="mt-5 w-full rounded-xl border border-yellow-200 bg-[#fffaf2] px-4 py-3 text-center text-sm font-bold uppercase tracking-wider text-black outline-none focus:border-yellow-500"
        />

        <button
          type="button"
          onClick={redeemBonus}
          disabled={redeeming || !bonusCode.trim()}
          className="mt-3 w-full rounded-xl bg-linear-to-r from-[#ffdbad] to-[#f3bb55] px-4 py-3 text-sm font-bold text-[#3d2b15] shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
        >
          {redeeming ? "Redeeming..." : "Claim Bonus"}
        </button>

        <button
          type="button"
          onClick={() => {
            setShowBonusModal(false);
            setBonusCode("");
            setError("");
          }}
          disabled={redeeming}
          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-500 hover:bg-gray-50"
        >
          Cancel
        </button>

      </div>
    </div>
  </div>
)}

      <section className="w-full px-2.5 py-3 sm:px-5 sm:py-6">
        <div className="mx-auto max-w-6xl">

          {/* Centered Header */}
          <header className="relative mb-3 overflow-hidden rounded-2xl border border-yellow-100 bg-white shadow-[0_4px_18px_rgba(0,0,0,0.05)] sm:mb-5 sm:rounded-3xl">
            <div className="absolute right-3 top-3 z-30">
  <NotificationsBell />
</div>

            <style jsx>{`
              @keyframes coinFloat {
                0%, 100% {
                  transform: translateY(0) rotate(-8deg);
                }
                50% {
                  transform: translateY(-13px) rotate(8deg);
                }
              }

              .floating-coin {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                width: 29px;
                height: 29px;
                border-radius: 50%;
                background:
                  radial-gradient(circle at 30% 22%, #fff9c4 0%, transparent 25%),
                  linear-gradient(
                    145deg,
                    #fff6a6 0%,
                    #ffd700 18%,
                    #f5a900 42%,
                    #c47a00 68%,
                    #ffe36e 85%,
                    #a85f00 100%
                  );
                border: 2px solid #a96b08;
                color: #754000;
                font-size: 17px;
                font-weight: 900;
                opacity: 1;
                pointer-events: none;
                animation: coinFloat 3s ease-in-out infinite;
                text-shadow:
                  0 1px 0 #fff0a0,
                  0 -1px 1px rgba(90, 45, 0, 0.45);
                box-shadow:
                  inset 0 2px 3px rgba(255, 255, 210, 0.95),
                  inset 0 -3px 4px rgba(105, 55, 0, 0.55),
                  0 0 7px rgba(255, 190, 0, 0.85),
                  0 3px 5px rgba(120, 70, 0, 0.4);
              }

              .floating-coin::before {
                content: "";
                position: absolute;
                inset: 3px;
                border: 1px solid rgba(255, 248, 175, 0.85);
                border-radius: 50%;
                box-shadow:
                  inset 0 1px 2px rgba(255, 255, 220, 0.7),
                  0 0 2px rgba(120, 65, 0, 0.5);
                pointer-events: none;
              }

              .floating-coin {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 29px;
                height: 29px;
                border-radius: 50%;
                background: linear-gradient(
                  135deg,
                  #ffff00 0%,
                  #ffed00 20%,
                  #ffd000 45%,
                  #ffb900 65%,
                  #fff200 85%,
                  #ffe600 100%
                );
                border: 2px solid #ffcc00;
                color: #a66a00;
                font-size: 17px;
                font-weight: 900;
                opacity: 1;
                pointer-events: none;
                animation: coinFloat 3s ease-in-out infinite;
                box-shadow:
                  inset 0 2px 4px rgba(255,255,255,0.95),
                  inset 0 -2px 3px rgba(255,170,0,0.35),
                  0 0 8px rgba(255,215,0,0.9),
                  0 0 16px rgba(255,200,0,0.45),
                  0 3px 5px rgba(180,130,0,0.2);
              }

              @media (max-width: 640px) {
                .floating-coin {
                  width: 23px;
                  height: 23px;
                  font-size: 14px;
                }
              }
            `}</style>

            {/* Floating Golden Coins */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">

              <div className="absolute left-0 right-0 top-[18%] flex justify-around px-2 sm:px-8">
                {["0s", "0.7s", "1.3s", "0.4s", "1.8s", "0.9s"].map((delay, i) => (
                  <span
                    key={`top-${i}`}
                    className="floating-coin"
                    style={{ position: "relative", animationDelay: delay }}
                  >
                    $
                  </span>
                ))}
              </div>

              <div className="absolute bottom-[14%] left-0 right-0 flex justify-around px-7 sm:px-16">
                {["1.5s", "0.3s", "1.1s", "2s", "2.4s"].map((delay, i) => (
                  <span
                    key={`bottom-${i}`}
                    className="floating-coin"
                    style={{ position: "relative", animationDelay: delay }}
                  >
                    $
                  </span>
                ))}
              </div>
            </div>

            <div className="relative z-10 h-1.5 bg-linear-to-r from-[#f5a313] via-[#f3bb55] to-[#ffead5]" />

            <div className="relative z-10 px-3 py-4 text-center sm:px-5 sm:py-5">
              <Link
                href="/"
                className="flex items-center justify-center gap-2 text-xl font-bold tracking-tight sm:text-2xl"
              >
                <Image
                  src="/cloudinvest-logo.svg"
                  alt="cloudinvest logo"
                  width={34}
                  height={34}
                  className="h-8 w-8 object-contain"
                />

                <span>
                  <span className="text-black">Cloud</span>
                  <span className="text-yellow-600">Invest</span>
                </span>
              </Link>

              <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                Welcome back
              </p>

              <h1 className="mt-1 text-xl font-bold sm:text-2xl">
                {loading ? (
                  <span className="inline-block animate-pulse text-gray-400">
                    Loading...
                  </span>
                ) : (
                  `${data?.user.fullName || "User"} 👋`
                )}
              </h1>

              {data?.user.premiumBadge && (
                <p className="mt-1 text-[10px] font-bold tracking-wider text-yellow-600 sm:text-xs">
                  PREMIUM
                </p>
              )}
            </div>

            <div className="relative z-10 flex justify-center border-t border-yellow-100 px-2 py-2">
              <MainNav />
            </div>
          </header>

          {/* Messages */}
          {error && (
            <div className="mb-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-[11px] text-red-600 sm:mb-3 sm:px-4 sm:py-3 sm:text-xs">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] text-emerald-600 sm:mb-3 sm:px-4 sm:py-3 sm:text-xs">
              {success}
            </div>
          )}

          {/* Account Overview */}
          <div className="mb-2.5 sm:mb-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-1 rounded-full bg-yellow-400 sm:h-8" />

              <div>
                <h2 className="text-sm font-bold sm:text-lg">
                  Account Overview
                </h2>

                <p className="mt-0.5 text-[10px] text-gray-500 sm:text-xs">
                  Your current account balances and activity.
                </p>
              </div>
            </div>
          </div>

          {/* Redeem Bonus Button */}
<div className="mb-3 mt-3">
  <button
    type="button"
    onClick={() => {
      setError("");
      setSuccess("");
      setShowBonusModal(true);
    }}
    className="w-full rounded-xl bg-linear-to-r from-[#ffdbad] to-[#f3bb55] px-4 py-3 text-sm font-bold text-[#3d2b15] shadow-sm transition hover:brightness-105 active:scale-[0.98]"
  >
    🎁 Redeem Bonus Code
  </button>
</div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">

            {/* Balance */}
            <div className="relative overflow-hidden rounded-xl border border-yellow-200 bg-[#fff9ef] p-2.5 shadow-sm sm:rounded-2xl sm:p-4">
              <div className="absolute right-0 top-0 h-12 w-12 rounded-bl-full bg-yellow-100/70" />

              <p className="relative text-[9px] font-medium text-gray-500 sm:text-[11px]">
                Available Balance
              </p>

              <h2 className="relative mt-1 text-base font-bold text-yellow-600 sm:mt-1.5 sm:text-xl">
                {loading
                  ? "$0.00"
                  : formatMoney(data?.stats.balance || 0)}
              </h2>
            </div>

            {/* Invested */}
            <div className="relative overflow-hidden rounded-xl border border-yellow-100 bg-white p-2.5 shadow-sm sm:rounded-2xl sm:p-4">
              <div className="absolute right-0 top-0 h-12 w-12 rounded-bl-full bg-yellow-50" />

              <p className="relative text-[9px] font-medium text-gray-500 sm:text-[11px]">
                Total Invested
              </p>

              <h2 className="relative mt-1 text-base font-bold sm:mt-1.5 sm:text-xl">
                {loading
                  ? "$0.00"
                  : formatMoney(
                      data?.stats.totalInvested || 0
                    )}
              </h2>
            </div>

            {/* Earnings */}
            <div className="relative overflow-hidden rounded-xl border border-emerald-100 bg-white p-2.5 shadow-sm sm:rounded-2xl sm:p-4">
              <div className="absolute right-0 top-0 h-12 w-12 rounded-bl-full bg-emerald-50" />

              <p className="relative text-[9px] font-medium text-gray-500 sm:text-[11px]">
                Total Earnings
              </p>

              <h2 className="relative mt-1 text-base font-bold text-emerald-500 sm:mt-1.5 sm:text-xl">
                {loading
                  ? "$0.00"
                  : formatMoney(
                      data?.stats.totalEarnings || 0
                    )}
              </h2>
            </div>

            {/* Total Withdraw */}
            <div className="relative overflow-hidden rounded-xl border border-yellow-100 bg-white p-2.5 shadow-sm sm:rounded-2xl sm:p-4">
              <div className="absolute right-0 top-0 h-12 w-12 rounded-bl-full bg-yellow-50" />

              <p className="relative text-[9px] font-medium text-gray-500 sm:text-[11px]">
                Total Withdraw
              </p>

              <h2 className="relative mt-1 text-base font-bold sm:mt-1.5 sm:text-xl">
                {loading
                  ? "$0.00"
                  : formatMoney(data?.stats.totalWithdraw || 0)}
              </h2>
            </div>
          </div>

          {/* Active Investments */}
          <div className="mt-4 sm:mt-6">
            <div className="mb-2.5 flex items-center justify-between sm:mb-3">
              <div className="flex items-center gap-2">
                <div className="h-7 w-1 rounded-full bg-yellow-400 sm:h-8" />

                <div>
                  <h2 className="text-sm font-bold sm:text-lg">
                    Active Investments
                  </h2>

                  <p className="mt-0.5 text-[10px] text-gray-500 sm:text-xs">
                    Your active investment plans.
                  </p>
                </div>
              </div>

              {investments.length > 0 && (
                <span className="rounded-full bg-yellow-50 px-2 py-1 text-[9px] font-bold text-yellow-700 sm:px-3 sm:text-[10px]">
                  {investments.length} Active
                </span>
              )}
            </div>

            {!loading && investments.length === 0 ? (
              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:rounded-3xl">
                <div className="bg-[#ffead5] px-3.5 py-5 sm:px-6 sm:py-6">
                  <div>
                    <p className="text-[10px] font-medium text-gray-600 sm:text-xs">
                      Active Investments
                    </p>

                    <h2 className="mt-1 text-base font-bold sm:text-xl">
                      No Active Investment
                    </h2>
                  </div>
                </div>

                <div className="bg-white p-3.5 sm:p-5">
                  <Link
                    href="/plans"
                    className="inline-block rounded-xl bg-linear-to-r from-[#ffdbad] to-[#f3bb55] px-4 py-2.5 text-[11px] font-bold text-[#3d2b15] shadow-sm transition hover:from-[#ffd09a] hover:to-[#edac36] sm:px-5 sm:py-3 sm:text-xs"
                  >
                    View Investment Plans
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:gap-4">
                {investments.map((investment) => {
                  const remaining =
                    remainingSeconds[investment.id] ?? 0;

                  const collecting =
                    collectingId === investment.id;

                  const canCollect =
                    investment.status === "ACTIVE" &&
                    remaining <= 0 &&
                    !collecting;

                  return (
                    <div
                      key={investment.id}
                      className="overflow-hidden rounded-[15px] bg-white shadow-[0_3px_12px_rgba(0,0,0,0.07)] ring-1 ring-gray-100 sm:rounded-3xl"
                    >
                      {/* Investment Card */}
                      <div className="bg-[#ffead5] px-2.5 py-2 sm:px-5 sm:py-3">

                        <p className="text-[8px] font-semibold text-gray-600 sm:text-xs">
                          DAILY INCOME
                        </p>

                        <h2 className="mt-1 text-xl font-bold text-emerald-600 sm:text-3xl">
                          {formatMoney(investment.dailyReturn)}
                        </h2>

                        <div className="mt-2 border-t border-[#e9c9a9] pt-2 sm:mt-3 sm:pt-3">
                          <p className="text-[8px] font-medium text-gray-600 sm:text-xs">
                            MACHINE DURATION
                          </p>

                          <p className="mt-1 text-sm font-bold text-[#171717] sm:text-xl">
                            {investment.collectedDays} / {investment.durationDays} days completed
                          </p>

                          <p className="mt-1 text-[9px] font-medium text-gray-600 sm:text-xs">
                            {investment.remainingDays} days remaining
                          </p>
                        </div>
                      </div>

                      {/* Countdown and Collect */}
                      <div className="bg-white p-1.5 sm:p-2.5">
                        <div className="rounded-xl border border-yellow-100 bg-[#fffaf2] p-2 text-center sm:rounded-2xl sm:p-3">

                          <p className="text-[8px] font-medium text-gray-500 sm:text-[10px]">
                            {remaining > 0
                              ? "NEXT EARNING IN"
                              : "EARNING AVAILABLE"}
                          </p>

                          <p className="mt-1 text-[13px] font-bold tabular-nums text-black sm:text-lg">
                            {formatRemaining(remaining)}
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              collectEarnings(investment.id)
                            }
                            disabled={!canCollect}
                            className={`mt-3 w-full rounded-lg px-1.5 py-2.5 text-[8px] font-bold transition sm:rounded-xl sm:px-3 sm:py-3 sm:text-xs ${
                              canCollect
                                ? "bg-linear-to-r from-[#ffdbad] to-[#f3bb55] text-[#3d2b15] shadow-sm hover:from-[#ffd09a] hover:to-[#edac36]"
                                : "cursor-not-allowed bg-gray-100 text-gray-400"
                            }`}
                          >
                            {collecting
                              ? "Collecting..."
                              : remaining > 0
                              ? "Not Ready"
                              : "Collect Earnings"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-yellow-100 bg-white shadow-sm sm:mt-6 sm:rounded-3xl">

            <div className="border-b border-yellow-100 bg-[#fffaf2] px-3 py-3 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <div className="h-6 w-1 rounded-full bg-yellow-400" />

                <div>
                  <h2 className="text-sm font-bold sm:text-lg">
                    Recent Transactions
                  </h2>

                  <p className="mt-0.5 text-[10px] text-gray-500 sm:text-[11px]">
                    Your latest account activity.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-120 text-[11px] sm:text-xs">
                <thead>
                  <tr className="border-b border-yellow-100 bg-white text-left text-[10px] text-gray-500 sm:text-[11px]">
                    <th className="px-3 py-2 sm:px-4 sm:py-2.5">
                      Type
                    </th>

                    <th className="px-3 py-2 sm:px-4 sm:py-2.5">
                      Amount
                    </th>

                    <th className="px-3 py-2 sm:px-4 sm:py-2.5">
                      Status
                    </th>

                    <th className="px-3 py-2 sm:px-4 sm:py-2.5">
                      Date
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-4 text-center text-gray-500 sm:px-4 sm:py-5"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : data?.transactions.length ? (
                    data.transactions.map((transaction) => (
                      <tr
                        key={transaction.id}
                        className="border-b border-gray-100 last:border-0"
                      >
                        <td className="px-3 py-2 text-gray-700 sm:px-4 sm:py-2.5">
                          {getTransactionName(transaction.type)}
                        </td>

                        <td className="px-3 py-2 font-medium sm:px-4 sm:py-2.5">
                          {formatMoney(transaction.amountUSD)}
                        </td>

                        <td className="px-3 py-2 sm:px-4 sm:py-2.5">
                          <span
                            className={
                              transaction.status === "COMPLETED"
                                ? "font-medium text-emerald-500"
                                : "font-medium text-yellow-600"
                            }
                          >
                            {transaction.status}
                          </span>
                        </td>

                        <td className="px-3 py-2 text-gray-500 sm:px-4 sm:py-2.5">
                          {formatDate(transaction.createdAt)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-4 text-center text-gray-500 sm:px-4 sm:py-5"
                      >
                        No transactions yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          <div className="py-4 text-center text-[10px] text-gray-400 sm:py-5 sm:text-xs">
            <span className="font-bold">
              <span className="text-black">Cloud</span>
              <span className="text-yellow-600">Invest</span>
            </span>
            {" "}© 2025
          </div>
        </div>
      </section>

      <BottomNav />
    </main>
  );
}
