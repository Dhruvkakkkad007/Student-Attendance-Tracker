"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  FileBarChart,
  Hash,
  Mic,
  MousePointerClick,
  UserCheck,
  Users,
  Zap,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PrefetchDashboard from "@/components/PrefetchDashboard";
import TiltCard from "@/components/TiltCard";

const FEATURES = [
  {
    title: "Student Management",
    description:
      "Generate structured student tables in seconds by entering your class starting and ending roll numbers.",
    icon: Users,
    badgeClass: "bg-primary-tint text-on-primary-tint",
  },
  {
    title: "Manual Attendance",
    description:
      "Step through students sequentially with Take Attendance or toggle Present and Absent directly in the table.",
    icon: MousePointerClick,
    badgeClass: "bg-primary-tint text-on-primary-tint",
  },
  {
    title: "Voice-Guided Roll Call",
    description:
      "Have roll numbers read aloud at a pace you choose, then mark each student present or absent with the on-screen controls.",
    icon: Mic,
    badgeClass: "bg-primary-tint text-on-primary-tint",
  },
  {
    title: "Bulk Attendance",
    description:
      "Mark the entire class All Present or All Absent with one click, or clear records instantly with Reset Attendance.",
    icon: CheckCheck,
    badgeClass: "bg-success-tint text-on-success-tint",
  },
  {
    title: "Individual Attendance",
    description:
      "Enter any specific roll number to immediately Mark Present or Mark Absent for late arrivals or corrections.",
    icon: UserCheck,
    badgeClass: "bg-primary-tint text-on-primary-tint",
  },
  {
    title: "Faculty-Ready Reports",
    description:
      "Track live totals and export a dated attendance sheet with each roll number, status, and mark time to CSV.",
    icon: BarChart3,
    badgeClass: "bg-primary-tint text-on-primary-tint",
  },
];

const STEPS = [
  {
    step: "1",
    title: "Generate Student Lists",
    description:
      "Generate student lists using starting and ending roll numbers to build your classroom table in one click.",
    icon: Hash,
  },
  {
    step: "2",
    title: "Mark Attendance",
    description:
      "Mark attendance manually, by individual roll number, or during a voice-guided roll call.",
    icon: Mic,
  },
  {
    step: "3",
    title: "View Statistics & Reports",
    description:
      "Review live attendance totals, percentage breakdowns, and downloadable CSV reports for your records.",
    icon: FileBarChart,
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PrefetchDashboard />
      <Navbar variant="landing" activeRoute="home" />

      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="home"
          className="border-b border-border-subtle bg-background py-12 sm:py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Hero Copy */}
              <div
                data-aos="fade-up"
                className="flex flex-col gap-6 lg:col-span-6"
              >
                <div className="inline-flex items-center gap-2 self-start rounded-full border border-primary-border bg-primary-tint px-3 py-1 text-on-primary-tint">
                  <Zap size={15} aria-hidden="true" />
                  <span className="font-label text-xs font-semibold tracking-wide">
                    Instant Public Access — No Sign-Up Required
                  </span>
                </div>

                <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-on-surface sm:text-5xl sm:leading-[56px]">
                  Smart Attendance Management Made Simple.
                </h1>

                <p className="max-w-prose font-body text-lg leading-7 text-on-surface-subtle">
                  Manage student attendance effortlessly with a simple, fast and
                  intelligent attendance tracking system. Generate student
                  lists, mark attendance and monitor records in one place.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/dashboard"
                    prefetch={true}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-blue px-6 py-3 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
                  >
                    <span>Get Started</span>
                    <ArrowRight size={19} aria-hidden="true" />
                  </Link>

                  <a
                    href="#features"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-6 py-3 font-label text-sm font-semibold text-on-surface shadow-sm transition-colors duration-state-change hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
                  >
                    <span>Explore Features</span>
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2 text-muted">
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      size={18}
                      className="text-success-foreground"
                      aria-hidden="true"
                    />
                    <span className="font-label text-sm font-semibold text-on-surface-subtle">
                      Direct Dashboard Access
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mic
                      size={18}
                      className="text-primary-blue"
                      aria-hidden="true"
                    />
                    <span className="font-label text-sm font-semibold text-on-surface-subtle">
                      Voice Roll Call Ready
                    </span>
                  </div>
                </div>
              </div>

              {/* Hero 3D Perspective Stage */}
              <div
                data-aos="fade-left"
                data-aos-delay="120"
                className="stage-3d relative lg:col-span-6"
              >
                <div className="hero-card-3d overflow-hidden rounded-2xl border border-border-subtle bg-surface">
                  {/* Window Header */}
                  <div className="flex items-center justify-between border-b border-border-subtle bg-surface-subtle px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-danger" />
                      <span className="h-2.5 w-2.5 rounded-full border border-border-strong bg-warning-tint" />
                      <span className="h-2.5 w-2.5 rounded-full bg-success" />
                      <span className="ml-2 font-mono text-xs font-semibold text-muted">
                        Live Classroom Preview
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-success-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-success-tint">
                      <Mic size={13} aria-hidden="true" />
                      <span>Voice Ready</span>
                    </span>
                  </div>

                  {/* Preview Body */}
                  <div className="flex flex-col gap-5 p-5 sm:p-6">
                    {/* Mini KPI Row */}
                    <div className="depth-layer-sm grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg border border-border-subtle bg-background p-3">
                        <span className="block font-label text-xs font-semibold text-muted">
                          Total
                        </span>
                        <span className="font-mono text-2xl font-bold tabular-nums text-on-surface">
                          40
                        </span>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-success-tint p-3">
                        <span className="block font-label text-xs font-semibold text-on-success-tint">
                          Present
                        </span>
                        <span className="font-mono text-2xl font-bold tabular-nums text-on-success-tint">
                          36
                        </span>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-danger-tint p-3">
                        <span className="block font-label text-xs font-semibold text-on-danger-tint">
                          Absent
                        </span>
                        <span className="font-mono text-2xl font-bold tabular-nums text-on-danger-tint">
                          4
                        </span>
                      </div>
                      <div className="rounded-lg border border-primary-border bg-primary-tint p-3">
                        <span className="block font-label text-xs font-semibold text-on-primary-tint">
                          Rate
                        </span>
                        <span className="font-mono text-2xl font-bold tabular-nums text-on-primary-tint">
                          90%
                        </span>
                      </div>
                    </div>

                    {/* Mini Table Preview */}
                    <div className="overflow-hidden rounded-lg border border-border-subtle">
                      <table className="w-full border-collapse text-left">
                        <thead className="border-b border-border-subtle bg-surface-subtle">
                          <tr>
                            <th className="px-3.5 py-2.5 font-label text-xs font-semibold text-muted">
                              Roll No
                            </th>
                            <th className="px-3.5 py-2.5 font-label text-xs font-semibold text-muted">
                              Status
                            </th>
                            <th className="px-3.5 py-2.5 text-right font-label text-xs font-semibold text-muted">
                              Quick Mark
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                          {[
                            { roll: 101, status: "Present" },
                            { roll: 102, status: "Present" },
                            { roll: 103, status: "Absent" },
                            { roll: 104, status: "Present" },
                          ].map((row) => (
                            <tr key={row.roll}>
                              <td className="px-3.5 py-2.5 font-mono text-sm tabular-nums text-on-surface">
                                {row.roll}
                              </td>
                              <td className="px-3.5 py-2.5">
                                {row.status === "Present" ? (
                                  <span className="inline-flex items-center rounded-full bg-success-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-success-tint">
                                    Present
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full bg-danger-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-danger-tint">
                                    Absent
                                  </span>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-label text-xs font-semibold text-muted">
                                Marked
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Floating 3D Depth Card */}
                <div className="float-3d-badge absolute -bottom-4 -right-3 z-10 hidden items-center gap-2.5 rounded-xl border border-primary-border bg-surface px-4 py-2.5 shadow-md sm:flex">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-blue text-on-primary-blue">
                    <BarChart3 size={17} aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <span className="font-label text-xs font-semibold text-on-surface">
                      Session 1 - Class A
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-success-foreground">
                      90% Live Rate
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="border-b border-border-subtle bg-background py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-aos="fade-up"
              className="mb-12 flex max-w-2xl flex-col gap-3"
            >
              <span className="font-label text-xs font-semibold uppercase tracking-wider text-primary-blue">
                Features
              </span>
              <h2 className="font-headline text-3xl font-bold leading-tight tracking-tight text-on-surface sm:text-4xl">
                Everything you need for fast classroom roll call
              </h2>
              <p className="font-body text-[15px] leading-6 text-muted">
                Built for speed during lectures and labs—every attendance tool
                is one click away with zero account setup.
              </p>
            </div>

            <div className="stage-3d grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    data-aos="fade-up"
                    data-aos-delay={idx * 70}
                    className="h-full"
                  >
                    <TiltCard className="flex h-full flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-6 shadow-sm hover:border-primary-border">
                      <span
                        className={`depth-layer-sm inline-flex h-11 w-11 items-center justify-center rounded-lg ${feat.badgeClass}`}
                      >
                        <Icon size={22} aria-hidden="true" />
                      </span>
                      <h3 className="font-headline text-xl font-semibold text-on-surface">
                        {feat.title}
                      </h3>
                      <p className="font-body text-[15px] leading-6 text-on-surface-subtle">
                        {feat.description}
                      </p>
                    </TiltCard>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="border-b border-border-subtle bg-surface py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-aos="fade-up"
              className="mb-12 flex max-w-2xl flex-col gap-3"
            >
              <span className="font-label text-xs font-semibold uppercase tracking-wider text-primary-blue">
                How It Works
              </span>
              <h2 className="font-headline text-3xl font-bold leading-tight tracking-tight text-on-surface sm:text-4xl">
                From roll numbers to live reports in three steps
              </h2>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
              {STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    data-aos="fade-up"
                    data-aos-delay={idx * 90}
                    className="flex h-full flex-col gap-4 rounded-xl border border-border-subtle bg-surface p-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary-blue font-mono text-sm font-bold text-on-primary-blue">
                        {item.step}
                      </span>
                      <Icon
                        size={23}
                        className="text-primary-blue"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-headline text-xl font-semibold text-on-surface">
                      {item.title}
                    </h3>
                    <p className="font-body text-[15px] leading-6 text-on-surface-subtle">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="bg-surface py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div
              data-aos="zoom-in-up"
              className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-border-subtle bg-background p-8 sm:p-10 lg:grid-cols-12 lg:p-12"
            >
              <div className="flex flex-col gap-4 lg:col-span-8">
                <span className="font-label text-xs font-semibold uppercase tracking-wider text-primary-blue">
                  About
                </span>
                <h2 className="font-headline text-3xl font-bold leading-tight tracking-tight text-on-surface sm:text-4xl">
                  Designed to simplify everyday classroom attendance
                </h2>
                <p className="max-w-prose font-body text-lg leading-7 text-on-surface-subtle">
                  Student Attendance Tracker removes the friction from daily
                  roll calls. Instead of juggling paper sheets, spreadsheets, or
                  login portals, educators can open the dashboard directly,
                  generate a roll-number roster, record attendance with
                  on-screen controls or keyboard shortcuts, and export a dated
                  session report in moments.
                </p>
              </div>
              <div className="flex lg:col-span-4 lg:justify-end">
                <Link
                  href="/dashboard"
                  prefetch={true}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-blue px-6 py-3.5 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
                >
                  <span>Open Attendance Dashboard</span>
                  <ArrowRight size={19} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-subtle bg-surface py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary-blue text-on-primary-blue">
              <CheckSquare size={15} aria-hidden="true" />
            </span>
            <span className="font-headline text-sm font-semibold text-on-surface">
              Student Attendance Tracker
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#home"
              className="font-label text-xs font-semibold text-muted transition-colors hover:text-primary-blue"
            >
              Home
            </a>
            <a
              href="#features"
              className="font-label text-xs font-semibold text-muted transition-colors hover:text-primary-blue"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="font-label text-xs font-semibold text-muted transition-colors hover:text-primary-blue"
            >
              How It Works
            </a>
            <a
              href="#about"
              className="font-label text-xs font-semibold text-muted transition-colors hover:text-primary-blue"
            >
              About
            </a>
            <Link
              href="/dashboard"
              className="font-label text-xs font-semibold text-primary-blue transition-colors hover:text-secondary-blue"
            >
              Dashboard
            </Link>
            <Link
              href="/analytics"
              className="font-label text-xs font-semibold text-primary-blue transition-colors hover:text-secondary-blue"
            >
              Analytics
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
