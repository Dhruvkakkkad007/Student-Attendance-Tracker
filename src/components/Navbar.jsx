"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckSquare,
  Globe,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";

export default function Navbar({ variant = "landing", activeRoute = "home" }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleTheme() {
    const nextIsDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextIsDark);
    setIsDark(nextIsDark);

    try {
      localStorage.setItem("attendance-theme", nextIsDark ? "dark" : "light");
    } catch {}
  }

  const isLanding = variant === "landing";

  return (
    <header className="no-print sticky top-0 z-30 border-b border-border-subtle bg-surface">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-blue"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-blue text-on-primary-blue shadow-sm">
            <CheckSquare size={20} aria-hidden="true" />
          </span>
          <span className="truncate font-headline text-base font-bold tracking-tight text-on-surface">
            Student Attendance Tracker
          </span>
        </Link>

        {/* Desktop Navigation */}
        {isLanding ? (
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 md:flex"
          >
            <a
              href="#home"
              className="font-label text-sm font-semibold text-primary-blue transition-colors duration-state-change hover:text-secondary-blue"
            >
              Home
            </a>
            <a
              href="#features"
              className="font-label text-sm font-semibold text-on-surface-subtle transition-colors duration-state-change hover:text-primary-blue"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="font-label text-sm font-semibold text-on-surface-subtle transition-colors duration-state-change hover:text-primary-blue"
            >
              How It Works
            </a>
            <a
              href="#about"
              className="font-label text-sm font-semibold text-on-surface-subtle transition-colors duration-state-change hover:text-primary-blue"
            >
              About
            </a>
          </nav>
        ) : (
          <nav
            aria-label="Dashboard Navigation"
            className="hidden items-center gap-6 md:flex"
          >
            <Link
              href="/"
              className="font-label text-sm font-semibold text-on-surface-subtle transition-colors duration-state-change hover:text-primary-blue"
            >
              Home
            </Link>
            <Link
              href="/dashboard"
              className={`font-label text-sm font-semibold transition-colors duration-state-change ${
                activeRoute === "dashboard"
                  ? "text-primary-blue hover:text-secondary-blue"
                  : "text-on-surface-subtle hover:text-primary-blue"
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard#students-section"
              className="font-label text-sm font-semibold text-on-surface-subtle transition-colors duration-state-change hover:text-primary-blue"
            >
              Students
            </Link>
            <Link
              href="/analytics"
              className={`font-label text-sm font-semibold transition-colors duration-state-change ${
                activeRoute === "analytics"
                  ? "text-primary-blue hover:text-secondary-blue"
                  : "text-on-surface-subtle hover:text-primary-blue"
              }`}
            >
              Reports
            </Link>
          </nav>
        )}

        {/* Right Action */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            aria-pressed={isDark}
            title={isDark ? "Switch to light theme" : "Switch to dark theme"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface text-on-surface transition-colors duration-state-change hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
          >
            {isDark ? (
              <Sun size={19} aria-hidden="true" />
            ) : (
              <Moon size={19} aria-hidden="true" />
            )}
          </button>

          {isLanding ? (
            <Link
              href="/dashboard"
              prefetch={true}
              className="hidden items-center justify-center gap-2 rounded-lg bg-primary-blue px-4 py-2 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue sm:inline-flex"
            >
              <span>Get Started</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          ) : (
            <span className="hidden items-center gap-1.5 rounded-full bg-success-tint px-3 py-1 font-label text-xs font-semibold text-on-success-tint sm:inline-flex">
              <Globe size={14} aria-hidden="true" />
              <span>Public Session</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-surface text-on-surface transition-colors duration-state-change hover:bg-surface-subtle md:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-border-subtle bg-surface px-4 py-4 md:hidden">
          {isLanding ? (
            <nav
              aria-label="Mobile Navigation"
              className="flex flex-col gap-3"
            >
              <a
                href="#home"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-label text-sm font-semibold text-primary-blue"
              >
                Home
              </a>
              <a
                href="#features"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-label text-sm font-semibold text-on-surface-subtle"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-label text-sm font-semibold text-on-surface-subtle"
              >
                How It Works
              </a>
              <a
                href="#about"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-label text-sm font-semibold text-on-surface-subtle"
              >
                About
              </a>
              <Link
                href="/dashboard"
                prefetch={true}
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-blue px-4 py-2.5 font-label text-sm font-semibold text-on-primary-blue shadow-sm hover:bg-secondary-blue"
              >
                <span>Get Started</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </nav>
          ) : (
            <nav
              aria-label="Mobile Dashboard Navigation"
              className="flex flex-col gap-3"
            >
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-label text-sm font-semibold text-on-surface-subtle"
              >
                Home
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={`py-1.5 font-label text-sm font-semibold ${
                  activeRoute === "dashboard"
                    ? "text-primary-blue"
                    : "text-on-surface-subtle"
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/dashboard#students-section"
                onClick={() => setMobileOpen(false)}
                className="py-1.5 font-label text-sm font-semibold text-on-surface-subtle"
              >
                Students
              </Link>
              <Link
                href="/analytics"
                onClick={() => setMobileOpen(false)}
                className={`py-1.5 font-label text-sm font-semibold ${
                  activeRoute === "analytics"
                    ? "text-primary-blue"
                    : "text-on-surface-subtle"
                }`}
              >
                Reports
              </Link>
            </nav>
          )}
          <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-4">
            <span className="font-label text-sm font-semibold text-on-surface-subtle">
              Appearance
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
              aria-pressed={isDark}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3 text-sm font-semibold text-on-surface transition-colors duration-state-change hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
            >
              {isDark ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
              <span>{isDark ? "Light mode" : "Dark mode"}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
