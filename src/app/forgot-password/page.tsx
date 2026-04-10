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
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12 bg-background">
      <div className="w-full max-w-md bg-white shadow-sm border border-border p-8 rounded-xl">
        <h1 className="text-2xl font-bold text-foreground text-center">
          Reset your password
        </h1>
        <p className="mt-2 text-base text-muted text-center">
          Enter your email and we&apos;ll send you a reset link
        </p>

        {success ? (
          <div className="mt-8 space-y-4">
            <div className="rounded-lg bg-green-50 border border-green-200 p-4">
              <p className="text-base text-green-800">
                Check your email for a reset link. It may take a minute to
                arrive.
              </p>
            </div>
            <Link
              href="/login"
              className="block text-center text-base text-primary font-medium hover:text-primary-hover"
            >
              Back to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-base font-medium text-foreground mb-1"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-border px-4 py-3 text-base rounded-lg bg-white text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                placeholder="you@example.com"
              />
            </div>

            {error && (
              <p className="text-base text-error">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white text-base font-medium py-3 rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Sending..." : "Send reset link"}
            </button>

            <Link
              href="/login"
              className="block text-center text-base text-primary font-medium hover:text-primary-hover"
            >
              Back to login
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
