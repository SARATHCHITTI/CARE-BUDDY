import { useEffect, useState } from "react";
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

// Prescription doc shape (seed):
// { doctorId, doctorName, patientId, note, createdAt }
// Some also carry a scanned copy: { fileName, dataUrl, sizeBytes }
export default function Prescriptions() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const snap = await getDocs(
        query(
          collection(db, "prescriptions"),
          where("patientId", "==", user.uid)
        )
      );
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      setItems(list);
      setLoading(false);
    })();
  }, [user]);

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-medium text-ink">
          Prescriptions
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          Notes and prescriptions from your doctors.
        </p>

        {loading ? (
          <p className="mt-8 text-sm text-ink/60">Loading…</p>
        ) : items.length === 0 ? (
          <p className="mt-8 rounded-md border border-line bg-white p-5 text-sm text-ink/60">
            No prescriptions yet. They appear here after a doctor writes one
            for you.
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            {items.map((p) => (
              <div
                key={p.id}
                className="rounded-md border border-line bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">
                    Dr. {p.doctorName || "Unknown"}
                  </p>
                  <p className="text-xs text-ink/60">
                    {new Date(toMillis(p.createdAt)).toLocaleDateString()}
                  </p>
                </div>
                {p.note && (
                  <p className="mt-2 text-sm leading-relaxed text-ink/80">
                    {p.note}
                  </p>
                )}
                {p.dataUrl && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreview(p)}
                      className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                    >
                      View scanned copy
                    </button>
                    <a
                      href={p.dataUrl}
                      download={p.fileName || "prescription"}
                      className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                    >
                      Download
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {preview && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4"
            onClick={() => setPreview(null)}
          >
            <div className="max-h-[90vh] max-w-3xl overflow-auto rounded-md bg-white p-4">
              <p className="mb-3 text-sm font-medium text-ink">
                Prescription from Dr. {preview.doctorName}
              </p>
              <img
                src={preview.dataUrl}
                alt="Scanned prescription"
                className="max-w-full"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
