"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  PlusCircle,
  Repeat,
  Save,
  Search,
  TrendingUp,
  Trash2,
  XCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import TiltCard from "@/components/TiltCard";
import {
  ACTIVE_SESSION_KEY,
  buildRoster,
  loadSavedSessions,
  persistSavedSessions,
} from "@/lib/sessions";

function getSessionRate(sess) {
  if (!sess.roster || sess.roster.length === 0) return 0;
  let p = 0;
  let t = 0;
  for (const r of sess.roster) {
    p += r.present;
    t += r.total;
  }
  return t > 0 ? Math.round((p / t) * 100) : 0;
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [savedSessions, setSavedSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState("all");
  const [currentFilter, setCurrentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copyLabel, setCopyLabel] = useState("Copy Report Summary");

  // New Section / Session inline form state
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStart, setNewStart] = useState("301");
  const [newEnd, setNewEnd] = useState("312");

  useEffect(() => {
    const loaded = loadSavedSessions();
    setSavedSessions(loaded);
    persistSavedSessions(loaded);
  }, []);

  // Compute Analytics from selected session or combined sessions
  const analytics = useMemo(() => {
    const list = savedSessions;
    const targetSessions =
      selectedSessionId === "all"
        ? list
        : list.filter((s) => s.id === selectedSessionId);
    const activeList = targetSessions.length > 0 ? targetSessions : list;

    const badgeLabel =
      selectedSessionId === "all"
        ? "All Sessions"
        : activeList[0]?.name || "All Sessions";

    let activeRoster = [];
    for (const s of activeList) {
      if (Array.isArray(s.roster)) {
        activeRoster = activeRoster.concat(s.roster);
      }
    }

    let totalPresent = 0;
    let totalMarks = 0;
    let alertsCount = 0;
    for (const r of activeRoster) {
      totalPresent += r.present;
      totalMarks += r.total;
      if (Math.round((r.present / r.total) * 100) < 75) alertsCount++;
    }
    const totalAbsent = totalMarks - totalPresent;
    const overallPct =
      totalMarks > 0 ? Math.round((totalPresent / totalMarks) * 100) : 0;

    // Trend chart bars
    const trendSource = activeList[0]?.trend || [];
    const trendBars = trendSource.map((pt, idx) => {
      let pctVal = pt.pct;
      if (selectedSessionId === "all" && activeList.length > 1) {
        let sum = 0;
        for (const ts of activeList) {
          sum += ts.trend?.[idx]?.pct ?? pt.pct;
        }
        pctVal = Math.round(sum / activeList.length);
      }
      return { label: pt.label, pct: pctVal };
    });

    return {
      badgeLabel,
      activeRoster,
      totalPresent,
      totalAbsent,
      alertsCount,
      overallPct,
      trendBars,
    };
  }, [savedSessions, selectedSessionId]);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim();
    return analytics.activeRoster.filter((row) => {
      const rate = Math.round((row.present / row.total) * 100);
      const matchesFilter =
        currentFilter === "all"
          ? true
          : currentFilter === "alert"
          ? rate < 75
          : rate === 100;
      const matchesSearch = !q ? true : String(row.roll).includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [analytics.activeRoster, currentFilter, searchQuery]);

  function handleSaveNewSection() {
    const startVal = parseInt(newStart, 10);
    const endVal = parseInt(newEnd, 10);
    if (
      isNaN(startVal) ||
      isNaN(endVal) ||
      startVal > endVal ||
      endVal - startVal > 500
    ) {
      return;
    }

    const fallbackName = `Session ${savedSessions.length + 1} - Class ${String.fromCharCode(
      65 + savedSessions.length
    )}`;
    const name = newName.trim() || fallbackName;

    const newSess = {
      id: `session-${Date.now()}`,
      name,
      startRoll: startVal,
      endRoll: endVal,
      trend: [
        { label: "Mon", pct: 84 },
        { label: "Tue", pct: 86 },
        { label: "Wed", pct: 80 },
        { label: "Thu", pct: 89 },
        { label: "Fri", pct: 82 },
        { label: "Sat", pct: 85 },
        { label: "Today", pct: 88 },
      ],
      roster: buildRoster(startVal, endVal, savedSessions.length),
    };

    const nextList = [...savedSessions, newSess];
    setSavedSessions(nextList);
    persistSavedSessions(nextList);
    setSelectedSessionId(newSess.id);
    setNewName("");
    setShowNewForm(false);
  }

  function handleReuseSession(sess) {
    try {
      localStorage.setItem(
        ACTIVE_SESSION_KEY,
        JSON.stringify({
          name: sess.name,
          startRoll: sess.startRoll,
          endRoll: sess.endRoll,
        })
      );
    } catch {}
    router.push("/dashboard?reuse=1");
  }

  function handleDeleteSession(sess) {
    const confirmed = window.confirm(
      `Delete "${sess.name}" and its saved report data? This cannot be undone.`
    );
    if (!confirmed) return;

    const nextSessions = savedSessions.filter((session) => session.id !== sess.id);
    setSavedSessions(nextSessions);
    persistSavedSessions(nextSessions);

    if (selectedSessionId === sess.id) {
      setSelectedSessionId("all");
    }
  }

  function handleCopyAnalytics() {
    const summary = `Attendance Report Analytics — Overall Rate: ${analytics.overallPct}% | Present Marks: ${analytics.totalPresent} | Absent Marks: ${analytics.totalAbsent} | Below 75% Alerts: ${analytics.alertsCount}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(summary).then(() => {
        setCopyLabel("Copied Summary");
        setTimeout(() => setCopyLabel("Copy Report Summary"), 2000);
      });
    }
  }

  const circumference = 301.59;
  const dashOffset =
    circumference - circumference * (analytics.overallPct / 100);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar variant="dashboard" activeRoute="analytics" />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Page Header */}
        <section
          data-aos="fade-down"
          className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
        >
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-3xl font-bold tracking-tight text-on-surface sm:text-4xl">
              Attendance Report Analytics
            </h1>
            <p className="font-body text-[15px] text-muted">
              Inspect session participation trends, present-to-absent ratios,
              and roll numbers needing follow-up.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 font-label text-sm font-semibold text-on-surface shadow-sm transition-colors duration-state-change hover:bg-surface-subtle"
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span>Back to Dashboard</span>
            </Link>

            <button
              type="button"
              onClick={handleCopyAnalytics}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-blue px-4 py-2 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue"
            >
              <Copy size={17} aria-hidden="true" />
              <span>{copyLabel}</span>
            </button>
          </div>
        </section>

        {/* Dynamic Sections & Saved Sessions */}
        <section
          aria-label="Dynamic Sections and Saved Sessions"
          data-aos="fade-up"
          className="flex flex-col gap-5 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <h2 className="font-headline text-2xl font-semibold text-on-surface">
                  Sections &amp; Saved Sessions
                </h2>
                <span className="whitespace-nowrap rounded-full bg-primary-tint px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-on-primary-tint">
                  {analytics.badgeLabel}
                </span>
              </div>
              <p className="font-body text-[15px] text-muted">
                Switch between saved class sessions, create a new dynamic
                section, or reuse any session in the Dashboard.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowNewForm((prev) => !prev)}
              className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-primary-border bg-primary-tint px-4 py-2 font-label text-sm font-semibold text-on-primary-tint transition-colors duration-state-change hover:bg-surface-subtle sm:self-auto"
            >
              <PlusCircle size={17} aria-hidden="true" />
              <span>New Section / Session</span>
            </button>
          </div>

          {/* Inline Create Dynamic Section Form */}
          {showNewForm && (
            <div className="grid grid-cols-1 items-end gap-3 rounded-lg border border-border-subtle bg-background p-4 sm:grid-cols-12">
              <label className="flex flex-col gap-1.5 sm:col-span-5">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Section / Session Name
                </span>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Session 3 - Class C"
                  className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 font-body text-sm text-on-surface placeholder:text-muted focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-xs font-semibold text-on-surface">
                  Start Roll
                </span>
                <input
                  type="number"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-on-surface focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                />
              </label>
              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-label text-xs font-semibold text-on-surface">
                  End Roll
                </span>
                <input
                  type="number"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="w-full rounded-lg border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-on-surface focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                />
              </label>
              <div className="flex items-center gap-2 sm:col-span-3">
                <button
                  type="button"
                  onClick={handleSaveNewSection}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary-blue px-4 py-2 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors hover:bg-secondary-blue"
                >
                  <Save size={17} aria-hidden="true" />
                  <span>Save Section</span>
                </button>
              </div>
            </div>
          )}

          {/* Saved Sessions Grid */}
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Combined All Sessions Card */}
            <article
              className={`flex h-full flex-col justify-between gap-3 rounded-xl p-4 transition-colors ${
                selectedSessionId === "all"
                  ? "border-2 border-primary-blue bg-primary-tint"
                  : "border border-border-subtle bg-background hover:border-primary-border"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-headline text-base font-semibold text-on-surface">
                    All Saved Sessions
                  </h3>
                  <p className="font-mono text-xs tabular-nums text-muted">
                    {savedSessions.length} active sections
                  </p>
                </div>
                <span className="rounded-full bg-surface px-2 py-0.5 font-label text-xs font-semibold text-primary-blue">
                  Combined
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionId("all")}
                className={`w-full rounded-lg py-2 font-label text-xs font-semibold transition-colors ${
                  selectedSessionId === "all"
                    ? "bg-primary-blue text-on-primary-blue"
                    : "border border-border-strong bg-surface text-on-surface hover:bg-surface-subtle"
                }`}
              >
                {selectedSessionId === "all"
                  ? "Viewing Combined Analytics"
                  : "View Combined Analytics"}
              </button>
            </article>

            {/* Individual Session Cards */}
            {savedSessions.map((sess) => {
              const isSelected = selectedSessionId === sess.id;
              const rate = getSessionRate(sess);
              return (
                <article
                  key={sess.id}
                  className={`flex h-full flex-col justify-between gap-3 rounded-xl p-4 transition-colors ${
                    isSelected
                      ? "border-2 border-primary-blue bg-primary-tint"
                      : "border border-border-subtle bg-background hover:border-primary-border"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-headline text-base font-semibold text-on-surface">
                        {sess.name}
                      </h3>
                      <p className="font-mono text-xs tabular-nums text-muted">
                        Roll #{sess.startRoll} – #{sess.endRoll}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                        rate >= 75
                          ? "bg-success-tint text-on-success-tint"
                          : "bg-danger-tint text-on-danger-tint"
                      }`}
                    >
                      {rate}%
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSessionId(sess.id)}
                      className={`rounded-lg px-2 py-2 font-label text-xs font-semibold transition-colors ${
                        isSelected
                          ? "bg-primary-blue text-on-primary-blue"
                          : "border border-border-strong bg-surface text-on-surface hover:bg-surface-subtle"
                      }`}
                    >
                      {isSelected ? "Viewing" : "Analytics"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReuseSession(sess)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-primary-border bg-surface px-2 py-2 font-label text-xs font-semibold text-primary-blue transition-colors hover:bg-primary-tint"
                    >
                      <Repeat size={14} aria-hidden="true" />
                      <span>Reuse</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(sess)}
                      aria-label={`Delete ${sess.name} session`}
                      title={`Delete ${sess.name}`}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-danger/30 bg-surface px-2 py-2 font-label text-xs font-semibold text-danger-foreground transition-colors hover:bg-danger-tint"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
            {savedSessions.length === 0 && (
              <div className="flex min-h-28 items-center justify-center rounded-xl border border-dashed border-border-strong bg-background p-5 text-center font-body text-sm text-muted sm:col-span-2 lg:col-span-3">
                No saved sessions. Save an attendance session from the
                dashboard to see it here.
              </div>
            )}
          </div>
        </section>

        {/* KPI Summary Row (3D Tilt Cards) */}
        <section
          aria-label="Analytics Key Metrics"
          className="stage-3d grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
        >
          <div data-aos="fade-up" data-aos-delay="0" className="h-full">
            <TiltCard className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm hover:border-primary-border">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-sm font-semibold text-muted">
                  Overall Rate
                </span>
                <span className="depth-layer-sm inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-tint text-on-primary-tint">
                  <TrendingUp size={19} aria-hidden="true" />
                </span>
              </div>
              <div className="depth-layer-sm flex items-baseline justify-between gap-2">
                <div className="font-mono text-2xl font-bold tabular-nums text-primary-blue">
                  {analytics.overallPct}%
                </div>
                <span className="inline-flex items-center rounded-full bg-success-tint px-2 py-0.5 font-label text-xs font-semibold text-on-success-tint">
                  +3.4%
                </span>
              </div>
            </TiltCard>
          </div>

          <div data-aos="fade-up" data-aos-delay="60" className="h-full">
            <TiltCard className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm hover:border-primary-border">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-sm font-semibold text-muted">
                  Present Marks
                </span>
                <span className="depth-layer-sm inline-flex h-9 w-9 items-center justify-center rounded-lg bg-success-tint text-on-success-tint">
                  <CheckCircle2 size={19} aria-hidden="true" />
                </span>
              </div>
              <div className="depth-layer-sm font-mono text-2xl font-bold tabular-nums text-on-success-tint">
                {analytics.totalPresent}
              </div>
            </TiltCard>
          </div>

          <div data-aos="fade-up" data-aos-delay="120" className="h-full">
            <TiltCard className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm hover:border-primary-border">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-sm font-semibold text-muted">
                  Absent Marks
                </span>
                <span className="depth-layer-sm inline-flex h-9 w-9 items-center justify-center rounded-lg bg-danger-tint text-on-danger-tint">
                  <XCircle size={19} aria-hidden="true" />
                </span>
              </div>
              <div className="depth-layer-sm font-mono text-2xl font-bold tabular-nums text-danger-foreground">
                {analytics.totalAbsent}
              </div>
            </TiltCard>
          </div>

          <div data-aos="fade-up" data-aos-delay="180" className="h-full">
            <TiltCard className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm hover:border-primary-border">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-sm font-semibold text-muted">
                  Below 75% Alert
                </span>
                <span className="depth-layer-sm inline-flex h-9 w-9 items-center justify-center rounded-lg bg-warning-tint text-on-warning-tint">
                  <AlertTriangle size={19} aria-hidden="true" />
                </span>
              </div>
              <div className="depth-layer-sm font-mono text-2xl font-bold tabular-nums text-on-warning-tint">
                {analytics.alertsCount}
              </div>
            </TiltCard>
          </div>
        </section>

        {/* Charts Row */}
        <section
          aria-label="Attendance Visualizations"
          className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
        >
          {/* Session Attendance Trend 3D Bar Chart */}
          <article
            data-aos="fade-right"
            className="flex flex-col justify-between gap-6 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm sm:p-6 lg:col-span-8"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-headline text-2xl font-semibold text-on-surface">
                  Session Attendance Trend
                </h2>
                <p className="font-body text-[15px] text-muted">
                  Attendance percentages recorded in saved session data.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-surface-subtle px-2.5 py-1 font-label text-xs font-semibold text-on-surface-subtle sm:self-auto">
                <span className="h-2 w-2 rounded-full bg-primary-blue" />
                <span>Target: 75%</span>
              </span>
            </div>

            <div className="stage-3d grid h-56 grid-cols-7 items-end gap-3 border-b border-border-subtle pt-6 sm:gap-4">
              {analytics.trendBars.length === 0 ? (
                <div className="col-span-7 flex h-full items-center justify-center text-center font-body text-sm text-muted">
                  No saved attendance data yet. Save a session from the
                  dashboard to view analytics.
                </div>
              ) : (
                analytics.trendBars.map((pt) => {
                  const barColor =
                    pt.pct >= 75 ? "bg-primary-blue" : "bg-danger";
                  return (
                    <div
                      key={pt.label}
                      className="flex h-full flex-col items-center justify-end gap-2"
                    >
                      <span className="font-mono text-xs font-semibold tabular-nums text-on-surface-subtle">
                        {pt.pct}%
                      </span>
                      <div className="flex w-full max-w-[44px] flex-1 items-end overflow-hidden rounded-sm border border-border-subtle bg-background">
                        <div
                          className={`bar-3d w-full rounded-t-sm ${barColor}`}
                          style={{ height: `${pt.pct}%` }}
                        />
                      </div>
                      <span className="pb-2 font-label text-xs font-semibold text-muted">
                        {pt.label}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </article>

          {/* 3D Donut Status Breakdown */}
          <article
            data-aos="fade-left"
            data-aos-delay="100"
            className="flex flex-col justify-between gap-6 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm sm:p-6 lg:col-span-4"
          >
            <div>
              <h2 className="font-headline text-2xl font-semibold text-on-surface">
                Status Breakdown
              </h2>
              <p className="font-body text-[15px] text-muted">
                Share of total marks recorded.
              </p>
            </div>

            <div className="stage-3d flex items-center justify-center py-2">
              <div className="donut-3d-stage relative flex h-40 w-40 items-center justify-center">
                <svg
                  viewBox="0 0 120 120"
                  className="h-full w-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    strokeWidth="14"
                    className="stroke-current text-danger-tint"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset.toFixed(2)}
                    className="stroke-current text-success-foreground transition-all duration-300"
                  />
                </svg>
                <div className="depth-layer-sm absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-bold tabular-nums text-on-surface">
                    {analytics.overallPct}%
                  </span>
                  <span className="font-label text-xs font-semibold text-muted">
                    Present
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border-subtle pt-2">
              <div className="flex flex-col gap-1 rounded-lg border border-border-subtle bg-background p-3">
                <span className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-on-success-tint">
                  <span className="h-2.5 w-2.5 rounded-full bg-success-strong" />
                  <span>Present</span>
                </span>
                <span className="font-mono text-base font-bold tabular-nums text-on-surface">
                  {analytics.totalPresent}
                </span>
              </div>

              <div className="flex flex-col gap-1 rounded-lg border border-border-subtle bg-background p-3">
                <span className="inline-flex items-center gap-1.5 font-label text-xs font-semibold text-on-danger-tint">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger" />
                  <span>Absent</span>
                </span>
                <span className="font-mono text-base font-bold tabular-nums text-on-surface">
                  {analytics.totalAbsent}
                </span>
              </div>
            </div>
          </article>
        </section>

        {/* Roll-Number Breakdown Table */}
        <section
          aria-label="Student Attendance Breakdown Table"
          data-aos="fade-up"
          data-aos-delay="100"
          className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-sm"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-border-subtle p-5 sm:px-6 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-2xl font-semibold text-on-surface">
                Roll-Number Analytics
              </h2>
              <p className="font-body text-[15px] text-muted">
                Per-student attendance rate and status threshold indicators.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex items-center">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 text-muted"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search roll no..."
                  aria-label="Search roll number"
                  className="w-full rounded-lg border border-border-strong bg-background py-1.5 pl-9 pr-3 font-mono text-sm text-on-surface placeholder:text-muted focus:border-primary-blue focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors sm:w-48"
                />
              </div>

              <div
                role="group"
                aria-label="Filter roll analytics"
                className="inline-flex items-center gap-1 self-start rounded-lg border border-border-subtle bg-background p-1 sm:self-auto"
              >
                {[
                  { id: "all", label: "All" },
                  { id: "alert", label: "Below 75%" },
                  { id: "perfect", label: "100% Streak" },
                ].map((tab) => {
                  const active = currentFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCurrentFilter(tab.id)}
                      className={`rounded-md px-3 py-1.5 font-label text-xs font-semibold transition-colors ${
                        active
                          ? "bg-primary-blue text-on-primary-blue"
                          : "text-on-surface-subtle hover:bg-surface-subtle"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border-subtle bg-surface-subtle">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 font-label text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Roll No
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 font-label text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Student
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 font-label text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Present / Total
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 font-label text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Attendance Rate
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-right font-label text-xs font-semibold uppercase tracking-wider text-muted"
                  >
                    Standing
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredRoster.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center font-body text-[15px] text-muted"
                    >
                      No roll numbers match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map((row, idx) => {
                    const rate = Math.round((row.present / row.total) * 100);
                    const barCls =
                      rate < 75 ? "bg-danger" : "bg-success-strong";

                    return (
                      <tr
                        key={`${row.roll}-${idx}`}
                        className="transition-colors duration-state-change hover:bg-background"
                      >
                        <td className="px-6 py-3.5 font-mono text-sm font-bold tabular-nums text-on-surface">
                          #{row.roll}
                        </td>
                        <td className="px-6 py-3.5 font-body text-[15px] text-on-surface">
                          Student {row.roll}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-sm tabular-nums text-on-surface-subtle">
                          {row.present} / {row.total}
                        </td>
                        <td className="px-6 py-3.5">
                          <div className="flex max-w-[180px] items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                              <div
                                className={`h-full rounded-full ${barCls}`}
                                style={{ width: `${rate}%` }}
                              />
                            </div>
                            <span className="font-mono text-xs font-semibold tabular-nums text-on-surface">
                              {rate}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          {rate < 75 ? (
                            <span className="inline-flex items-center rounded-full bg-danger-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-danger-tint">
                              Below 75%
                            </span>
                          ) : rate === 100 ? (
                            <span className="inline-flex items-center rounded-full bg-success-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-success-tint">
                              100% Streak
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-primary-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-primary-tint">
                              On Track
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
