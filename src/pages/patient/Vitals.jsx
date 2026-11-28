import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import { toMillis } from "../../context/NotificationContext";
import AppHeader from "../../components/AppHeader";

// Vital doc shapes (seed):
//   bp:     { type: "bp", systolic, diastolic, recordedAt, patientId }
//   sugar:  { type: "sugar", value, unit: "mg/dL", recordedAt, patientId }
//   weight: { type: "weight", value, unit: "kg", recordedAt, patientId }
export default function Vitals() {
  const { user } = useAuth();
  const [vitals, setVitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("bp");
  const [systolic, setSystolic] = useState("");
  const [diastolic, setDiastolic] = useState("");
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("mg/dL");
  const [saving, setSaving] = useState(false);

  async function load() {
    const snap = await getDocs(
      query(collection(db, "vitals"), where("patientId", "==", user.uid))
    );
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    list.sort((a, b) => toMillis(b.recordedAt) - toMillis(a.recordedAt));
    setVitals(list);
    setLoading(false);
  }

  useEffect(() => {
    if (user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    setUnit(type === "sugar" ? "mg/dL" : "kg");
  }, [type]);

  async function handleAdd(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const base = {
        type,
        patientId: user.uid,
        recordedAt: serverTimestamp(),
      };
      if (type === "bp") {
        await addDoc(collection(db, "vitals"), {
          ...base,
          systolic: Number(systolic),
          diastolic: Number(diastolic),
        });
      } else {
        await addDoc(collection(db, "vitals"), {
          ...base,
          value: Number(value),
          unit,
        });
      }
      setSystolic("");
      setDiastolic("");
      setValue("");
      toast.success("Vital recorded");
      load();
    } catch {
      toast.error("Could not save the reading.");
    } finally {
      setSaving(false);
    }
  }

  const bpChartData = useMemo(
    () =>
      vitals
        .filter((v) => v.type === "bp")
        .slice(0, 10)
        .reverse()
        .map((v) => ({
          date: new Date(toMillis(v.recordedAt)).toLocaleDateString([], {
            month: "short",
            day: "numeric",
          }),
          systolic: v.systolic,
          diastolic: v.diastolic,
        })),
    [vitals]
  );

  function describe(v) {
    if (v.type === "bp") return `${v.systolic}/${v.diastolic} mmHg`;
    return `${v.value} ${v.unit || ""}`;
  }

  function label(v) {
    if (v.type === "bp") return "Blood pressure";
    if (v.type === "sugar") return "Blood sugar";
    return "Weight";
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">Vitals</h1>
        <p className="mt-1 text-sm text-ink/60">
          Log a reading and watch your trend over time.
        </p>

        <form
          onSubmit={handleAdd}
          className="mt-6 rounded-md border border-line bg-white p-5"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
              >
                <option value="bp">Blood pressure</option>
                <option value="sugar">Blood sugar</option>
                <option value="weight">Weight</option>
              </select>
            </div>
            {type === "bp" ? (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">
                    Systolic (mmHg)
                  </label>
                  <input
                    type="number"
                    required
                    value={systolic}
                    onChange={(e) => setSystolic(e.target.value)}
                    className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                    placeholder="120"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">
                    Diastolic (mmHg)
                  </label>
                  <input
                    type="number"
                    required
                    value={diastolic}
                    onChange={(e) => setDiastolic(e.target.value)}
                    className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                    placeholder="80"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">
                    Value
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                    placeholder={type === "sugar" ? "95" : "70"}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink/60">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                  />
                </div>
              </>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="mt-4 rounded-md bg-pine px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
          >
            {saving ? "Saving…" : "Log reading"}
          </button>
        </form>

        {bpChartData.length >= 2 && (
          <div className="mt-6 rounded-md border border-line bg-white p-5">
            <h2 className="font-display text-lg font-medium text-ink">
              Blood pressure trend
            </h2>
            <div className="mt-3 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bpChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dbe1de" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="systolic"
                    stroke="#1f5d50"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="diastolic"
                    stroke="#c9503f"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <h2 className="mt-8 font-display text-xl font-medium text-ink">
          History
        </h2>
        {loading ? (
          <p className="mt-4 text-sm text-ink/60">Loading…</p>
        ) : vitals.length === 0 ? (
          <p className="mt-4 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
            No readings yet. Log your first one above.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {vitals.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-md border border-line bg-white px-4 py-3"
              >
                <span className="text-sm font-medium text-ink">
                  {label(v)}
                </span>
                <span className="text-sm text-ink">{describe(v)}</span>
                <span className="text-xs text-ink/60">
                  {new Date(toMillis(v.recordedAt)).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
