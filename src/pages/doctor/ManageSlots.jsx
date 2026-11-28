import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

// Slot doc shape (inferred — no slots in the seed data; fields follow the
// appointment docs and the rules):
//   { doctorId, doctorName, specialization, date: "YYYY-MM-DD",
//     time: "HH:MM", status: "open" | "booked", createdAt }
// Only the owning doctor can create slots, and only open slots can be
// deleted (see firestore.rules).
export default function ManageSlots() {
  const { user, profile } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [adding, setAdding] = useState(false);

  async function load() {
    const snap = await getDocs(
      query(collection(db, "slots"), where("doctorId", "==", user.uid))
    );
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
    setSlots(list);
    setLoading(false);
  }

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleAdd(e) {
    e.preventDefault();
    setAdding(true);
    try {
      await addDoc(collection(db, "slots"), {
        doctorId: user.uid,
        doctorName: profile?.name || "",
        specialization: profile?.doctorProfile?.specialization || "",
        date,
        time,
        status: "open",
        createdAt: serverTimestamp(),
      });
      setDate("");
      setTime("");
      toast.success("Slot added");
      load();
    } catch {
      toast.error("Could not add the slot.");
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(slot) {
    if (slot.status !== "open") {
      toast.error("Only open slots can be deleted.");
      return;
    }
    await deleteDoc(doc(db, "slots", slot.id));
    toast.success("Slot removed");
    load();
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          My Availability
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Add the days and times patients can book with you.
        </p>

        <form
          onSubmit={handleAdd}
          className="mt-6 grid gap-3 rounded-md border border-line bg-white p-5 sm:grid-cols-[1fr_1fr_auto]"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-ink/60">
              Date
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink/60">
              Time
            </label>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="flex items-end justify-center gap-1 self-end rounded-md bg-pine px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> Add slot
          </button>
        </form>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : slots.length === 0 ? (
          <p className="mt-8 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
            No slots yet. Add your first one above.
          </p>
        ) : (
          <div className="mt-6 space-y-2">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-md border border-line bg-white px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-ink">
                    {slot.date} at {slot.time}
                  </p>
                  <p className="text-xs text-ink/60">
                    {slot.status === "open"
                      ? "Open for booking"
                      : "Booked by a patient"}
                  </p>
                </div>
                {slot.status === "open" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(slot)}
                    className="grid h-8 w-8 place-items-center rounded-md border border-line text-ink/60 hover:border-coral hover:text-coral"
                    aria-label={`Delete slot ${slot.date} ${slot.time}`}
                  >
                    <Trash2 className="h-4 w-4" />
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
