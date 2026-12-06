import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Route as RouteIcon,
  Play,
  CheckCircle2,
  Clock,
  Plus,
  X,
  HeartHandshake,
  AlertTriangle,
  Info,
  Share2,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import EmergencyAlert from "../components/EmergencyAlert";
import ShareWithContacts from "../components/ShareWithContacts";
import { loadJourney, saveJourney, clearJourney, formatCountdown, formatClock } from "../utils/journeyStorage";
import { focusRing } from "../utils/ui";

const presets = [10, 15, 30, 45, 60];
const EXTRA_MINUTES = 10;
const MIN = 1;
const MAX = 240;

const inputClass = `w-full rounded-xl border border-line bg-white px-4 py-3 text-ink placeholder:text-muted/60 focus:border-berry ${focusRing}`;
const primaryBtn = `inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold text-white transition motion-safe:hover:-translate-y-0.5 ${focusRing}`;

export default function SafeJourney() {
  // Saved journey (survives a page refresh)
  const [journey, setJourney] = useState(loadJourney);
  const [now, setNow] = useState(Date.now());
  // Screens that are not saved: "arrived" or "help" (null = normal)
  const [outcome, setOutcome] = useState(null);

  // Form fields
  const [destination, setDestination] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [formError, setFormError] = useState("");
  const [saveWarning, setSaveWarning] = useState("");

  // Tick every second while a journey is running
  useEffect(() => {
    if (!journey) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    // When the person comes back to this tab, update straight away
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [journey]);

  const remaining = journey ? journey.endsAt - now : 0;
  const isDue = Boolean(journey) && remaining <= 0 && outcome === null;

  // When time is up: vibrate once (phones that support it) and change the tab title
  const vibrated = useRef(false);
  useEffect(() => {
    if (!isDue) {
      vibrated.current = false;
      return;
    }
    const oldTitle = document.title;
    document.title = "Are you safe? | SWARA check-in";
    if (!vibrated.current) {
      vibrated.current = true;
      try {
        navigator.vibrate?.([300, 150, 300, 150, 300]);
      } catch {
        /* not supported */
      }
    }
    return () => {
      document.title = oldTitle;
    };
  }, [isDue]);

  // ---------- Actions ----------
  const startJourney = (e) => {
    e.preventDefault();
    const mins = Number(minutes);
    if (!Number.isFinite(mins) || mins < MIN || mins > MAX) {
      setFormError(`Enter a time between ${MIN} and ${MAX} minutes.`);
      return;
    }
    setFormError("");
    const startedAt = Date.now();
    const next = { destination: destination.trim(), startedAt, endsAt: startedAt + mins * 60000 };
    setSaveWarning(saveJourney(next) ? "" : "Your browser blocked saving. The timer will reset if you refresh this page.");
    setNow(startedAt);
    setOutcome(null);
    setJourney(next);
  };

  const extend = () => {
    const next = { ...journey, endsAt: Math.max(Date.now(), journey.endsAt) + EXTRA_MINUTES * 60000 };
    saveJourney(next);
    setJourney(next);
  };

  const finish = (result) => {
    clearJourney();
    setJourney(null);
    setOutcome(result); // "arrived" | "help"
  };

  const cancel = () => {
    clearJourney();
    setJourney(null);
    setOutcome(null);
  };

  const reset = () => {
    setOutcome(null);
    setDestination("");
    setMinutes(30);
  };

  // ---------- Messages (no location is included) ----------
  const where = destination.trim() || journey?.destination;
  const tripMessage = journey
    ? `Hi, I have started a journey${where ? ` to ${where}` : ""}. I expect to reach by ${formatClock(journey.endsAt)}. I will message you when I arrive safely.`
    : "";
  const arrivedMessage = "Hi, I have reached safely. Thank you for keeping an eye out.";
  const checkInMessage = "Hi, I need help or a call right now. Please try to reach me.";

  const progress = journey ? Math.min(100, Math.max(0, ((now - journey.startedAt) / (journey.endsAt - journey.startedAt)) * 100)) : 0;

  return (
    <div>
      <PageHeader icon={RouteIcon} title="Safe Journey Check-in" iconClass="from-berry to-violet-500">
        Set a timer for your trip. When it ends, SWARA asks if you are safe.
      </PageHeader>

      {/* Honest limits, always visible */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-berry/15 bg-lavender/60 p-4 text-sm text-ink">
        <Info size={20} className="mt-0.5 shrink-0 text-berry" aria-hidden="true" />
        <div>
          <p className="font-semibold">Please read how this works</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
            <li>The timer works only while this page is open in your browser. Keep the tab open during your trip.</li>
            <li>SWARA does not track your location and does not contact anyone by itself. If you do not respond, nothing is sent.</li>
            <li>Your trip details stay on this device. You choose whether to share them with trusted contacts.</li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-2xl space-y-6">
        {/* ---------- 1. Set up a journey ---------- */}
        {!journey && outcome === null && (
          <form onSubmit={startJourney} className="space-y-5 rounded-3xl border border-line bg-white p-6 shadow-sm shadow-berry/5 sm:p-8">
            <div>
              <label htmlFor="journey-destination" className="mb-1.5 block text-sm font-semibold text-ink">
                Where are you going? <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="journey-destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                maxLength={60}
                placeholder="For example: Home, Office, Railway station"
                autoComplete="off"
                className={inputClass}
              />
            </div>

            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold text-ink">How long will the trip take?</legend>
              <div className="flex flex-wrap gap-2">
                {presets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={Number(minutes) === p}
                    onClick={() => setMinutes(p)}
                    className={`rounded-xl border-2 px-4 py-2 text-sm font-semibold transition ${focusRing} ${
                      Number(minutes) === p
                        ? "border-berry bg-lavender text-berry"
                        : "border-line bg-white text-ink hover:border-berry/40"
                    }`}
                  >
                    {p} min
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <label htmlFor="journey-minutes" className="text-sm text-muted">
                  Or type minutes:
                </label>
                <input
                  id="journey-minutes"
                  type="number"
                  inputMode="numeric"
                  min={MIN}
                  max={MAX}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className={`w-28 rounded-xl border border-line bg-white px-3 py-2 text-ink focus:border-berry ${focusRing}`}
                />
              </div>
              <p className="mt-2 text-xs text-muted">Tip: add a few extra minutes for traffic.</p>
            </fieldset>

            {formError && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-alert-dark">
                {formError}
              </p>
            )}

            <button type="submit" className={`${primaryBtn} w-full bg-linear-to-r from-berry to-violet-600 shadow-md shadow-berry/25 sm:w-auto`}>
              <Play size={18} aria-hidden="true" /> Start journey
            </button>
          </form>
        )}

        {/* ---------- 2. Journey running ---------- */}
        {journey && !isDue && (
          <section aria-labelledby="running-heading" className="rounded-3xl border border-line bg-white p-6 shadow-lg shadow-berry/10 sm:p-8">
            <h2 id="running-heading" className="flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Clock size={20} className="text-berry" aria-hidden="true" />
              Journey in progress{journey.destination && <span className="text-berry"> to {journey.destination}</span>}
            </h2>

            <p className="mt-4 text-center font-display text-6xl font-extrabold tabular-nums text-berry sm:text-7xl" aria-live="off">
              {formatCountdown(remaining)}
            </p>
            <p className="mt-1 text-center text-sm text-muted">
              I will ask if you are safe at {formatClock(journey.endsAt)}
            </p>

            <div
              role="progressbar"
              aria-label="Journey time used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              className="mt-5 h-2.5 overflow-hidden rounded-full bg-lavender"
            >
              <div className="h-full rounded-full bg-linear-to-r from-berry to-rose transition-all duration-1000" style={{ width: `${progress}%` }} />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => finish("arrived")} className={`${primaryBtn} bg-safe hover:bg-teal-800`}>
                <CheckCircle2 size={18} aria-hidden="true" /> I have arrived safely
              </button>
              <button
                type="button"
                onClick={extend}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border-2 border-berry px-5 py-3 font-bold text-berry transition hover:bg-berry hover:text-white ${focusRing}`}
              >
                <Plus size={18} aria-hidden="true" /> Add {EXTRA_MINUTES} minutes
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => finish("help")} className={`rounded text-sm font-bold text-alert hover:underline ${focusRing}`}>
                I need help now
              </button>
              <button type="button" onClick={cancel} className={`inline-flex items-center gap-1 rounded text-sm font-semibold text-muted hover:text-ink ${focusRing}`}>
                <X size={16} aria-hidden="true" /> Cancel journey
              </button>
            </div>

            {saveWarning && (
              <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {saveWarning}
              </p>
            )}

            <div className="mt-8 border-t border-line pt-6">
              <h3 className="flex items-center gap-2 font-display font-bold text-ink">
                <Share2 size={18} className="text-berry" aria-hidden="true" /> Tell a trusted contact (optional)
              </h3>
              <p className="mb-3 mt-1 text-sm text-muted">Share your trip plan. It does not include your location.</p>
              <ShareWithContacts message={tripMessage} />
            </div>
          </section>
        )}

        {/* ---------- 3. Time is up: the check-in question ---------- */}
        {isDue && (
          <section
            role="alertdialog"
            aria-labelledby="due-heading"
            className="rounded-3xl border-2 border-berry bg-white p-6 text-center shadow-2xl shadow-berry/25 sm:p-8"
          >
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-lavender text-berry motion-safe:animate-pulse">
              <HeartHandshake size={32} aria-hidden="true" />
            </span>
            <h2 id="due-heading" className="mt-4 font-display text-3xl font-extrabold text-ink">
              Are you safe?
            </h2>
            <p className="mt-1 text-lg text-muted">क्या आप सुरक्षित हैं?</p>
            <p className="mt-3 text-sm text-muted">
              Your timer{journey.destination ? ` for ${journey.destination}` : ""} ended
              {remaining < -60000 ? ` ${Math.floor(-remaining / 60000)} minutes ago` : " just now"}. Nothing has been sent to anyone.
            </p>

            <div className="mt-6 grid gap-3">
              <button type="button" onClick={() => finish("arrived")} className={`${primaryBtn} bg-safe text-lg hover:bg-teal-800`}>
                <CheckCircle2 size={20} aria-hidden="true" /> I am safe / मैं सुरक्षित हूँ
              </button>
              <button type="button" onClick={() => finish("help")} className={`${primaryBtn} bg-linear-to-r from-alert to-rose text-lg shadow-lg shadow-alert/30`}>
                <AlertTriangle size={20} aria-hidden="true" /> I need help / मुझे मदद चाहिए
              </button>
              <button
                type="button"
                onClick={extend}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border-2 border-berry px-5 py-3 font-bold text-berry transition hover:bg-berry hover:text-white ${focusRing}`}
              >
                <Plus size={18} aria-hidden="true" /> I am still travelling, add {EXTRA_MINUTES} minutes
              </button>
            </div>
          </section>
        )}

        {/* ---------- 4a. Arrived safely ---------- */}
        {outcome === "arrived" && (
          <section aria-labelledby="arrived-heading" className="rounded-3xl border border-teal-200 bg-white p-6 shadow-sm sm:p-8">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-safe">
              <CheckCircle2 size={28} aria-hidden="true" />
            </span>
            <h2 id="arrived-heading" className="mt-4 font-display text-2xl font-extrabold text-ink">
              Glad you are safe
            </h2>
            <p className="mt-1 text-muted">Your journey has ended and the timer is cleared. You can let your trusted contacts know.</p>
            <div className="mt-5">
              <ShareWithContacts message={arrivedMessage} />
            </div>
            <button type="button" onClick={reset} className={`${primaryBtn} mt-6 bg-berry hover:bg-berry-dark`}>
              Start another journey
            </button>
          </section>
        )}

        {/* ---------- 4b. Needs help ---------- */}
        {outcome === "help" && (
          <section aria-labelledby="help-heading" className="space-y-5">
            <h2 id="help-heading" className="font-display text-2xl font-extrabold text-ink">
              Get help now
            </h2>
            <EmergencyAlert />
            <div className="rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8">
              <h3 className="font-display font-bold text-ink">Let a trusted contact know</h3>
              <p className="mb-3 mt-1 text-sm text-muted">
                To share your exact location, open the SOS page first. This message does not include it.
              </p>
              <ShareWithContacts message={checkInMessage} />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={reset} className={`rounded text-sm font-semibold text-muted underline hover:text-ink ${focusRing}`}>
                I am okay now, back to journey setup
              </button>
              <Link to="/helplines" className={`rounded text-sm font-semibold text-berry underline ${focusRing}`}>
                See all helpline numbers
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
