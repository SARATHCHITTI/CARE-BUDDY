import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Plus, Trash2 } from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import { toMillis } from "../../context/NotificationContext";
import AppHeader from "../../components/AppHeader";

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// Medication doc shape (seed): { name, dosage, times: ["09:00", ...],
// active, patientId, createdAt }
// Log doc shape (seed): { medicationId, patientId, date: "YYYY-MM-DD",
// time: "HH:MM", takenAt }
export default function Medications() {
  const { user } = useAuth();
  const [meds, setMeds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [times, setTimes] = useState("");
  const [adding, setAdding] = useState(false);

  async function load() {
    const [medSnap, logSnap] = await Promise.all([
      getDocs(
        query(collection(db, "medications"), where("patientId", "==", user.uid))
      ),
      getDocs(
        query(
          collection(db, "medicationLogs"),
          where("patientId", "==", user.uid),
          where("date", "==", todayStr())
        )
      ),
    ]);
    const list = medSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
    setMeds(list);
    setLogs(logSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setLoading(false);
  }

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  function isTaken(medId, time) {
    return logs.some((l) => l.medicationId === medId && l.time === time);
  }

  async function handleAdd(e) {
    e.preventDefault();
    const parsedTimes = times
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (parsedTimes.length === 0) {
      toast.error("Add at least one time, e.g. 09:00, 21:00.");
      return;
    }
    setAdding(true);
    try {
      await addDoc(collection(db, "medications"), {
        name: name.trim(),
        dosage: dosage.trim(),
        times: parsedTimes,
        active: true,
        patientId: user.uid,
        createdAt: serverTimestamp(),
      });
      setName("");
      setDosage("");
      setTimes("");
      toast.success("Medication added");
      load();
    } catch {
      toast.error("Could not add the medication.");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(med) {
    await updateDoc(doc(db, "medications", med.id), { active: !med.active });
    load();
  }

  async function handleDelete(med) {
    await deleteDoc(doc(db, "medications", med.id));
    toast.success("Medication removed");
    load();
  }

  async function handleTaken(med, time) {
    try {
      await addDoc(collection(db, "medicationLogs"), {
        medicationId: med.id,
        patientId: user.uid,
        date: todayStr(),
        time,
        takenAt: serverTimestamp(),
      });
      toast.success(`Marked ${med.name} taken at ${time}`);
      load();
    } catch {
      toast.error("Could not log the dose.");
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Medications
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Track your medicines and mark each dose as taken.
        </p>

        <form
          onSubmit={handleAdd}
          className="mt-6 grid gap-3 rounded-md border border-line bg-white p-5 sm:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Medicine name"
            className="rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
          />
          <input
            type="text"
            required
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="Dosage, e.g. 650 mg"
            className="rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
          />
          <input
            type="text"
            required
            value={times}
            onChange={(e) => setTimes(e.target.value)}
            placeholder="Times, e.g. 09:00, 21:00"
            className="rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
          />
          <button
            type="submit"
            disabled={adding}
            className="flex items-center justify-center gap-1 rounded-md bg-pine px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : meds.length === 0 ? (
          <p className="mt-8 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
            No medications yet. Add your first one above.
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            {meds.map((med) => (
              <div
                key={med.id}
                className="rounded-md border border-line bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">
                      {med.name}{" "}
                      <span className="text-sm text-ink/60">
                        {med.dosage ? `(${med.dosage})` : ""}
                      </span>
                    </p>
                    <p className="text-xs text-ink/60">
                      {med.active ? "Active" : "Paused"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggle(med)}
                      className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                    >
                      {med.active ? "Pause" : "Resume"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(med)}
                      className="grid h-8 w-8 place-items-center rounded-md border border-line text-ink/60 hover:border-coral hover:text-coral"
                      aria-label={`Delete ${med.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(med.times || []).map((time) => {
                    const taken = isTaken(med.id, time);
                    return (
                      <button
                        key={time}
                        type="button"
                        disabled={taken || !med.active}
                        onClick={() => handleTaken(med, time)}
                        className={`flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm ${
                          taken
                            ? "border-pine bg-pine text-paper"
                            : "border-line text-ink/70 hover:border-pine hover:text-pine"
                        } disabled:opacity-60`}
                      >
                        {taken && <Check className="h-3.5 w-3.5" />}
                        {time} {taken ? "· taken" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
