import { useEffect, useState } from "react";
import { toast } from "sonner";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Edits the healthProfile object on the users doc, matching the seed shape:
// { age, bloodGroup, allergies: [], chronicConditions: [] }
export default function HealthProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const [age, setAge] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [allergies, setAllergies] = useState("");
  const [conditions, setConditions] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const snap = await getDoc(doc(db, "users", user.uid));
      const hp = snap.data()?.healthProfile || {};
      setAge(hp.age === undefined || hp.age === null ? "" : String(hp.age));
      setBloodGroup(hp.bloodGroup || "");
      setAllergies((hp.allergies || []).join(", "));
      setConditions((hp.chronicConditions || []).join(", "));
      setLoading(false);
    })();
  }, [user]);

  function splitList(text) {
    return text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        healthProfile: {
          age: age === "" ? "" : Number(age),
          bloodGroup,
          allergies: splitList(allergies),
          chronicConditions: splitList(conditions),
        },
      });
      await refreshProfile();
      toast.success("Health profile saved");
    } catch (err) {
      toast.error("Could not save your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          My Health Profile
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          {profile?.name} · {profile?.email}
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : (
          <form
            onSubmit={handleSave}
            className="mt-6 space-y-4 rounded-md border border-line bg-white p-6"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Age
              </label>
              <input
                type="number"
                min="0"
                max="120"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="e.g. 25"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Blood group
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
              >
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g === "" ? "Select blood group" : g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Allergies
              </label>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="Separate with commas, e.g. Penicillin, Peanuts"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Chronic conditions
              </label>
              <input
                type="text"
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="Separate with commas, e.g. Hypertension, Asthma"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-md bg-pine py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
