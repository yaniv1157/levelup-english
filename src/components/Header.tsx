"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import type { Profile } from "@/types/database";

const NAV_LINKS = [
  { href: "/members", label: "Members" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/chat", label: "Chat" },
  { href: "/vocabulary", label: "Vocabulary" },
];

export function Header() {
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        setUser(authUser);
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", authUser.id)
          .single();
        if (data) setProfile(data);
      }
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) setProfile(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setDropdownOpen(false);
    router.push("/");
    router.refresh();
  };

  const unreadCount = 0; // TODO: real-time unread count

  return (
    <header className="sticky top-0 z-50 bg-white" style={{ borderBottom: "1px solid #E5E8ED" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between" style={{ height: "64px" }}>
          {/* Logo */}
          <Link href="/" className="flex items-center gap-1 shrink-0">
            <span style={{ fontSize: "24px", fontWeight: 700, color: "#FF4438", letterSpacing: "-0.5px" }}>
              LevelUp
            </span>
          </Link>

          {/* Desktop Nav — Center */}
          <nav className="hidden md:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
            {user && NAV_LINKS.map((link) => {
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="relative px-4 py-2 text-base font-medium transition-colors"
                  style={{
                    color: isActive ? "#FF4438" : "#515164",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.color = "#313140";
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.color = "#515164";
                  }}
                >
                  {link.label}
                  {link.href === "/chat" && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-4 right-4"
                      style={{ height: "2px", backgroundColor: "#FF4438", borderRadius: "1px" }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right side — Auth */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 p-1 rounded-full transition-colors hover:bg-gray-50"
                >
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-semibold"
                    style={{ backgroundColor: "#00B3BD" }}
                  >
                    {profile?.display_name?.[0]?.toUpperCase() || "U"}
                  </div>
                </button>

                {dropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-1"
                    style={{ border: "1px solid #E5E8ED" }}
                  >
                    <div className="px-4 py-2" style={{ borderBottom: "1px solid #E5E8ED" }}>
                      <p className="text-sm font-medium" style={{ color: "#313140" }}>
                        {profile?.display_name || "User"}
                      </p>
                    </div>
                    <Link
                      href="/settings"
                      onClick={() => setDropdownOpen(false)}
                      className="block px-4 py-2 text-sm transition-colors hover:bg-gray-50"
                      style={{ color: "#515164" }}
                    >
                      Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-sm transition-colors hover:bg-gray-50"
                      style={{ color: "#DC2626" }}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 text-base font-medium transition-colors"
                  style={{ color: "#515164" }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = "#313140"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = "#515164"; }}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="px-5 py-2.5 text-white text-base font-medium rounded-lg transition-colors"
                  style={{ backgroundColor: "#FF4438" }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#E63D32"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#FF4438"; }}
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden pb-4 pt-4" style={{ borderTop: "1px solid #E5E8ED" }}>
            {user ? (
              <>
                {NAV_LINKS.map((link) => {
                  const isActive = pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-3 rounded-lg text-base font-medium"
                      style={{
                        color: isActive ? "#FF4438" : "#515164",
                        backgroundColor: isActive ? "#FFF0EF" : "transparent",
                      }}
                    >
                      {link.label}
                    </Link>
                  );
                })}
                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-3 rounded-lg text-base font-medium hover:bg-gray-50"
                  style={{ color: "#515164" }}
                >
                  Settings
                </Link>
                <button
                  onClick={() => { handleLogout(); setMenuOpen(false); }}
                  className="block w-full text-start px-4 py-3 rounded-lg text-base font-medium hover:bg-gray-50"
                  style={{ color: "#DC2626" }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-3 rounded-lg text-base font-medium hover:bg-gray-50"
                  style={{ color: "#515164" }}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-3 rounded-lg text-base font-medium text-white text-center mt-2"
                  style={{ backgroundColor: "#FF4438" }}
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
