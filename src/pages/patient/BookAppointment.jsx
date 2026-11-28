import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

// Slot doc shape (inferred — no slots in the seed data; fields follow the
// appointment docs and the rules):
//   { doctorId, doctorName, specialization, date: "YYYY-MM-DD",
//     time: "HH:MM", status: "open" | "booked", createdAt }
// Appointment doc shape (seed):
//   { patientId, patientName, doctorId, doctorName, specialization,
//     date, time, slotId, status, createdAt, insurance?, payment? }
// Booking also creates the careLink doc "{doctorId}_{patientId}" so the
// doctor can later read this patient's records, and notifies the doctor.
export default function BookAppointment() {
  const { user, profile } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [filter, setFilter] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [myAppointments, setMyAppointments] = useState([]);
  const [insurance, setInsurance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [docSnap, apptSnap, insSnap] = await Promise.all([
        getDocs(
          query(collection(db, "users"), where("role", "==", "doctor"))
        ),
        getDocs(
          query(
            collection(db, "appointments"),
            where("patientId", "==", user.uid)
          )
        ),
        getDoc(doc(db, "userInsurance", user.uid)),
      ]);
      const list = docSnap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      // Only show doctors who completed their profile.
      setDoctors(list.filter((d) => d.doctorProfileComplete));
      const appts = apptSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      appts.sort((a, b) =>
        `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
      );
      setMyAppointments(appts);
      if (insSnap.exists()) setInsurance(insSnap.data());
      setLoading(false);
    })();
  }, [user]);

  async function selectDoctor(doctor) {
    setSelectedDoctor(doctor);
    setSelectedSlot(null);
    const snap = await getDocs(
      query(
        collection(db, "slots"),
        where("doctorId", "==", doctor.uid),
        where("status", "==", "open")
      )
    );
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
    setSlots(list);
  }

  async function handleBook() {
    if (!selectedDoctor || !selectedSlot) return;
    setBooking(true);
    try {
      const appointment = {
        patientId: user.uid,
        patientName: profile?.name || "",
        doctorId: selectedDoctor.uid,
        doctorName: selectedDoctor.name || "",
        specialization:
          selectedDoctor.doctorProfile?.specialization || "",
        date: selectedSlot.date,
        time: selectedSlot.time,
        slotId: selectedSlot.id,
        status: "booked",
        createdAt: serverTimestamp(),
        ...(insurance
          ? {
              insurance: {
                planName: insurance.planName,
                type: "carebuddy",
                discountPercent: insurance.discountPercent || 0,
              },
            }
          : {}),
      };
      const ref = await addDoc(collection(db, "appointments"), appointment);
      // Patient may only flip an open slot to booked (see firestore.rules).
      await updateDoc(doc(db, "slots", selectedSlot.id), { status: "booked" });
      // Care link: doc id "{doctorId}_{patientId}", created by the patient.
      await setDoc(
        doc(db, "careLinks", `${selectedDoctor.uid}_${user.uid}`),
        {
          doctorId: selectedDoctor.uid,
          patientId: user.uid,
          patientName: profile?.name || "",
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      // Notify the doctor.
      await addDoc(collection(db, "notifications"), {
        uid: selectedDoctor.uid,
        title: "New appointment booked",
        body: `${profile?.name || "A patient"} booked ${selectedSlot.date} at ${selectedSlot.time}.`,
        type: "appointment",
        read: false,
        createdAt: serverTimestamp(),
      });
      toast.success("Appointment booked");
      setSelectedSlot(null);
      setSlots((prev) => prev.filter((s) => s.id !== selectedSlot.id));
      setMyAppointments((prev) => [{ id: ref.id, ...appointment }, ...prev]);
    } catch {
      toast.error("Could not book the appointment. Please try again.");
    } finally {
      setBooking(false);
    }
  }

  async function handleCancel(appt) {
    try {
      await updateDoc(doc(db, "appointments", appt.id), {
        status: "cancelled",
      });
      toast.success("Appointment cancelled");
      setMyAppointments((prev) =>
        prev.map((a) =>
          a.id === appt.id ? { ...a, status: "cancelled" } : a
        )
      );
    } catch {
      toast.error("Could not cancel the appointment.");
    }
  }

  const filteredDoctors = doctors.filter((d) => {
    if (!filter.trim()) return true;
    const hay = `${d.name} ${d.doctorProfile?.specialization || ""} ${d.doctorProfile?.clinicName || ""}`.toLowerCase();
    return hay.includes(filter.trim().toLowerCase());
  });

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Book an Appointment
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Find a doctor, pick an open slot, and confirm.
        </p>

        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search by doctor name or specialization…"
          className="mt-6 w-full max-w-md rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
        />

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              {filteredDoctors.length === 0 && (
                <p className="rounded-md border border-line bg-white p-5 text-sm text-ink/60">
                  No doctors found. Doctors appear here once they complete
                  their profile.
                </p>
              )}
              {filteredDoctors.map((d) => (
                <button
                  key={d.uid}
                  type="button"
                  onClick={() => selectDoctor(d)}
                  className={`block w-full rounded-md border bg-white p-5 text-left ${
                    selectedDoctor?.uid === d.uid
                      ? "border-pine ring-1 ring-pine"
                      : "border-line hover:border-pine"
                  }`}
                >
                  <p className="font-medium text-ink">Dr. {d.name}</p>
                  <p className="text-sm text-ink/60">
                    {d.doctorProfile?.specialization || "General Physician"}
                    {d.doctorProfile?.clinicName
                      ? ` · ${d.doctorProfile.clinicName}`
                      : ""}
                  </p>
                  {d.doctorProfile?.experienceYears !== undefined &&
                    d.doctorProfile?.experienceYears !== "" && (
                      <p className="text-xs text-ink/60">
                        {d.doctorProfile.experienceYears} years of experience
                      </p>
                    )}
                  <p className="mt-1 text-sm font-medium text-pine">
                    View slots →
                  </p>
                </button>
              ))}
            </div>

            <div>
              {!selectedDoctor ? (
                <p className="rounded-md border border-line bg-white p-5 text-sm text-ink/60">
                  Select a doctor to see their open slots.
                </p>
              ) : (
                <div className="rounded-md border border-line bg-white p-5">
                  <h2 className="font-display text-lg font-medium text-ink">
                    Open slots — Dr. {selectedDoctor.name}
                  </h2>
                  {slots.length === 0 ? (
                    <p className="mt-3 text-sm text-ink/60">
                      No open slots right now. Please check back later.
                    </p>
                  ) : (
                    <>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {slots.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-md border px-3 py-2 text-sm ${
                              selectedSlot?.id === slot.id
                                ? "border-pine bg-pine text-paper"
                                : "border-line text-ink/70 hover:border-pine hover:text-pine"
                            }`}
                          >
                            {slot.date}
                            <br />
                            {slot.time}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={!selectedSlot || booking}
                        onClick={handleBook}
                        className="mt-4 w-full rounded-md bg-pine py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
                      >
                        {booking
                          ? "Booking…"
                          : selectedSlot
                            ? `Confirm booking — ${selectedSlot.date} at ${selectedSlot.time}`
                            : "Select a slot to confirm"}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <h2 className="mt-10 font-display text-xl font-medium text-ink">
          My appointments
        </h2>
        {myAppointments.length === 0 ? (
          <p className="mt-4 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
            No appointments yet.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {myAppointments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">
                    Dr. {a.doctorName} — {a.specialization}
                  </p>
                  <p className="text-xs text-ink/60">
                    {a.date} at {a.time} · {a.status}
                  </p>
                </div>
                {a.status === "booked" && (
                  <button
                    type="button"
                    onClick={() => handleCancel(a)}
                    className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-coral hover:border-coral"
                  >
                    Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
