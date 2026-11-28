import { useEffect, useState } from "react";
import { toast } from "sonner";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import { toMillis } from "../../context/NotificationContext";
import AppHeader from "../../components/AppHeader";

// userInsurance doc (id = user uid), shape from seed data:
// { planId, planName, price, discountPercent, status, coverage: [],
//   cardLast4, transactionId, purchasedAt }
export default function Insurance() {
  const { user } = useAuth();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [planName, setPlanName] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [coverage, setCoverage] = useState("");
  const [status, setStatus] = useState("active");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const snap = await getDoc(doc(db, "userInsurance", user.uid));
      if (snap.exists()) {
        const data = snap.data();
        setPlan(data);
        setPlanName(data.planName || "");
        setDiscountPercent(
          data.discountPercent === undefined ? "" : String(data.discountPercent)
        );
        setCoverage((data.coverage || []).join(", "));
        setStatus(data.status || "active");
      }
      setLoading(false);
    })();
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        planId: plan?.planId || "basic",
        planName: planName.trim(),
        price: plan?.price ?? 0,
        discountPercent: discountPercent === "" ? 0 : Number(discountPercent),
        status,
        coverage: coverage
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        cardLast4: plan?.cardLast4 || "",
        transactionId: plan?.transactionId || "",
        purchasedAt: plan?.purchasedAt || new Date().toISOString(),
      };
      await setDoc(doc(db, "userInsurance", user.uid), data, { merge: true });
      setPlan(data);
      toast.success("Insurance details saved");
    } catch {
      toast.error("Could not save your insurance details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Insurance
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Your CareBuddy care plan and coverage.
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : (
          <>
            {plan && (
              <div className="mt-6 rounded-md border border-line bg-white p-5">
                <p className="font-display text-xl font-medium text-ink">
                  {plan.planName || "No plan"}
                </p>
                <p className="mt-1 text-sm text-ink/60">
                  Status: {plan.status || "—"}
                  {plan.discountPercent !== undefined &&
                    ` · ${plan.discountPercent}% off appointment fees`}
                  {plan.price !== undefined && ` · $${plan.price}`}
                </p>
                {plan.coverage?.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink/70">
                    {plan.coverage.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                )}
                {plan.cardLast4 && (
                  <p className="mt-3 text-xs text-ink/60">
                    Card on file ending in {plan.cardLast4}
                    {plan.purchasedAt
                      ? ` · purchased ${new Date(
                          toMillis(plan.purchasedAt)
                        ).toLocaleDateString()}`
                      : ""}
                  </p>
                )}
              </div>
            )}

            <form
              onSubmit={handleSave}
              className="mt-6 space-y-4 rounded-md border border-line bg-white p-6"
            >
              <h2 className="font-display text-lg font-medium text-ink">
                {plan ? "Update plan details" : "Add your plan"}
              </h2>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink/60">
                  Plan name
                </label>
                <input
                  type="text"
                  required
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                  placeholder="e.g. Basic Care"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink/60">
                  Discount on appointment fees (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                  placeholder="e.g. 20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink/60">
                  Coverage
                </label>
                <input
                  type="text"
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value)}
                  className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                  placeholder="Separate with commas"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink/60">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-md bg-pine py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save insurance details"}
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
