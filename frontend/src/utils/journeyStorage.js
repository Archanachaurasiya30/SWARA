// The active journey is saved in this browser only (localStorage).
// Nothing here is sent to a server. We save times as numbers (milliseconds), so a page
// refresh does not reset the timer.
const KEY = "swara_active_journey";

// A journey looks like: { destination: "Home", startedAt: 1700000000000, endsAt: 1700001800000 }
export function loadJourney() {
  try {
    const raw = localStorage.getItem(KEY);
    const j = raw ? JSON.parse(raw) : null;
    if (!j || typeof j.startedAt !== "number" || typeof j.endsAt !== "number") return null;
    return { destination: String(j.destination || "").slice(0, 60), startedAt: j.startedAt, endsAt: j.endsAt };
  } catch {
    return null;
  }
}

// Returns true if saved, false if the browser blocked storage
export function saveJourney(journey) {
  try {
    localStorage.setItem(KEY, JSON.stringify(journey));
    return true;
  } catch {
    return false;
  }
}

export function clearJourney() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}

// 125000 ms  ->  "02:05"   (hours appear only when needed: "1:02:05")
export function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatClock(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
