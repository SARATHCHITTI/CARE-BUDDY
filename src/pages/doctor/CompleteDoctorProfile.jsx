import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

// Doctor profile fields are stored on the users doc — there is no separate
// doctors collection in the Firestore rules:
//   doctorProfile: { specialization, experienceYears, clinicName,
//                    clinicAddress, consultationFee, bio }
//   doctorProfileComplete: true
// ProtectedRoute sends doctors here until doctorProfileComplete is true.
export default function CompleteDoctorProfile() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [specialization, setSpecialization] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [consultationFee, setConsultationFee] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const snap = await getDoc(doc(db, "users", user.uid));
      const dp = snap.data()?.doctorProfile || {};
      setSpecialization(dp.specialization || "");
      setExperienceYears(
        dp.experienceYears === undefined ? "" : String(dp.experienceYears)
      );
      setClinicName(dp.clinicName || "");
      setClinicAddress(dp.clinicAddress || "");
      setConsultationFee(
        dp.consultationFee === undefined ? "" : String(dp.consultationFee)
      );
      setBio(dp.bio || "");
      setLoading(false);
    })();
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        doctorProfile: {
          specialization: specialization.trim(),
          experienceYears:
            experienceYears === "" ? "" : Number(experienceYears),
          clinicName: clinicName.trim(),
          clinicAddress: clinicAddress.trim(),
          consultationFee:
            consultationFee === "" ? "" : Number(consultationFee),
          bio: bio.trim(),
        },
        doctorProfileComplete: true,
      });
      await refreshProfile();
      toast.success("Doctor profile saved");
      navigate("/doctor");
    } catch {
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
          Complete your doctor profile
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          {profile?.name} · {profile?.email} — patients see this when they
          book with you.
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
                Specialization
              </label>
              <input
                type="text"
                required
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="e.g. General Physician, Cardiologist"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Years of experience
              </label>
              <input
                type="number"
                min="0"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="e.g. 8"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Clinic / hospital name
              </label>
              <input
                type="text"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="e.g. City Care Clinic"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Clinic address
              </label>
              <input
                type="text"
                value={clinicAddress}
                onChange={(e) => setClinicAddress(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="Street, city"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                Consultation fee (USD)
              </label>
              <input
                type="number"
                min="0"
                value={consultationFee}
                onChange={(e) => setConsultationFee(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="e.g. 80"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/60">
                About you
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
                placeholder="A short introduction for patients"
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
