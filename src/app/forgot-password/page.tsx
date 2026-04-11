"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: window.location.origin + "/auth/reset",
      }
    );

    if (resetError) {
      setError(resetError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center px-6 py-12"
      style={{ backgroundColor: "#F5F6F9" }}
    >
      <div
        className="w-full max-w-md bg-white p-10"
        style={{
          borderRadius: "16px",
          boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
        }}
      >
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div
            className="flex items-center justify-center"
            style={{
              width: "56px",
              height: "56px",
              backgroundColor: "rgba(255,68,56,0.1)",
              borderRadius: "14px",
            }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FF4438"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
        </div>

        <h1
          className="text-2xl font-bold text-center"
          style={{ color: "#313140", fontSize: "24px", fontWeight: 700 }}
        >
          Reset your password
        </h1>
        <p
          className="mt-2 text-lg text-center"
          style={{ color: "#515164" }}
        >
          Enter your email and we&apos;ll send you a reset link
        </p>

        {success ? (
          <div className="mt-8 space-y-5">
            <div
              className="rounded-lg px-4 py-4"
              style={{
                backgroundColor: "#F0FDF4",
                border: "1px solid #BBF7D0",
              }}
            >
              <div className="flex items-start gap-3">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-0.5 shrink-0"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <p className="text-base" style={{ color: "#166534" }}>
                  Check your email for a reset link. It may take a minute to
                  arrive.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="block text-center text-base font-medium transition-colors"
              style={{ color: "#FF4438" }}
              onMouseOver={(e) => (e.currentTarget.style.color = "#E63D32")}
              onMouseOut={(e) => (e.currentTarget.style.color = "#FF4438")}
            >
              Back to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-base font-medium mb-1.5"
                style={{ color: "#313140" }}
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 text-base bg-white transition-colors"
                style={{
                  height: "48px",
                  border: "1px solid #E5E8ED",
                  borderRadius: "8px",
                  color: "#313140",
                  outline: "none",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#FF4438";
                  e.target.style.boxShadow = "0 0 0 3px rgba(255,68,56,0.1)";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#E5E8ED";
                  e.target.style.boxShadow = "none";
                }}
                placeholder="you@example.com"
              />
            </div>

            {error && (
              <div
                className="rounded-lg px-4 py-3 text-base"
                style={{
                  backgroundColor: "#FEF2F2",
                  border: "1px solid #FECACA",
                  color: "#DC2626",
                }}
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full text-white text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                height: "48px",
                backgroundColor: "#FF4438",
                borderRadius: "8px",
                fontWeight: 600,
              }}
              onMouseOver={(e) => {
                if (!loading) e.currentTarget.style.backgroundColor = "#E63D32";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = "#FF4438";
              }}
            >
              {loading ? "Sending..." : "Send reset link"}
            </button>

            <Link
              href="/login"
              className="block text-center text-base font-medium transition-colors"
              style={{ color: "#FF4438" }}
              onMouseOver={(e) => (e.currentTarget.style.color = "#E63D32")}
              onMouseOut={(e) => (e.currentTarget.style.color = "#FF4438")}
            >
              Back to login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
