import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import { toMillis } from "../../context/NotificationContext";
import AppHeader from "../../components/AppHeader";

// Doctor's read-only view of one patient. Access is governed by the
// firestore.rules: a doctor can read this patient's records, vitals,
// medications and prescriptions only when a careLinks doc
// "{doctorId}_{patientId}" exists (i.e. the patient booked with them).
// If the rules deny a read, we show a clear message instead of crashing.
export default function PatientRecords() {
  const { patientId } = useParams();
  const { user } = useAuth();
  const [patient, setPatient] = useState(null);
  const [records, setRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [vitals, setVitals] = useState([]);
  const [medications, setMedications] = useState([]);
  const [denied, setDenied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!user || !patientId) return;
    (async () => {
      try {
        const [patientSnap, recSnap, rxSnap, vitSnap, medSnap] =
          await Promise.all([
            getDoc(doc(db, "users", patientId)),
            getDocs(
              query(
                collection(db, "records"),
                where("patientId", "==", patientId)
              )
            ),
            getDocs(
              query(
                collection(db, "prescriptions"),
                where("patientId", "==", patientId)
              )
            ),
            getDocs(
              query(
                collection(db, "vitals"),
                where("patientId", "==", patientId)
              )
            ),
            getDocs(
              query(
                collection(db, "medications"),
                where("patientId", "==", patientId)
              )
            ),
          ]);
        if (patientSnap.exists()) {
          setPatient({ uid: patientSnap.id, ...patientSnap.data() });
        }
        const byDate = (a, b) =>
          toMillis(b.uploadedAt || b.recordedAt || b.createdAt) -
          toMillis(a.uploadedAt || a.recordedAt || a.createdAt);
        setRecords(
          recSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byDate)
        );
        setPrescriptions(
          rxSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byDate)
        );
        setVitals(
          vitSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byDate)
        );
        setMedications(
          medSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byDate)
        );
      } catch (err) {
        // Firestore "permission-denied" — no careLink for this patient.
        if (err?.code === "permission-denied") setDenied(true);
        else setDenied(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, patientId]);

  function describeVital(v) {
    if (v.type === "bp") return `${v.systolic}/${v.diastolic} mmHg`;
    return `${v.value} ${v.unit || ""}`;
  }

  return (
    <div className="min-h-screen bg-paper">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        {loading ? (
          <p className="text-sm text-ink/60">Loading…</p>
        ) : denied ? (
          <div className="rounded-md border border-line bg-white p-6">
            <h1 className="font-display text-2xl font-medium text-ink">
              Access not available
            </h1>
            <p className="mt-2 text-sm text-ink/70">
              You can only view a patient&apos;s records after they have
              booked an appointment with you. If this patient has booked,
              please try again in a moment.
            </p>
          </div>
        ) : (
          <>
            <h1 className="font-display text-3xl font-medium text-ink">
              {patient?.name || "Patient"}
            </h1>
            <p className="mt-1 text-sm text-ink/60">{patient?.email}</p>

            {patient?.healthProfile && (
              <div className="mt-6 rounded-md border border-line bg-white p-5">
                <h2 className="font-display text-lg font-medium text-ink">
                  Health profile
                </h2>
                <p className="mt-2 text-sm text-ink/80">
                  Age: {patient.healthProfile.age || "—"} · Blood group:{" "}
                  {patient.healthProfile.bloodGroup || "—"}
                </p>
                <p className="mt-1 text-sm text-ink/80">
                  Allergies:{" "}
                  {(patient.healthProfile.allergies || []).join(", ") || "None recorded"}
                </p>
                <p className="mt-1 text-sm text-ink/80">
                  Chronic conditions:{" "}
                  {(patient.healthProfile.chronicConditions || []).join(", ") ||
                    "None recorded"}
                </p>
              </div>
            )}

            <h2 className="mt-8 font-display text-xl font-medium text-ink">
              Medications
            </h2>
            {medications.length === 0 ? (
              <p className="mt-3 text-sm text-ink/60">No medications listed.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {medications.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-md border border-line bg-white px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-ink">{m.name}</span>{" "}
                    <span className="text-ink/60">
                      {m.dosage} · {(m.times || []).join(", ")} ·{" "}
                      {m.active ? "active" : "paused"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <h2 className="mt-8 font-display text-xl font-medium text-ink">
              Recent vitals
            </h2>
            {vitals.length === 0 ? (
              <p className="mt-3 text-sm text-ink/60">No vitals recorded.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {vitals.slice(0, 10).map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-md border border-line bg-white px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-ink capitalize">
                      {v.type === "bp" ? "Blood pressure" : v.type}
                    </span>
                    <span className="text-ink">{describeVital(v)}</span>
                    <span className="text-xs text-ink/60">
                      {new Date(toMillis(v.recordedAt)).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <h2 className="mt-8 font-display text-xl font-medium text-ink">
              Prescriptions
            </h2>
            {prescriptions.length === 0 ? (
              <p className="mt-3 text-sm text-ink/60">
                No prescriptions on file.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {prescriptions.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-md border border-line bg-white px-4 py-3"
                  >
                    <p className="text-sm font-medium text-ink">
                      Dr. {p.doctorName} ·{" "}
                      {new Date(toMillis(p.createdAt)).toLocaleDateString()}
                    </p>
                    {p.note && (
                      <p className="mt-1 text-sm text-ink/80">{p.note}</p>
                    )}
                    {p.dataUrl && (
                      <button
                        type="button"
                        onClick={() => setPreview(p)}
                        className="mt-2 rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                      >
                        View scanned copy
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <h2 className="mt-8 font-display text-xl font-medium text-ink">
              Records vault
            </h2>
            {records.length === 0 ? (
              <p className="mt-3 text-sm text-ink/60">
                No records uploaded by this patient.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {records.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-md border border-line bg-white px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {r.fileName}
                      </p>
                      <p className="text-xs text-ink/60">
                        {new Date(toMillis(r.uploadedAt)).toLocaleDateString()}
                      </p>
                    </div>
                    {(r.fileType || "").startsWith("image/") && (
                      <button
                        type="button"
                        onClick={() => setPreview(r)}
                        className="rounded-md border border-line px-3 py-1.5 text-xs font-medium text-ink/70 hover:border-pine hover:text-pine"
                      >
                        View
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {preview && (
          <div
            className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4"
            onClick={() => setPreview(null)}
          >
            <div className="max-h-[90vh] max-w-3xl overflow-auto rounded-md bg-white p-4">
              <p className="mb-3 text-sm font-medium text-ink">
                {preview.fileName || "Prescription"}
              </p>
              <img
                src={preview.dataUrl}
                alt={preview.fileName || "Record image"}
                className="max-w-full"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
