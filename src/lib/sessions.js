export const STORAGE_KEY = "student_attendance_tracker_records_v1";
export const SESSIONS_KEY = "student_attendance_tracker_sessions_v1";
export const ACTIVE_SESSION_KEY = "student_attendance_tracker_active_session_v1";

export function buildRoster(startRoll, endRoll, patternOffset = 0) {
  const list = [];
  for (let r = startRoll; r <= endRoll; r++) {
    const idx = r - startRoll + patternOffset;
    const present =
      idx % 5 === 2 ? 6 : idx % 4 === 1 ? 9 : idx % 7 === 0 ? 7 : 10;
    list.push({ roll: r, present, total: 10 });
  }
  return list;
}

export function getDefaultSessions() {
  return [
    {
      id: "session-1-class-a",
      name: "Session 1 - Class A",
      startRoll: 101,
      endRoll: 112,
      trend: [
        { label: "Mon", pct: 88 },
        { label: "Tue", pct: 83 },
        { label: "Wed", pct: 79 },
        { label: "Thu", pct: 92 },
        { label: "Fri", pct: 75 },
        { label: "Sat", pct: 86 },
        { label: "Today", pct: 85 },
      ],
      roster: buildRoster(101, 112, 0),
    },
    {
      id: "session-2-class-b",
      name: "Session 2 - Class B",
      startRoll: 201,
      endRoll: 212,
      trend: [
        { label: "Mon", pct: 76 },
        { label: "Tue", pct: 81 },
        { label: "Wed", pct: 72 },
        { label: "Thu", pct: 84 },
        { label: "Fri", pct: 79 },
        { label: "Sat", pct: 88 },
        { label: "Today", pct: 82 },
      ],
      roster: buildRoster(201, 212, 2),
    },
  ];
}

export function loadSavedSessions() {
  if (typeof window === "undefined") return getDefaultSessions();
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return getDefaultSessions();
}

export function persistSavedSessions(list) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
  } catch (e) {}
}
