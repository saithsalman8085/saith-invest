"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type NotificationHistoryItem = {
  id: string;
  targetType: "SINGLE" | "ALL";
  recipientLabel: string;
  publicUserId: string | null;
  recipientName: string | null;
  title: string;
  message: string;
  sentCount: number;
  createdAt: string;
};

export default function AdminNotificationsPage() {
  const [targetType, setTargetType] = useState<"SINGLE" | "ALL">("SINGLE");
  const [publicUserId, setPublicUserId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  const [history, setHistory] = useState<NotificationHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  async function loadHistory() {
    try {
      setHistoryError("");

      const response = await fetch("/api/admin/notifications", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "History load nahi ho saki.");
      }

      setHistory(Array.isArray(data.history) ? data.history : []);
    } catch (error) {
      setHistoryError(
        error instanceof Error ? error.message : "History load nahi ho saki."
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function sendNotification() {
    setFeedback("");

    if (!title.trim() || !message.trim()) {
      setFeedback("Title aur message dono likhna zaroori hai.");
      return;
    }

    if (targetType === "SINGLE" && !/^\d{6}$/.test(publicUserId.trim())) {
      setFeedback("Valid 6-digit User ID enter karo.");
      return;
    }

    const confirmed = window.confirm(
      targetType === "ALL"
        ? "Kya tum waqai sab users ko notification bhejna chahte ho?"
        : `Kya tum User ID ${publicUserId} ko notification bhejna chahte ho?`
    );

    if (!confirmed) return;

    try {
      setLoading(true);

      const response = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          publicUserId: publicUserId.trim(),
          title: title.trim(),
          message: message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Notification send nahi hui.");
      }

      setFeedback(
        `Success! ${data.sentCount} user(s) ko notification send ho gayi.`
      );

      setTitle("");
      setMessage("");
      setPublicUserId("");

      await loadHistory();
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080b14] text-white p-4 sm:p-6">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/admin"
          className="text-sm text-gray-400 hover:text-white"
        >
          ← Back to Admin
        </Link>

        <div className="mt-6 mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold">
            Notifications
          </h1>
          <p className="text-gray-400 text-sm mt-2">
            Send announcements directly to ClaudeInvest users.
          </p>
        </div>

        <section className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-7">
          <h2 className="text-lg font-semibold mb-5">
            Create Notification
          </h2>

          <label className="block text-sm text-gray-300 mb-2">
            Send notification to
          </label>

          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setTargetType("SINGLE")}
              className={`rounded-xl border p-3 text-sm font-semibold ${
                targetType === "SINGLE"
                  ? "border-blue-500 bg-blue-500/15 text-blue-300"
                  : "border-white/10 bg-white/5 text-gray-400"
              }`}
            >
              Single User
            </button>

            <button
              type="button"
              onClick={() => setTargetType("ALL")}
              className={`rounded-xl border p-3 text-sm font-semibold ${
                targetType === "ALL"
                  ? "border-blue-500 bg-blue-500/15 text-blue-300"
                  : "border-white/10 bg-white/5 text-gray-400"
              }`}
            >
              All Users
            </button>
          </div>

          {targetType === "SINGLE" && (
            <div className="mb-5">
              <label className="block text-sm text-gray-300 mb-2">
                User ID (6 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={publicUserId}
                onChange={(e) =>
                  setPublicUserId(e.target.value.replace(/\D/g, ""))
                }
                placeholder="Enter user ID"
                className="w-full rounded-xl border border-white/10 bg-[#080b14] px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div className="mb-5">
            <label className="block text-sm text-gray-300 mb-2">
              Notification Title
            </label>
            <input
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter notification title"
              className="w-full rounded-xl border border-white/10 bg-[#080b14] px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div className="mb-6">
            <label className="block text-sm text-gray-300 mb-2">
              Notification Message
            </label>
            <textarea
              rows={5}
              maxLength={5000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your notification message..."
              className="w-full resize-y rounded-xl border border-white/10 bg-[#080b14] px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          {feedback && (
            <div className="mb-5 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-gray-200">
              {feedback}
            </div>
          )}

          <button
            type="button"
            onClick={sendNotification}
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Notification"}
          </button>
        </section>

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-semibold">
                Sent Notification History
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Latest 100 sent notifications
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setHistoryLoading(true);
                loadHistory();
              }}
              disabled={historyLoading}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-300 hover:bg-white/10 disabled:opacity-50"
            >
              {historyLoading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {historyLoading ? (
            <p className="text-sm text-gray-400 text-center py-6">
              Loading history...
            </p>
          ) : historyError ? (
            <div className="text-sm text-red-400 text-center py-6">
              {historyError}
            </div>
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              Abhi koi notification send nahi hui.
            </p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#080b14] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        item.targetType === "ALL"
                          ? "bg-yellow-500/15 text-yellow-300"
                          : "bg-blue-500/15 text-blue-300"
                      }`}
                    >
                      {item.targetType === "ALL"
                        ? "All Users"
                        : `User ID: ${item.publicUserId || "N/A"}`}
                    </span>

                    <span className="text-xs text-gray-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  {item.recipientName && (
                    <p className="text-xs text-gray-400 mb-2">
                      Name: {item.recipientName}
                    </p>
                  )}

                  <h3 className="font-semibold text-white wrap-break-word">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm text-gray-400 whitespace-pre-wrap wrap-break-word">
                    {item.message}
                  </p>

                  <div className="mt-3 pt-3 border-t border-white/10 text-xs text-gray-500">
                    Sent to: {item.sentCount} user(s)
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}