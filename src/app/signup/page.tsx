"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    router.push("/placement-test");
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setOauthLoading(true);

    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + "/auth/callback",
      },
    });

    if (oauthError) {
      setError(oauthError.message);
      setOauthLoading(false);
    }
  };

  const inputStyle = {
    height: "48px",
    border: "1px solid #E5E8ED",
    borderRadius: "8px",
    color: "#313140",
    outline: "none",
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.style.borderColor = "#FF4438";
    e.target.style.boxShadow = "0 0 0 3px rgba(255,68,56,0.1)";
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.style.borderColor = "#E5E8ED";
    e.target.style.boxShadow = "none";
  };

  const PasswordToggle = ({ show, onToggle }: { show: boolean; onToggle: () => void }) => (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
      style={{ color: "#515164" }}
      tabIndex={-1}
    >
      {show ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );

  return (
    <div className="flex min-h-screen bg-white">
      {/* Left side - branding (hidden on mobile) */}
      <div
        className="hidden lg:flex lg:w-1/2 items-center justify-center p-12"
        style={{ backgroundColor: "#F5F6F9" }}
      >
        <div className="max-w-md text-center">
          <div className="mb-8">
            <svg
              width="80"
              height="80"
              viewBox="0 0 80 80"
              fill="none"
              className="mx-auto"
            >
              <rect width="80" height="80" rx="20" fill="#FF4438" fillOpacity="0.1" />
              <path
                d="M22 30c0-3 1-5.5 3-7.5s4.5-3 7.5-3c2 0 3.8.5 5.3 1.5 1.5 1 2.6 2.3 3.3 4h.2c.7-1.7 1.8-3 3.3-4 1.5-1 3.3-1.5 5.3-1.5 3 0 5.5 1 7.5 3s3 4.5 3 7.5v25H55V31.5c0-1.8-.5-3.3-1.6-4.4-1.1-1.1-2.5-1.7-4.2-1.7-1.8 0-3.3.6-4.4 1.8-1.1 1.2-1.7 2.7-1.7 4.5V55h-5.2V31.5c0-1.8-.6-3.2-1.7-4.3-1.1-1.1-2.5-1.7-4.3-1.7-1.7 0-3.1.6-4.2 1.7-1.1 1.1-1.6 2.6-1.6 4.4V55H22V30z"
                fill="#FF4438"
              />
            </svg>
          </div>
          <h2
            className="text-3xl font-bold mb-4"
            style={{ color: "#313140" }}
          >
            Start your English journey
          </h2>
          <p
            className="text-lg leading-relaxed"
            style={{ color: "#515164" }}
          >
            Create your free account and begin improving your English speaking skills with personalized lessons and real practice sessions.
          </p>
        </div>
      </div>

      {/* Right side - form */}
      <div className="flex w-full lg:w-1/2 items-center justify-center px-6 py-12">
        <div
          className="w-full max-w-md bg-white p-10"
          style={{
            borderRadius: "16px",
            boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
          }}
        >
          <h1
            className="text-2xl font-bold"
            style={{ color: "#313140", fontSize: "24px", fontWeight: 700 }}
          >
            Create your account
          </h1>
          <p
            className="mt-2 text-lg"
            style={{ color: "#515164" }}
          >
            Start practicing English with real people
          </p>

          <form onSubmit={handleSignup} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="displayName"
                className="block text-base font-medium mb-1.5"
                style={{ color: "#313140" }}
              >
                Display Name
              </label>
              <input
                id="displayName"
                type="text"
                required
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-4 text-base bg-white transition-colors"
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
                placeholder="Your name"
              />
            </div>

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
                style={inputStyle}
                onFocus={handleFocus}
                onBlur={handleBlur}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-base font-medium mb-1.5"
                style={{ color: "#313140" }}
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 pr-12 text-base bg-white transition-colors"
                  style={inputStyle}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  placeholder="At least 6 characters"
                />
                <PasswordToggle show={showPassword} onToggle={() => setShowPassword(!showPassword)} />
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-base font-medium mb-1.5"
                style={{ color: "#313140" }}
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 pr-12 text-base bg-white transition-colors"
                  style={inputStyle}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  placeholder="Re-enter your password"
                />
                <PasswordToggle show={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} />
              </div>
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
              {loading ? "Creating account..." : "Sign up"}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full" style={{ borderTop: "1px solid #E5E8ED" }} />
            </div>
            <div className="relative flex justify-center text-base">
              <span
                className="bg-white px-3"
                style={{ color: "#515164" }}
              >
                or
              </span>
            </div>
          </div>

          {/* Google button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={oauthLoading}
            className="w-full flex items-center justify-center gap-3 text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              height: "48px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E5E8ED",
              borderRadius: "8px",
              color: "#313140",
              fontWeight: 500,
            }}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#F9FAFB")}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "#FFFFFF")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            {oauthLoading ? "Connecting..." : "Continue with Google"}
          </button>

          <p
            className="mt-6 text-center text-base"
            style={{ color: "#515164" }}
          >
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium transition-colors"
              style={{ color: "#FF4438" }}
              onMouseOver={(e) => (e.currentTarget.style.color = "#E63D32")}
              onMouseOut={(e) => (e.currentTarget.style.color = "#FF4438")}
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
