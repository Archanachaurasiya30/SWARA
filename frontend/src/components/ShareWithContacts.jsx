import { Link } from "react-router-dom";
import { MessageCircle, MessageSquare, UserPlus, Info } from "lucide-react";
import ContactAvatar from "./ContactAvatar";
import { loadContacts, formatPhone } from "../utils/contactsStorage";
import { focusRing } from "../utils/ui";

const buttonClass = `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition motion-safe:hover:-translate-y-0.5 ${focusRing}`;

// Shows each trusted contact (from the SAME localStorage list as the Home page) with
// WhatsApp and SMS buttons. These only OPEN the app with the message ready.
// The message is sent only when the person presses send there.
export default function ShareWithContacts({ message }) {
  const contacts = loadContacts();
  const encoded = encodeURIComponent(message);

  if (contacts.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-berry/30 bg-mist p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">You have no trusted contacts saved yet. Add up to 5 to share your trip with them.</p>
        <Link
          to="/#contacts"
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl bg-berry px-4 py-2.5 text-sm font-bold text-white hover:bg-berry-dark ${focusRing}`}
        >
          <UserPlus size={16} aria-hidden="true" /> Add contacts
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-2 break-words rounded-xl border border-line bg-mist px-4 py-3 text-sm text-ink">{message}</p>
      <ul className="grid gap-3 md:grid-cols-2">
        {contacts.map((c, i) => (
          <li key={c.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-3">
              <ContactAvatar name={c.name} index={i} size="h-10 w-10 text-base" />
              <div className="min-w-0">
                <p className="truncate font-bold text-ink">{c.name}</p>
                <p className="truncate text-xs text-muted">
                  {c.relationship} · {formatPhone(c.phone)}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={`https://wa.me/91${c.phone}?text=${encoded}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open WhatsApp to message ${c.name}`}
                className={`${buttonClass} bg-green-600 hover:bg-green-700`}
              >
                <MessageCircle size={16} aria-hidden="true" /> WhatsApp
              </a>
              <a
                href={`sms:+91${c.phone}?&body=${encoded}`}
                aria-label={`Open SMS to message ${c.name}`}
                className={`${buttonClass} bg-berry hover:bg-berry-dark`}
              >
                <MessageSquare size={16} aria-hidden="true" /> SMS
              </a>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-start gap-2 text-xs text-muted">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
        These buttons only open WhatsApp or your messaging app. Nothing is sent until you press send there.
      </p>
    </div>
  );
}
