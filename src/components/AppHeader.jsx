import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications, toMillis } from "../context/NotificationContext";

const PATIENT_LINKS = [
  { to: "/home", label: "Home" },
  { to: "/home/profile", label: "Health Profile" },
  { to: "/home/medications", label: "Medications" },
  { to: "/home/vitals", label: "Vitals" },
  { to: "/home/book", label: "Book Appointment" },
  { to: "/home/insurance", label: "Insurance" },
  { to: "/home/chat", label: "AI Chat" },
  { to: "/home/records", label: "Records" },
  { to: "/home/prescriptions", label: "Prescriptions" },
];

const DOCTOR_LINKS = [
  { to: "/doctor", label: "Dashboard" },
  { to: "/doctor/slots", label: "My Slots" },
  { to: "/doctor/complete-profile", label: "My Profile" },
];

function formatWhen(value) {
  const ms = toMillis(value);
  if (!ms) return "";
  return new Date(ms).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Shared top navigation for the patient and doctor pages: logo, role-based
// links, a notifications bell (unread badge + dropdown) and sign out.
export default function AppHeader() {
  const { profile, logout } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } =
    useNotifications();
  const navigate = useNavigate();
  const [bellOpen, setBellOpen] = useState(false);

  const links = profile?.role === "doctor" ? DOCTOR_LINKS : PATIENT_LINKS;
  const home = profile?.role === "doctor" ? "/doctor" : "/home";

  async function handleLogout() {
    await logout();
    navigate("/signin");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to={home} className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-pine font-display text-base text-paper">
            +
          </span>
          <span className="font-display text-xl font-medium text-ink">
            CareBuddy
          </span>
        </Link>

        <nav className="ml-2 hidden flex-wrap items-center gap-1 lg:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `rounded-md px-2.5 py-1.5 text-sm ${
                  isActive
                    ? "bg-pine text-paper"
                    : "text-ink/70 hover:bg-ink/5 hover:text-ink"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-sm text-ink/60 sm:block">
            {profile?.name}
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((open) => !open)}
              className="relative grid h-9 w-9 place-items-center rounded-md border border-line bg-white text-ink/70 hover:text-ink"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[11px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-md border border-line bg-white shadow-lg">
                <div className="flex items-center justify-between border-b border-line px-3 py-2">
                  <span className="text-sm font-medium text-ink">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="text-xs font-medium text-pine hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 && (
                    <p className="px-3 py-4 text-sm text-ink/60">
                      No notifications yet.
                    </p>
                  )}
                  {notifications.slice(0, 20).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => markRead(n.id)}
                      className={`block w-full px-3 py-2.5 text-left ${
                        n.read ? "opacity-60" : "bg-pine/5"
                      } hover:bg-ink/5`}
                    >
                      <span className="block text-sm font-medium text-ink">
                        {n.title}
                      </span>
                      <span className="block text-xs text-ink/60">
                        {n.body}
                      </span>
                      <span className="block text-[11px] text-ink/40">
                        {formatWhen(n.createdAt)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="grid h-9 w-9 place-items-center rounded-md border border-line bg-white text-ink/70 hover:text-coral"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `shrink-0 rounded-md px-2.5 py-1.5 text-sm ${
                isActive
                  ? "bg-pine text-paper"
                  : "text-ink/70 hover:bg-ink/5 hover:text-ink"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
