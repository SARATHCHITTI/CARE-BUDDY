import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function DoctorDashboard() {
  const { user, profile } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [apptSnap, linkSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, "appointments"),
            where("doctorId", "==", user.uid)
          )
        ),
        getDocs(
          query(
            collection(db, "careLinks"),
            where("doctorId", "==", user.uid)
          )
        ),
      ]);
      const appts = apptSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      appts.sort((a, b) =>
        `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
      );
      setAppointments(appts);

      // One row per patient, with the name from the users doc.
      const links = linkSnap.docs.map((d) => d.data());
      const seen = new Map();
      for (const link of links) {
        if (!seen.has(link.patientId)) {
          seen.set(link.patientId, link.patientName || "Patient");
        }
      }
      const patientRows = await Promise.all(
        [...seen.entries()].map(async ([patientId, fallbackName]) => {
          const snap = await getDoc(doc(db, "users", patientId));
          return {
            patientId,
            name: snap.exists() ? snap.data().name || fallbackName : fallbackName,
            healthProfile: snap.exists() ? snap.data().healthProfile : null,
          };
        })
      );
      setPatients(patientRows);
      setLoading(false);
    })();
  }, [user]);

  async function markCompleted(appt) {
    try {
      await updateDoc(doc(db, "appointments", appt.id), {
        status: "completed",
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === appt.id ? { ...a, status: "completed" } : a
        )
      );
      toast.success("Appointment marked completed");
    } catch {
      toast.error("Could not update the appointment.");
    }
  }

  const todays = appointments.filter(
    (a) => a.date === todayStr() && a.status === "booked"
  );
  const upcoming = appointments.filter(
    (a) => a.status === "booked" && a.date >= todayStr()
  );

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Dr. {profile?.name}
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          {profile?.doctorProfile?.specialization || "Doctor"}
          {profile?.doctorProfile?.clinicName
            ? ` · ${profile.doctorProfile.clinicName}`
            : ""}
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : (
          <>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-md border border-line bg-white p-5">
                <p className="text-sm font-medium text-ink/60">
                  Today&apos;s appointments
                </p>
                <p className="mt-2 font-display text-3xl font-medium text-ink">
                  {todays.length}
                </p>
              </div>
              <div className="rounded-md border border-line bg-white p-5">
                <p className="text-sm font-medium text-ink/60">Upcoming</p>
                <p className="mt-2 font-display text-3xl font-medium text-ink">
                  {upcoming.length}
                </p>
              </div>
              <div className="rounded-md border border-line bg-white p-5">
                <p className="text-sm font-medium text-ink/60">Patients</p>
                <p className="mt-2 font-display text-3xl font-medium text-ink">
                  {patients.length}
                </p>
              </div>
            </div>

            <h2 className="mt-10 font-display text-xl font-medium text-ink">
              Today&apos;s appointments
            </h2>
            {todays.length === 0 ? (
              <p className="mt-4 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
                No appointments today.{" "}
                <Link to="/doctor/slots" className="text-pine hover:underline">
                  Add availability
                </Link>
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {todays.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {a.patientName} · {a.time}
                      </p>
                      <p className="text-xs text-ink/60">
                        {a.date} · {a.status}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={`/doctor/patients/${a.patientId}`}
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                      >
                        View patient
                      </Link>
                      <button
                        type="button"
                        onClick={() => markCompleted(a)}
                        className="rounded-md bg-pine px-3 py-1.5 text-xs font-medium text-paper hover:bg-pine-dark"
                      >
                        Mark completed
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h2 className="mt-10 font-display text-xl font-medium text-ink">
              Patients
            </h2>
            {patients.length === 0 ? (
              <p className="mt-4 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
                No patients yet. Patients appear here once they book with you.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {patients.map((p) => (
                  <Link
                    key={p.patientId}
                    to={`/doctor/patients/${p.patientId}`}
                    className="flex items-center justify-between rounded-md border border-line bg-white px-4 py-3 hover:border-pine"
                  >
                    <span className="text-sm font-medium text-ink">
                      {p.name}
                    </span>
                    <span className="text-xs text-ink/60">
                      {p.healthProfile?.bloodGroup
                        ? `Blood group ${p.healthProfile.bloodGroup}`
                        : ""}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
