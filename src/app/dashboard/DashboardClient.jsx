"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AOS from "aos";
import {
  BookmarkPlus,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FileDown,
  Hash,
  Info,
  ListChecks,
  Mic,
  MicOff,
  Percent,
  RotateCcw,
  Search,
  Users,
  X,
  XCircle,
  Zap,
  AlertTriangle,
  Repeat,
  Volume2,
  VolumeX,
  Gauge,
  Minus,
  Plus,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import {
  ACTIVE_SESSION_KEY,
  STORAGE_KEY,
  loadSavedSessions,
  persistSavedSessions,
} from "@/lib/sessions";

function formatNowTime() {
  try {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Just now";
  }
}

function getSpeechVoiceKey(voice) {
  return voice.voiceURI || `${voice.name}::${voice.lang}`;
}

export default function DashboardPage() {
  // Setup & Session state
  const [showSetup, setShowSetup] = useState(true);
  const [sessionName, setSessionName] = useState("Session 1 - Class A");
  const [activeSessionTitle, setActiveSessionTitle] =
    useState("Session 1 - Class A");
  const [startRoll, setStartRoll] = useState("101");
  const [endRoll, setEndRoll] = useState("112");
  const [setupError, setSetupError] = useState("");
  const [savedSessions, setSavedSessions] = useState([]);

  // Roster & Attendance state
  const [students, setStudents] = useState([]);
  const [specificRoll, setSpecificRoll] = useState("");
  const [currentFilter, setCurrentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [todayLabel, setTodayLabel] = useState("Today's Session");

  // Sequential Roll Call View state
  const [sequentialIndex, setSequentialIndex] = useState(-1);

  // Refresh AOS whenever view mode transitions (Setup <-> Workspace or Roll Call opens)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      AOS.refresh();
    });
    return () => cancelAnimationFrame(frame);
  }, [showSetup, sequentialIndex >= 0]);

  // Banner & Feedback state
  const [banner, setBanner] = useState(null);
  const [saveLabel, setSaveLabel] = useState("Save Session");
  const [copyLabel, setCopyLabel] = useState("Copy Summary Report");

  // Voice Attendance state (SpeechSynthesis card click/tab + sequential callout)
  const [voiceOnCardFocus, setVoiceOnCardFocus] = useState(true);
  const [voiceRate, setVoiceRate] = useState(1.0);
  const voiceRateRef = useRef(1.0);
  const [speechVoices, setSpeechVoices] = useState([]);
  const [voiceChoice, setVoiceChoice] = useState("auto");
  const voiceChoiceRef = useRef("auto");
  const [speakingRoll, setSpeakingRoll] = useState(null);
  const [isVoiceCallActive, setIsVoiceCallActive] = useState(false);
  const voiceCallActiveRef = useRef(false);
  const voiceCallTimerRef = useRef(null);
  const lastSpokenRef = useRef({ roll: null, time: 0 });
  const cardRefs = useRef({});

  useEffect(() => {
    try {
      const savedVoiceChoice = localStorage.getItem("attendance-voice-choice");
      if (savedVoiceChoice) {
        voiceChoiceRef.current = savedVoiceChoice;
        setVoiceChoice(savedVoiceChoice);
      }
    } catch {}

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const refreshVoices = () => {
      setSpeechVoices(window.speechSynthesis.getVoices());
    };

    refreshVoices();
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", refreshVoices);
    };
  }, []);

  function updateVoiceSpeed(nextRate) {
    const clamped = Math.min(3.0, Math.max(0.5, Number(nextRate.toFixed(2))));
    setVoiceRate(clamped);
    voiceRateRef.current = clamped;
  }

  function handleVoiceChoiceChange(event) {
    const nextChoice = event.target.value;
    voiceChoiceRef.current = nextChoice;
    setVoiceChoice(nextChoice);

    try {
      if (nextChoice === "auto") {
        localStorage.removeItem("attendance-voice-choice");
      } else {
        localStorage.setItem("attendance-voice-choice", nextChoice);
      }
    } catch {}
  }

  const rollCallSectionRef = useRef(null);

  useEffect(() => {
    try {
      setTodayLabel(
        new Date().toLocaleDateString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      );
    } catch {}

    const list = loadSavedSessions();
    setSavedSessions(list);

    // Check if redirected from Analytics "Reuse" button
    try {
      if (window.location.search.includes("reuse=1")) {
        const activeRaw = localStorage.getItem(ACTIVE_SESSION_KEY);
        if (activeRaw) {
          const activeSess = JSON.parse(activeRaw);
          if (activeSess?.startRoll && activeSess?.endRoll) {
            const name = activeSess.name || "Saved Session";
            setSessionName(name);
            setActiveSessionTitle(name);
            setStartRoll(String(activeSess.startRoll));
            setEndRoll(String(activeSess.endRoll));
            generateStudentTable(
              activeSess.startRoll,
              activeSess.endRoll,
              name
            );
          }
        }
      }
    } catch {}

    return () => {
      voiceCallActiveRef.current = false;
      if (voiceCallTimerRef.current) clearTimeout(voiceCallTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function saveRecords(nextStudents) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStudents));
    } catch {}
  }

  function showStatusBanner(message, type = "info") {
    setBanner({ message, type });
  }

  function generateStudentTable(startVal, endVal, explicitSessionName) {
    const s = parseInt(startVal, 10);
    const e = parseInt(endVal, 10);
    if (isNaN(s) || isNaN(e) || s > e) {
      setSetupError(
        "Enter a valid Starting Roll No and Ending Roll No (Start <= End)."
      );
      return;
    }
    if (e - s > 500) {
      setSetupError("Please generate up to 500 roll numbers at a time.");
      return;
    }

    setSetupError("");
    stopVoiceRollCall();
    const nextStudents = [];
    for (let r = s; r <= e; r++) {
      nextStudents.push({ roll: r, status: "pending", updated: "—" });
    }

    const title = (explicitSessionName ?? sessionName).trim() || "Active Session";
    setActiveSessionTitle(title);
    setStudents(nextStudents);
    setSequentialIndex(-1);
    setCurrentFilter("all");
    setSearchQuery("");
    saveRecords(nextStudents);
    setShowSetup(false);
    showStatusBanner(
      `Generated student table for Roll No ${s} to ${e}.`,
      "success"
    );
  }

  const markStudent = useCallback((roll, status) => {
    let found = false;
    setStudents((prev) => {
      const next = prev.map((st) => {
        if (st.roll === roll) {
          found = true;
          return { ...st, status, updated: formatNowTime() };
        }
        return st;
      });
      if (found) saveRecords(next);
      return next;
    });
    return found;
  }, []);

  function markStudentSyncCheck(roll, status) {
    const exists = students.some((st) => st.roll === roll);
    if (!exists) {
      showStatusBanner(
        `Roll No ${roll} is not in the current student table.`,
        "warning"
      );
      return false;
    }
    markStudent(roll, status);
    return true;
  }

  // Speak any text or roll number cleanly via Web Speech API
  const speakText = useCallback((text, rollNumber = null, onComplete) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (onComplete) onComplete();
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = voiceRateRef.current;
      utterance.pitch = 1;

      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find(
          (voice) => getSpeechVoiceKey(voice) === voiceChoiceRef.current
        ) ||
        voices.find((voice) => voice.lang?.toLowerCase().startsWith("hi-in")) ||
        voices.find((voice) => voice.lang?.toLowerCase().startsWith("en-in")) ||
        voices.find((voice) => voice.lang?.toLowerCase().startsWith("en")) ||
        voices[0];

      utterance.lang = preferredVoice?.lang || "en-IN";
      if (preferredVoice) utterance.voice = preferredVoice;

      if (rollNumber !== null) setSpeakingRoll(rollNumber);

      utterance.onend = () => {
        if (rollNumber !== null) {
          setSpeakingRoll((curr) => (curr === rollNumber ? null : curr));
        }
        if (onComplete) onComplete();
      };
      utterance.onerror = () => {
        if (rollNumber !== null) {
          setSpeakingRoll((curr) => (curr === rollNumber ? null : curr));
        }
        if (onComplete) onComplete();
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      if (onComplete) onComplete();
    }
  }, []);

  function markAll(status) {
    stopVoiceRollCall();
    const t = formatNowTime();
    const next = students.map((st) => ({
      ...st,
      status,
      updated: status === "pending" ? "—" : t,
    }));
    setStudents(next);
    setSequentialIndex(-1);
    saveRecords(next);

    if (status === "present") {
      if (voiceOnCardFocus) speakText("All present");
      showStatusBanner(
        `Marked all ${next.length} students as Present.`,
        "success"
      );
    } else if (status === "absent") {
      if (voiceOnCardFocus) speakText("All absent");
      showStatusBanner(
        `Marked all ${next.length} students as Absent.`,
        "absent"
      );
    } else {
      showStatusBanner(
        `Reset attendance for all ${next.length} students.`,
        "info"
      );
    }
  }

  function handleIndividualMark(status) {
    const roll = parseInt(specificRoll, 10);
    if (isNaN(roll)) {
      showStatusBanner(
        `Enter a valid roll number to mark ${status}.`,
        "warning"
      );
      return;
    }
    if (markStudentSyncCheck(roll, status)) {
      if (voiceOnCardFocus) {
        speakText(status === "present" ? "Present" : "Absent", roll);
      }
      showStatusBanner(
        `Marked Roll No ${roll} as ${
          status === "present" ? "Present" : "Absent"
        }.`,
        status === "present" ? "success" : "absent"
      );
      setSpecificRoll("");
    }
  }

  // Mark a student and speak "Present" or "Absent" when voice feedback is enabled
  const markStudentWithVoice = useCallback(
    (roll, status) => {
      markStudent(roll, status);
      if (voiceOnCardFocus) {
        speakText(status === "present" ? "Present" : "Absent", roll);
      }
    },
    [markStudent, voiceOnCardFocus, speakText]
  );

  // Sequential Roll Call Helpers
  const isRollCallOpen =
    sequentialIndex >= 0 && sequentialIndex < students.length;

  const markCurrentAndAdvance = useCallback(
    (status) => {
      if (sequentialIndex < 0 || sequentialIndex >= students.length) return;
      const targetRoll = students[sequentialIndex].roll;
      markStudent(targetRoll, status);

      const advance = () => {
        const nextIdx = sequentialIndex + 1;
        if (nextIdx >= students.length) {
          setSequentialIndex(-1);
          showStatusBanner(
            `Roll call completed for all ${students.length} students.`,
            "success"
          );
        } else {
          setSequentialIndex(nextIdx);
        }
      };

      const label = status === "present" ? "Present" : "Absent";
      if (voiceOnCardFocus) {
        let didAdvance = false;
        const safeAdvance = () => {
          if (didAdvance) return;
          didAdvance = true;
          advance();
        };
        const maxWait = Math.max(350, Math.round(1100 / voiceRateRef.current));
        const fallbackTimer = setTimeout(safeAdvance, maxWait);
        speakText(label, targetRoll, () => {
          clearTimeout(fallbackTimer);
          safeAdvance();
        });
      } else {
        advance();
      }
    },
    [sequentialIndex, students, markStudent, voiceOnCardFocus, speakText]
  );

  // Keyboard shortcuts during Roll Call Attendance View
  useEffect(() => {
    if (!isRollCallOpen) return;

    function handleKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      const key = e.key.toLowerCase();
      if (key === "p") {
        e.preventDefault();
        markCurrentAndAdvance("present");
      } else if (key === "a") {
        e.preventDefault();
        markCurrentAndAdvance("absent");
      } else if (e.key === "ArrowLeft" && sequentialIndex > 0) {
        e.preventDefault();
        setSequentialIndex((idx) => idx - 1);
      } else if (e.key === "ArrowRight" && sequentialIndex < students.length - 1) {
        e.preventDefault();
        setSequentialIndex((idx) => idx + 1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        setSequentialIndex(-1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRollCallOpen, sequentialIndex, students.length, markCurrentAndAdvance]);

  function handleStartTakeAttendance() {
    if (students.length === 0) {
      showStatusBanner(
        "Generate a student table first before taking attendance.",
        "warning"
      );
      return;
    }
    setSequentialIndex(0);
    setBanner(null);
    setTimeout(() => {
      rollCallSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 50);
  }

  // Triggered when a user clicks on or tabs onto a student roll card
  const triggerCardVoiceSpeak = useCallback(
    (roll, force = false) => {
      const now = Date.now();
      if (
        !force &&
        lastSpokenRef.current.roll === roll &&
        now - lastSpokenRef.current.time < 280
      ) {
        return;
      }
      lastSpokenRef.current = { roll, time: now };

      // Pause auto-sequence if user manually selects a specific card
      if (voiceCallActiveRef.current) {
        voiceCallActiveRef.current = false;
        setIsVoiceCallActive(false);
        if (voiceCallTimerRef.current) clearTimeout(voiceCallTimerRef.current);
      }

      speakText(String(roll), roll);
    },
    [speakText]
  );

  // Speak roll number when stepping through Roll Call Attendance View
  useEffect(() => {
    if (sequentialIndex >= 0 && sequentialIndex < students.length && voiceOnCardFocus) {
      const roll = students[sequentialIndex].roll;
      speakText(String(roll), roll);
    }
  }, [sequentialIndex, students, voiceOnCardFocus, speakText]);

  // Sequential Voice Attendance Roll Call
  function stopVoiceRollCall() {
    voiceCallActiveRef.current = false;
    setIsVoiceCallActive(false);
    setSpeakingRoll(null);
    if (voiceCallTimerRef.current) clearTimeout(voiceCallTimerRef.current);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function runVoiceRollStep(index, roster) {
    if (!voiceCallActiveRef.current) return;

    if (index >= roster.length) {
      voiceCallActiveRef.current = false;
      setIsVoiceCallActive(false);
      setSpeakingRoll(null);
      speakText("Attendance completed.");
      showStatusBanner(
        `Voice roll call completed for all ${roster.length} students.`,
        "success"
      );
      return;
    }

    const student = roster[index];
    showStatusBanner(
      `Voice Roll Call: Speaking Roll No ${student.roll} (${index + 1} of ${roster.length}). Click Present/Absent or press Stop.`,
      "mic"
    );

    const cardEl = cardRefs.current[student.roll];
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    speakText(String(student.roll), student.roll, () => {
      if (!voiceCallActiveRef.current) return;
      const pauseMs = Math.max(350, Math.round(950 / voiceRateRef.current));
      voiceCallTimerRef.current = setTimeout(() => {
        runVoiceRollStep(index + 1, roster);
      }, pauseMs);
    });
  }

  function handleToggleVoice() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showStatusBanner(
        "Speech synthesis is not supported in this browser.",
        "warning"
      );
      return;
    }

    if (students.length === 0) {
      showStatusBanner(
        "Generate a student table first before starting guided roll call.",
        "warning"
      );
      return;
    }

    if (isVoiceCallActive) {
      stopVoiceRollCall();
      showStatusBanner("Guided roll call stopped.", "info");
      return;
    }

    voiceCallActiveRef.current = true;
    setIsVoiceCallActive(true);
    runVoiceRollStep(0, students);
  }

  // Save Session to localStorage (connects to /analytics)
  function handleSaveSession() {
    if (students.length === 0) return;
    const name = activeSessionTitle || "Saved Session";
    const startR = students[0].roll;
    const endR = students[students.length - 1].roll;
    const list = loadSavedSessions();

    const rosterData = students.map((st) => ({
      roll: st.roll,
      present: st.status === "present" ? 1 : 0,
      total: 1,
    }));
    const presentCount = students.filter((st) => st.status === "present").length;
    const pct = Math.round((presentCount / students.length) * 100);

    const existingIdx = list.findIndex(
      (s) => s.name.toLowerCase() === name.toLowerCase()
    );

    const entry = {
      id: existingIdx >= 0 ? list[existingIdx].id : `session-${Date.now()}`,
      name,
      startRoll: startR,
      endRoll: endR,
      trend: [
        { label: "Mon", pct: 84 },
        { label: "Tue", pct: 86 },
        { label: "Wed", pct: 80 },
        { label: "Thu", pct: 88 },
        { label: "Fri", pct: 82 },
        { label: "Sat", pct: 85 },
        { label: "Today", pct },
      ],
      roster: rosterData,
    };

    if (existingIdx >= 0) list[existingIdx] = entry;
    else list.push(entry);

    persistSavedSessions(list);
    setSavedSessions(list);
    setSaveLabel("Session Saved");
    setTimeout(() => setSaveLabel("Save Session"), 2000);
    showStatusBanner(
      `Saved "${name}" (#${startR}–#${endR}) for reuse and analytics.`,
      "success"
    );
  }

  // Computed Stats & Filtered Cards
  const stats = useMemo(() => {
    const total = students.length;
    const presentRolls = [];
    const absentRolls = [];

    for (const st of students) {
      if (st.status === "present") presentRolls.push(st.roll);
      else if (st.status === "absent") absentRolls.push(st.roll);
    }

    const pct = total > 0 ? Math.round((presentRolls.length / total) * 100) : 0;
    return {
      total,
      present: presentRolls.length,
      absent: absentRolls.length,
      pct,
      presentRolls,
      absentRolls,
    };
  }, [students]);

  const visibleStudents = useMemo(() => {
    const q = searchQuery.trim();
    return students.filter((st) => {
      const matchesFilter =
        currentFilter === "all" ? true : st.status === currentFilter;
      const matchesSearch = !q ? true : String(st.roll).includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [students, currentFilter, searchQuery]);

  function handleCopyReport() {
    const summary = `Attendance Report — Total: ${stats.total} | Present: ${
      stats.present
    } (${stats.pct}%) | Absent: ${stats.absent}\nPresent Roll Nos: ${
      stats.presentRolls.join(", ") || "None"
    }\nAbsent Roll Nos: ${stats.absentRolls.join(", ") || "None"}`;

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(summary)
        .then(() => {
          setCopyLabel("Copied Report");
          setTimeout(() => setCopyLabel("Copy Summary Report"), 2000);
        })
        .catch(() => showStatusBanner(summary, "info"));
    } else {
      showStatusBanner(summary, "info");
    }
  }

  function handleExportCsv() {
    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
    const rows = [
      ["Session", activeSessionTitle || "Attendance session"],
      ["Date", date],
      ["Total students", stats.total],
      ["Present", stats.present],
      ["Absent", stats.absent],
      ["Not marked", stats.total - stats.present - stats.absent],
      [],
      ["Roll number", "Status", "Last updated"],
      ...students.map((student) => [
        student.roll,
        student.status === "pending"
          ? "Not marked"
          : student.status[0].toUpperCase() + student.status.slice(1),
        student.updated === "—" ? "" : student.updated,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            let value = String(cell ?? "");
            if (typeof cell === "string" && /^[\t\r\n ]*[=+\-@]/.test(value)) {
              value = `'${value}`;
            }
            return `"${value.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\r\n");
    const safeName = (activeSessionTitle || "attendance")
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-+|-+$/g, "") || "attendance";

    try {
      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${safeName}-${date}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showStatusBanner("Attendance CSV downloaded.", "success");
    } catch {
      showStatusBanner(
        "The attendance file could not be downloaded.",
        "warning"
      );
    }
  }

  const currentSeqStudent = isRollCallOpen ? students[sequentialIndex] : null;
  const seqPct = isRollCallOpen
    ? Math.round(((sequentialIndex + 1) / students.length) * 100)
    : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar variant="dashboard" activeRoute="dashboard" />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
        {/* Initial Centered Setup View */}
        {showSetup ? (
          <section
            aria-label="Generate Student Table"
            className="flex flex-1 items-center justify-center py-8 sm:py-16"
          >
            <div className="flex w-full max-w-lg flex-col gap-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-md sm:p-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary-tint text-on-primary-tint">
                  <Hash size={24} aria-hidden="true" />
                </span>
                <h1 className="font-headline text-2xl font-semibold text-on-surface">
                  Generate Student List
                </h1>
                <p className="font-body text-[15px] text-muted">
                  Enter the starting and ending roll numbers to create your
                  attendance table.
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-sm font-semibold text-on-surface">
                  Session / Class Name
                </span>
                <input
                  type="text"
                  value={sessionName}
                  onChange={(e) => setSessionName(e.target.value)}
                  placeholder="e.g. Session 1 - Class A"
                  className="w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 font-body text-[15px] text-on-surface placeholder:text-muted focus:border-primary-blue focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-sm font-semibold text-on-surface">
                    Starting Roll No
                  </span>
                  <input
                    id="startRoll"
                    type="number"
                    value={startRoll}
                    onChange={(e) => setStartRoll(e.target.value)}
                    placeholder="e.g. 101"
                    className="w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 font-mono text-sm text-on-surface placeholder:text-muted focus:border-primary-blue focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-sm font-semibold text-on-surface">
                    Ending Roll No
                  </span>
                  <input
                    id="endRoll"
                    type="number"
                    value={endRoll}
                    onChange={(e) => setEndRoll(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter")
                        generateStudentTable(startRoll, endRoll);
                    }}
                    placeholder="e.g. 112"
                    className="w-full rounded-lg border border-border-strong bg-background px-3.5 py-2.5 font-mono text-sm text-on-surface placeholder:text-muted focus:border-primary-blue focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                  />
                </label>
              </div>

              {setupError && (
                <p
                  role="alert"
                  className="text-center font-body text-sm font-medium text-danger-foreground"
                >
                  {setupError}
                </p>
              )}

              <button
                type="button"
                onClick={() => generateStudentTable(startRoll, endRoll)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-blue px-5 py-3 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-blue"
              >
                <span>Generate</span>
              </button>

              {/* Saved Sessions Quick Reuse */}
              <div className="flex flex-col gap-2.5 border-t border-border-subtle pt-4">
                <span className="font-label text-xs font-semibold text-muted">
                  Saved Sessions (Click to Reuse)
                </span>
                <div className="flex flex-wrap gap-2">
                  {savedSessions.map((sess) => (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => {
                        setSessionName(sess.name);
                        setStartRoll(String(sess.startRoll));
                        setEndRoll(String(sess.endRoll));
                        generateStudentTable(
                          sess.startRoll,
                          sess.endRoll,
                          sess.name
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-background px-3 py-1.5 font-label text-xs font-semibold text-on-surface transition-colors hover:border-primary-blue hover:text-primary-blue"
                    >
                      <Repeat size={14} aria-hidden="true" />
                      <span>{sess.name}</span>
                      <span className="font-mono text-muted">
                        ({sess.startRoll}–{sess.endRoll})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* Full Attendance Dashboard Workspace */
          <div className="flex flex-col gap-8">
            {/* Page Header */}
            <section
              id="dashboard-overview"
              data-aos="fade-down"
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
            >
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-headline text-3xl font-bold tracking-tight text-on-surface sm:text-4xl">
                    Attendance Dashboard
                  </h1>
                  <span className="rounded-full bg-primary-tint px-3 py-1 font-label text-xs font-semibold text-on-primary-tint">
                    {activeSessionTitle}
                  </span>
                </div>
                <p className="font-body text-[15px] text-muted">
                  Mark attendance manually or during a voice-guided roll call,
                  then save or export the session.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleSaveSession}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-blue px-3.5 py-2 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue"
                >
                  <BookmarkPlus size={17} aria-hidden="true" />
                  <span>{saveLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSetupError("");
                    setShowSetup(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 font-label text-sm font-semibold text-on-surface shadow-sm transition-colors duration-state-change hover:bg-surface-subtle"
                >
                  <Edit3 size={17} aria-hidden="true" />
                  <span>Change Roll Range</span>
                </button>
                <div className="flex items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3.5 py-2 shadow-sm">
                  <Calendar
                    size={16}
                    className="text-primary-blue"
                    aria-hidden="true"
                  />
                  <span className="font-label text-sm font-semibold text-on-surface">
                    {todayLabel}
                  </span>
                </div>
              </div>
            </section>

            {/* Live Feedback Banner */}
            {banner && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-between gap-3 rounded-xl border border-primary-border bg-primary-tint px-4 py-3 text-on-primary-tint"
              >
                <div className="flex items-center gap-2.5">
                  {banner.type === "success" ? (
                    <CheckCircle2 size={19} aria-hidden="true" />
                  ) : banner.type === "warning" ? (
                    <AlertTriangle size={19} aria-hidden="true" />
                  ) : banner.type === "mic" ? (
                    <Mic size={19} aria-hidden="true" />
                  ) : (
                    <Info size={19} aria-hidden="true" />
                  )}
                  <span className="font-body text-[15px]">{banner.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  aria-label="Dismiss status message"
                  className="rounded p-1 hover:bg-surface/60"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* KPI Summary Cards */}
            <section
              aria-label="Attendance Statistics"
              className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
            >
              <article
                data-aos="fade-up"
                data-aos-delay="0"
                className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-sm font-semibold text-muted">
                    Total Students
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-tint text-on-primary-tint">
                    <Users size={19} aria-hidden="true" />
                  </span>
                </div>
                <div className="font-mono text-2xl font-bold tabular-nums text-on-surface">
                  {stats.total}
                </div>
              </article>

              <article
                data-aos="fade-up"
                data-aos-delay="60"
                className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-sm font-semibold text-muted">
                    Present Students
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-success-tint text-on-success-tint">
                    <CheckCircle2 size={19} aria-hidden="true" />
                  </span>
                </div>
                <div className="font-mono text-2xl font-bold tabular-nums text-on-success-tint">
                  {stats.present}
                </div>
              </article>

              <article
                data-aos="fade-up"
                data-aos-delay="120"
                className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-sm font-semibold text-muted">
                    Absent Students
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-danger-tint text-on-danger-tint">
                    <XCircle size={19} aria-hidden="true" />
                  </span>
                </div>
                <div className="font-mono text-2xl font-bold tabular-nums text-danger-foreground">
                  {stats.absent}
                </div>
              </article>

              <article
                data-aos="fade-up"
                data-aos-delay="180"
                className="flex h-full flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-sm font-semibold text-muted">
                    Attendance Percentage
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary-tint text-on-primary-tint">
                    <Percent size={19} aria-hidden="true" />
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="font-mono text-2xl font-bold tabular-nums text-primary-blue">
                    {stats.pct}%
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full rounded-full bg-primary-blue transition-all duration-surface-enter"
                      style={{ width: `${stats.pct}%` }}
                    />
                  </div>
                </div>
              </article>
            </section>

            {/* Attendance Controls Panel */}
            <section
              aria-label="Attendance Controls"
              data-aos="fade-up"
              data-aos-delay="80"
              className="flex flex-col gap-6 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-tint text-on-primary-tint">
                    <Zap size={17} aria-hidden="true" />
                  </span>
                  <h2 className="font-headline text-xl font-semibold text-on-surface">
                    Roll Call &amp; Bulk Actions
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => markAll("pending")}
                  className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-border-strong bg-surface px-4 py-2 font-label text-sm font-semibold text-on-surface shadow-sm transition-colors duration-state-change hover:bg-surface-subtle sm:self-auto"
                >
                  <RotateCcw size={17} aria-hidden="true" />
                  <span>Reset Attendance</span>
                </button>
              </div>

              {/* 3-Column Equal-Width Bulk & Voice Action Bar */}
              <div className="grid grid-cols-1 gap-3 border-b border-border-subtle pb-6 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => markAll("present")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-success-strong px-4 py-2.5 font-label text-sm font-semibold text-on-success-strong shadow-sm transition-opacity duration-state-change hover:opacity-95"
                >
                  <CheckCheck size={18} aria-hidden="true" />
                  <span>All Present</span>
                </button>

                <button
                  type="button"
                  onClick={() => markAll("absent")}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 font-label text-sm font-semibold text-on-danger shadow-sm transition-opacity duration-state-change hover:opacity-95"
                >
                  <XCircle size={18} aria-hidden="true" />
                  <span>All Absent</span>
                </button>

                <button
                  type="button"
                  id="voiceBtn"
                  onClick={handleToggleVoice}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 font-label text-sm font-semibold shadow-sm transition-colors duration-state-change ${
                    isVoiceCallActive
                      ? "border-danger bg-danger-tint text-on-danger-tint"
                      : "border-primary-border bg-primary-tint text-on-primary-tint hover:bg-surface-subtle"
                  }`}
                >
                  {isVoiceCallActive ? (
                    <MicOff size={18} aria-hidden="true" />
                  ) : (
                    <Mic size={18} aria-hidden="true" />
                  )}
                  <span>
                    {isVoiceCallActive
                      ? "Stop Guided Roll Call"
                      : "Start Guided Roll Call"}
                  </span>
                </button>
              </div>

              {/* Individual Roll Marking */}
              <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12">
                <label className="flex flex-col gap-1.5 lg:col-span-6">
                  <span className="font-label text-sm font-semibold text-on-surface">
                    Individual Roll No
                  </span>
                  <div className="relative flex items-center">
                    <Hash
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 text-muted"
                    />
                    <input
                      id="specificRoll"
                      type="number"
                      value={specificRoll}
                      onChange={(e) => setSpecificRoll(e.target.value)}
                      placeholder="Enter Specific Roll No"
                      className="w-full rounded-lg border border-border-strong bg-background py-2.5 pl-9 pr-3.5 font-mono text-sm text-on-surface placeholder:text-muted focus:border-primary-blue focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary-tint transition-colors"
                    />
                  </div>
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
                  <button
                    type="button"
                    onClick={() => handleIndividualMark("present")}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-success-strong px-4 py-2.5 font-label text-sm font-semibold text-on-success-strong shadow-sm transition-opacity duration-state-change hover:opacity-95"
                  >
                    <Check size={18} aria-hidden="true" />
                    <span>Individual Mark Present</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleIndividualMark("absent")}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2.5 font-label text-sm font-semibold text-on-danger shadow-sm transition-opacity duration-state-change hover:opacity-95"
                  >
                    <X size={18} aria-hidden="true" />
                    <span>Individual Mark Absent</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Focused Sequential Roll Call Attendance View */}
            {isRollCallOpen && currentSeqStudent && (
              <section
                ref={rollCallSectionRef}
                data-aos="zoom-in-up"
                aria-label="Roll Call Attendance View"
                className="flex flex-col gap-6 rounded-2xl border-2 border-primary-border bg-surface p-5 shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-blue text-on-primary-blue shadow-sm">
                      <Volume2 size={21} aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2.5">
                        <h2 className="font-headline text-2xl font-semibold text-on-surface">
                          Roll Call Attendance View
                        </h2>
                        <span className="rounded-full bg-primary-tint px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-on-primary-tint">
                          {sequentialIndex + 1} of {students.length}
                        </span>
                      </div>
                      <p className="font-body text-[15px] text-muted">
                        Call each roll number one by one and mark Present or
                        Absent.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      disabled={sequentialIndex === 0}
                      onClick={() => setSequentialIndex((i) => i - 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-surface px-3 py-2 font-label text-xs font-semibold text-on-surface transition-colors hover:bg-surface-subtle disabled:opacity-50"
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      disabled={sequentialIndex >= students.length - 1}
                      onClick={() => setSequentialIndex((i) => i + 1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border-strong bg-surface px-3 py-2 font-label text-xs font-semibold text-on-surface transition-colors hover:bg-surface-subtle disabled:opacity-50"
                    >
                      <span>Next</span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSequentialIndex(-1)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-subtle px-3.5 py-2 font-label text-xs font-semibold text-on-surface-subtle transition-colors hover:text-on-surface"
                    >
                      <X size={16} aria-hidden="true" />
                      <span>Exit Roll Call</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-primary-blue transition-all duration-state-change"
                    style={{ width: `${seqPct}%` }}
                  />
                </div>

                {/* Active Student Focus Card */}
                <div className="flex flex-col items-center gap-6 rounded-xl border border-border-subtle bg-background p-6 text-center sm:p-8">
                  <div className="flex flex-col items-center gap-2">
                    <span className="font-label text-xs font-semibold uppercase tracking-wider text-muted">
                      Current Roll Number
                    </span>
                    <div className="font-mono text-4xl font-bold tabular-nums text-primary-blue">
                      #{currentSeqStudent.roll}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-body text-base font-medium text-on-surface">
                        Student {currentSeqStudent.roll}
                      </span>
                      {currentSeqStudent.status === "present" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-success-tint">
                          <CheckCircle2 size={13} />
                          <span>Present</span>
                        </span>
                      ) : currentSeqStudent.status === "absent" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-danger-tint px-2.5 py-0.5 font-label text-xs font-semibold text-on-danger-tint">
                          <XCircle size={13} />
                          <span>Absent</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-surface-subtle px-2.5 py-0.5 font-label text-xs font-semibold text-on-surface-subtle">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid w-full max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => markCurrentAndAdvance("present")}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-success-strong px-6 py-3.5 font-label text-sm font-semibold text-on-success-strong shadow-sm transition-opacity duration-state-change hover:opacity-95"
                    >
                      <CheckCircle2 size={19} aria-hidden="true" />
                      <span>Mark Present</span>
                      <kbd className="ml-1 rounded bg-surface/20 px-1.5 py-0.5 font-mono text-xs">
                        P
                      </kbd>
                    </button>

                    <button
                      type="button"
                      onClick={() => markCurrentAndAdvance("absent")}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-danger px-6 py-3.5 font-label text-sm font-semibold text-on-danger shadow-sm transition-opacity duration-state-change hover:opacity-95"
                    >
                      <XCircle size={19} aria-hidden="true" />
                      <span>Mark Absent</span>
                      <kbd className="ml-1 rounded bg-surface/20 px-1.5 py-0.5 font-mono text-xs">
                        A
                      </kbd>
                    </button>
                  </div>

                  <p className="font-body text-xs text-muted">
                    Shortcuts: Press{" "}
                    <span className="font-mono font-semibold text-on-surface">
                      P
                    </span>{" "}
                    for Present,{" "}
                    <span className="font-mono font-semibold text-on-surface">
                      A
                    </span>{" "}
                    for Absent, or{" "}
                    <span className="font-mono font-semibold text-on-surface">
                      ← / →
                    </span>{" "}
                    to jump between roll numbers.
                  </p>
                </div>

                {/* Quick Roll Jump Strip */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-sm font-semibold text-on-surface">
                      Quick Roll Jump
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      {stats.present} Present · {stats.absent} Absent
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {students.map((st, idx) => {
                      const isActive = idx === sequentialIndex;
                      let pillCls =
                        "border border-border-subtle bg-background text-on-surface-subtle hover:border-primary-border";
                      if (isActive) {
                        pillCls =
                          "bg-primary-blue text-on-primary-blue ring-2 ring-primary-tint font-bold";
                      } else if (st.status === "present") {
                        pillCls =
                          "border border-success-strong/30 bg-success-tint text-on-success-tint";
                      } else if (st.status === "absent") {
                        pillCls =
                          "border border-danger/30 bg-danger-tint text-on-danger-tint";
                      }

                      return (
                        <button
                          key={st.roll}
                          type="button"
                          onClick={() => setSequentialIndex(idx)}
                          className={`rounded-lg px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${pillCls}`}
                        >
                          #{st.roll}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Student Attendance Table Section (Horizontal Card Grid) */}
            <section
              id="students-section"
              data-aos="fade-up"
              data-aos-delay="120"
              className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-sm"
            >
              <div className="flex flex-col gap-4 border-b border-border-subtle p-5 sm:px-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-headline text-2xl font-semibold text-on-surface">
                        Class Roster
                      </h2>
                      <span className="rounded-full bg-primary-tint px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-on-primary-tint">
                        {stats.total} {stats.total === 1 ? "student" : "students"}
                      </span>
                    </div>
                    <p className="font-body text-xs text-muted">
                      Click or press <span className="font-mono font-semibold text-on-surface">Tab</span> on any card to hear its roll number, and click <strong className="text-on-surface">Present</strong> / <strong className="text-on-surface">Absent</strong> (or press <span className="font-mono font-semibold text-on-surface">P</span> / <span className="font-mono font-semibold text-on-surface">A</span>) to hear the status spoken.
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
                      aria-label="Filter students by status"
                      className="inline-flex items-center gap-1 self-start rounded-lg border border-border-subtle bg-background p-1 sm:self-auto"
                    >
                      {[
                        { id: "all", label: "All" },
                        { id: "present", label: "Present" },
                        { id: "absent", label: "Absent" },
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

                {/* Prominent Voice Feedback Toggle & Speed Control Bar */}
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-border-subtle bg-background p-3 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => setVoiceOnCardFocus((v) => !v)}
                    aria-pressed={voiceOnCardFocus}
                    title="Toggle speaking roll numbers and Present/Absent on click or Tab"
                    className={`inline-flex items-center gap-3 rounded-xl border px-3.5 py-2 text-left transition-all duration-state-change ${
                      voiceOnCardFocus
                        ? "border-primary-border bg-primary-tint text-on-primary-tint shadow-sm hover:bg-primary-tint/80"
                        : "border-border-strong bg-surface text-on-surface-subtle hover:bg-surface-subtle"
                    }`}
                  >
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        voiceOnCardFocus
                          ? "bg-primary-blue text-on-primary-blue shadow-sm"
                          : "bg-surface-subtle text-muted"
                      }`}
                    >
                      {voiceOnCardFocus ? (
                        <Volume2 size={22} aria-hidden="true" />
                      ) : (
                        <VolumeX size={22} aria-hidden="true" />
                      )}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label text-sm font-bold leading-tight">
                        Voice Feedback: {voiceOnCardFocus ? "ON" : "OFF"}
                      </span>
                      <span className="font-body text-xs text-muted">
                        {voiceOnCardFocus
                          ? "Speaks roll numbers & Present/Absent"
                          : "Muted — click to enable voice"}
                      </span>
                    </div>
                  </button>

                  {/* Voice Speed Control */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-1.5 text-on-surface-subtle">
                      <Gauge size={17} className="text-primary-blue" aria-hidden="true" />
                      <span className="font-label text-xs font-semibold">
                        Voice Speed <span className="font-normal text-muted">(Roll, Present &amp; Absent)</span>
                      </span>
                    </div>

                    <div className="inline-flex items-center rounded-lg border border-border-strong bg-surface p-0.5 shadow-sm">
                      <button
                        type="button"
                        onClick={() => updateVoiceSpeed(voiceRate - 0.25)}
                        disabled={voiceRate <= 0.5}
                        aria-label="Decrease voice speed"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-on-surface transition-colors hover:bg-surface-subtle disabled:opacity-40"
                      >
                        <Minus size={15} aria-hidden="true" />
                      </button>
                      <span className="min-w-[52px] text-center font-mono text-xs font-bold tabular-nums text-primary-blue">
                        {voiceRate.toFixed(2).replace(/\.00$/, ".0")}x
                      </span>
                      <button
                        type="button"
                        onClick={() => updateVoiceSpeed(voiceRate + 0.25)}
                        disabled={voiceRate >= 3.0}
                        aria-label="Increase voice speed"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-on-surface transition-colors hover:bg-surface-subtle disabled:opacity-40"
                      >
                        <Plus size={15} aria-hidden="true" />
                      </button>
                    </div>

                    <div
                      role="group"
                      aria-label="Voice speed presets"
                      className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface p-1"
                    >
                      {[1, 1.5, 2, 2.5, 3].map((preset) => {
                        const isSelected = Math.abs(voiceRate - preset) < 0.01;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => updateVoiceSpeed(preset)}
                            className={`rounded-md px-2 py-1 font-mono text-xs font-semibold transition-colors ${
                              isSelected
                                ? "bg-primary-blue text-on-primary-blue"
                                : "text-on-surface-subtle hover:bg-surface-subtle"
                            }`}
                          >
                            {preset}x
                          </button>
                        );
                      })}
                    </div>

                    <label className="inline-flex items-center gap-2 font-label text-xs font-semibold text-on-surface-subtle">
                      <span>Voice</span>
                      <select
                        value={voiceChoice}
                        onChange={handleVoiceChoiceChange}
                        aria-label="Choose a speech voice from this device"
                        className="max-w-[220px] rounded-lg border border-border-strong bg-surface px-2.5 py-2 font-body text-xs font-medium text-on-surface focus:border-primary-blue focus:outline-none focus:ring-2 focus:ring-primary-tint"
                      >
                        <option value="auto">
                          Auto (Hindi / Indian English when available)
                        </option>
                        {voiceChoice !== "auto" &&
                          !speechVoices.some(
                            (voice) => getSpeechVoiceKey(voice) === voiceChoice
                          ) && (
                            <option value={voiceChoice} disabled>
                              Saved device voice unavailable
                            </option>
                          )}
                        {speechVoices.map((voice) => (
                          <option
                            key={getSpeechVoiceKey(voice)}
                            value={getSpeechVoiceKey(voice)}
                          >
                            {voice.name} ({voice.lang})
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          "Voice preview. Roll number one hundred and one. Present."
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 font-label text-xs font-semibold text-on-surface transition-colors hover:bg-surface-subtle"
                    >
                      <Volume2 size={15} aria-hidden="true" />
                      <span>Preview</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Vertical roster list — one student per row */}
              <div className="flex flex-col gap-2.5 p-4 sm:gap-3 sm:p-5">
                {visibleStudents.length === 0 ? (
                  <div className="py-10 text-center font-body text-[15px] text-muted">
                    No students match this view.
                  </div>
                ) : (
                  visibleStudents.map((student, index) => {
                    const isHighlighted =
                      isRollCallOpen &&
                      students[sequentialIndex]?.roll === student.roll;
                    const isSpeaking = speakingRoll === student.roll;
                    const isPresent = student.status === "present";
                    const isAbsent = student.status === "absent";

                    return (
                      <article
                        key={student.roll}
                        ref={(el) => {
                          if (el) cardRefs.current[student.roll] = el;
                        }}
                        tabIndex={0}
                        aria-label={`Roll Number ${student.roll}, ${
                          isPresent
                            ? "Present"
                            : isAbsent
                              ? "Absent"
                              : "Pending"
                        }`}
                        onFocus={(e) => {
                          if (e.target === e.currentTarget && voiceOnCardFocus) {
                            triggerCardVoiceSpeak(student.roll);
                          }
                        }}
                        onClick={(e) => {
                          if (e.target.closest("button")) return;
                          if (voiceOnCardFocus) {
                            triggerCardVoiceSpeak(student.roll);
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.target.closest("button")) return;
                          const k = e.key.toLowerCase();
                          if (k === "p") {
                            e.preventDefault();
                            markStudentWithVoice(student.roll, "present");
                          } else if (k === "a") {
                            e.preventDefault();
                            markStudentWithVoice(student.roll, "absent");
                          }
                        }}
                        className={`roster-lane group relative flex cursor-pointer overflow-hidden rounded-2xl border transition-all duration-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue/50 ${
                          isSpeaking || isHighlighted
                            ? "border-primary-blue shadow-md ring-2 ring-primary-blue/35"
                            : isPresent
                              ? "border-success/25 hover:border-success/45"
                              : isAbsent
                                ? "border-danger/25 hover:border-danger/45"
                                : "border-border-subtle hover:border-primary-border"
                        } ${
                          isPresent
                            ? "bg-gradient-to-r from-success-tint via-success-tint/55 to-surface"
                            : isAbsent
                              ? "bg-gradient-to-r from-danger-tint via-danger-tint/55 to-surface"
                              : "bg-gradient-to-r from-surface-subtle via-surface to-surface"
                        }`}
                      >
                        {/* Status rail */}
                        <div
                          aria-hidden="true"
                          className={`absolute inset-y-0 left-0 w-1.5 ${
                            isPresent
                              ? "bg-success-strong"
                              : isAbsent
                                ? "bg-danger"
                                : "bg-primary-border"
                          } ${isSpeaking ? "animate-pulse" : ""}`}
                        />

                        <div className="relative z-[1] flex w-full flex-col gap-3 p-3.5 pl-5 sm:flex-row sm:items-center sm:gap-4 sm:py-3.5 sm:pr-3.5">
                          {/* Index + roll + name */}
                          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                            <span className="hidden w-8 shrink-0 text-center font-label text-[11px] font-semibold uppercase tracking-[0.12em] text-muted sm:block">
                              {String(index + 1).padStart(2, "0")}
                            </span>

                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <div className="flex min-w-0 flex-col gap-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-label text-[10px] font-semibold uppercase tracking-[0.14em] text-muted sm:hidden">
                                    {String(index + 1).padStart(2, "0")}
                                  </span>
                                  <p className="font-display text-2xl font-bold leading-none tracking-tight tabular-nums text-on-surface sm:text-3xl">
                                    #{student.roll}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      triggerCardVoiceSpeak(student.roll, true);
                                    }}
                                    aria-label={`Speak Roll Number ${student.roll}`}
                                    title={`Speak Roll #${student.roll}`}
                                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                      isSpeaking
                                        ? "animate-pulse bg-primary-blue text-on-primary-blue"
                                        : "bg-surface/80 text-muted hover:bg-primary-tint hover:text-primary-blue"
                                    }`}
                                  >
                                    <Volume2 size={14} aria-hidden="true" />
                                  </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <p className="truncate font-body text-sm text-on-surface-subtle">
                                    Student {student.roll}
                                  </p>
                                  <span className="font-mono text-[11px] tabular-nums text-muted">
                                    {student.updated}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {isPresent ? (
                              <span className="hidden items-center gap-1 rounded-md bg-success-strong px-2.5 py-1 font-label text-[11px] font-bold uppercase tracking-wide text-on-success-strong sm:inline-flex">
                                <Check size={12} aria-hidden="true" />
                                Present
                              </span>
                            ) : isAbsent ? (
                              <span className="hidden items-center gap-1 rounded-md bg-danger px-2.5 py-1 font-label text-[11px] font-bold uppercase tracking-wide text-on-danger sm:inline-flex">
                                <X size={12} aria-hidden="true" />
                                Absent
                              </span>
                            ) : (
                              <span className="hidden items-center rounded-md border border-dashed border-border-strong bg-surface/70 px-2.5 py-1 font-label text-[11px] font-bold uppercase tracking-wide text-muted sm:inline-flex">
                                Pending
                              </span>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:w-auto sm:min-w-[15rem] sm:shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                markStudentWithVoice(student.roll, "present")
                              }
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 font-label text-xs font-bold uppercase tracking-wide transition-colors ${
                                isPresent
                                  ? "bg-success-strong text-on-success-strong shadow-sm"
                                  : "border border-success/30 bg-surface/90 text-success-foreground hover:bg-success-tint"
                              }`}
                            >
                              <Check size={14} aria-hidden="true" />
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                markStudentWithVoice(student.roll, "absent")
                              }
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 font-label text-xs font-bold uppercase tracking-wide transition-colors ${
                                isAbsent
                                  ? "bg-danger text-on-danger shadow-sm"
                                  : "border border-danger/30 bg-surface/90 text-danger-foreground hover:bg-danger-tint"
                              }`}
                            >
                              <X size={14} aria-hidden="true" />
                              Absent
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Footer Take Attendance CTA */}
              <div className="flex flex-col justify-between gap-4 border-t border-border-subtle bg-background px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                <p className="font-body text-[15px] text-muted">
                  Ready to call roll? Step through each roll number sequentially
                  from start to finish.
                </p>
                <button
                  type="button"
                  onClick={handleStartTakeAttendance}
                  className="inline-flex items-center justify-center gap-2 self-start whitespace-nowrap rounded-lg bg-primary-blue px-5 py-2.5 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue sm:self-auto"
                >
                  <ListChecks size={18} aria-hidden="true" />
                  <span>Take Attendance</span>
                </button>
              </div>
            </section>

            {/* Attendance Reports Section */}
            <section
              id="reports-section"
              data-aos="fade-up"
              data-aos-delay="140"
              className="flex flex-col gap-6 rounded-xl border border-border-subtle bg-surface p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-2xl font-semibold text-on-surface">
                    Attendance Reports
                  </h2>
                  <p className="font-body text-[15px] text-muted">
                    Live breakdown of present and absent roll numbers for this
                    session.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-blue px-4 py-2 font-label text-sm font-semibold text-on-primary-blue shadow-sm transition-colors duration-state-change hover:bg-secondary-blue"
                  >
                    <FileDown size={17} aria-hidden="true" />
                    <span>Download CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyReport}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 font-label text-sm font-semibold text-on-surface shadow-sm transition-colors duration-state-change hover:bg-surface-subtle"
                  >
                    <Copy size={17} aria-hidden="true" />
                    <span>{copyLabel}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-background p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-sm font-semibold text-on-success-tint">
                      Present Roll Numbers
                    </span>
                    <span className="rounded-full bg-success-tint px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-on-success-tint">
                      {stats.present}
                    </span>
                  </div>
                  <p className="break-words font-mono text-sm text-on-surface-subtle">
                    {stats.presentRolls.length > 0
                      ? stats.presentRolls.join(", ")
                      : "None marked yet"}
                  </p>
                </div>

                <div className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-background p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-sm font-semibold text-on-danger-tint">
                      Absent Roll Numbers
                    </span>
                    <span className="rounded-full bg-danger-tint px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-on-danger-tint">
                      {stats.absent}
                    </span>
                  </div>
                  <p className="break-words font-mono text-sm text-on-surface-subtle">
                    {stats.absentRolls.length > 0
                      ? stats.absentRolls.join(", ")
                      : "None marked yet"}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
