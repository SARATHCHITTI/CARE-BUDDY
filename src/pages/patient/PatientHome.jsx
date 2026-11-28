import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  FileText,
  MessageSquare,
  Pill,
} from "lucide-react";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import { toMillis } from "../../context/NotificationContext";
import AppHeader from "../../components/AppHeader";

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function PatientHome() {
  const { user, profile } = useAuth();
  const [meds, setMeds] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [latestBp, setLatestBp] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [medSnap, apptSnap, vitSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, "medications"),
            where("patientId", "==", user.uid),
            where("active", "==", true)
          )
        ),
        getDocs(
          query(
            collection(db, "appointments"),
            where("patientId", "==", user.uid)
          )
        ),
        getDocs(
          query(
            collection(db, "vitals"),
            where("patientId", "==", user.uid),
            where("type", "==", "bp")
          )
        ),
      ]);
      setMeds(medSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      const appts = apptSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // Upcoming = status "booked" and date today or later, soonest first.
      appts.sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
      );
      setAppointments(appts);

      const bps = vitSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      bps.sort((a, b) => toMillis(b.recordedAt) - toMillis(a.recordedAt));
      setLatestBp(bps[0] || null);
      setLoading(false);
    })();
  }, [user]);

  const nextAppt = appointments.find(
    (a) => a.status === "booked" && a.date >= todayStr()
  );

  const quickLinks = [
    {
      to: "/home/medications",
      icon: Pill,
      title: "Medications",
      text: "Today's doses and intake log",
    },
    {
      to: "/home/vitals",
      icon: Activity,
      title: "Vitals",
      text: "Blood pressure, sugar and weight",
    },
    {
      to: "/home/book",
      icon: CalendarDays,
      title: "Book Appointment",
      text: "Find a doctor and pick a slot",
    },
    {
      to: "/home/chat",
      icon: MessageSquare,
      title: "AI Health Chat",
      text: "General health information",
    },
    {
      to: "/home/records",
      icon: FileText,
      title: "Records Vault",
      text: "Your uploaded health records",
    },
  ];

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Hello, {profile?.name || "there"}
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Here is a quick look at your health today.
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-md border border-line bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-medium text-ink/60">
                  <Pill className="h-4 w-4 text-pine" /> Medications today
                </div>
                <p className="mt-2 font-display text-3xl font-medium text-ink">
                  {meds.length}
                </p>
                <p className="mt-1 text-xs text-ink/60">
                  {meds.length === 0
                    ? "No active medications. Add one from the Medications page."
                    : meds.map((m) => m.name).join(", ")}
                </p>
              </div>

              <div className="rounded-md border border-line bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-medium text-ink/60">
                  <CalendarDays className="h-4 w-4 text-pine" /> Next
                  appointment
                </div>
                {nextAppt ? (
                  <>
                    <p className="mt-2 font-display text-2xl font-medium text-ink">
                      {nextAppt.date} · {nextAppt.time}
                    </p>
                    <p className="mt-1 text-xs text-ink/60">
                      Dr. {nextAppt.doctorName} — {nextAppt.specialization}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-ink/60">
                    No upcoming appointment.{" "}
                    <Link to="/home/book" className="text-pine hover:underline">
                      Book one
                    </Link>
                  </p>
                )}
              </div>

              <div className="rounded-md border border-line bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-medium text-ink/60">
                  <Activity className="h-4 w-4 text-pine" /> Latest blood
                  pressure
                </div>
                {latestBp ? (
                  <>
                    <p className="mt-2 font-display text-3xl font-medium text-ink">
                      {latestBp.systolic}/{latestBp.diastolic}
                    </p>
                    <p className="mt-1 text-xs text-ink/60">
                      mmHg · recorded{" "}
                      {new Date(toMillis(latestBp.recordedAt)).toLocaleDateString()}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-ink/60">
                    No readings yet.{" "}
                    <Link
                      to="/home/vitals"
                      className="text-pine hover:underline"
                    >
                      Log your first reading
                    </Link>
                  </p>
                )}
              </div>
            </div>

            <h2 className="mt-10 font-display text-xl font-medium text-ink">
              Quick actions
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {quickLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="rounded-md border border-line bg-white p-5 transition-colors hover:border-pine"
                >
                  <link.icon className="h-5 w-5 text-pine" />
                  <p className="mt-2 font-medium text-ink">{link.title}</p>
                  <p className="text-sm text-ink/60">{link.text}</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
