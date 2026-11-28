import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Guards a route:
//  - not signed in            -> /signin
//  - wrong role for the route -> the other dashboard (/home or /doctor)
//  - doctor without a completed profile (requireDoctorProfile)
//                             -> /doctor/complete-profile
// Doctor profile completeness is stored on the users doc as
// `doctorProfileComplete` (set by CompleteDoctorProfile). There is no
// separate doctors collection in the Firestore rules, so the flag lives
// on the user document.
export default function ProtectedRoute({ children, role, requireDoctorProfile }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper text-sm text-ink/60">
        Loading…
      </div>
    );
  }

  if (!user) return <Navigate to="/signin" replace />;

  // Profile doc missing (e.g. account created but no users/{uid} doc yet).
  if (!profile) return <Navigate to="/signin" replace />;

  if (role && profile.role !== role) {
    return (
      <Navigate to={profile.role === "doctor" ? "/doctor" : "/home"} replace />
    );
  }

  if (
    role === "doctor" &&
    requireDoctorProfile &&
    !profile.doctorProfileComplete
  ) {
    return <Navigate to="/doctor/complete-profile" replace />;
  }

  return children;
}
