import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import ProtectedRoute from "./components/ProtectedRoute";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import PatientHome from "./pages/patient/PatientHome";
import HealthProfile from "./pages/patient/HealthProfile";
import Medications from "./pages/patient/Medications";
import Vitals from "./pages/patient/Vitals";
import BookAppointment from "./pages/patient/BookAppointment";
import Insurance from "./pages/patient/Insurance";
import HealthChat from "./pages/patient/HealthChat";
import RecordsVault from "./pages/patient/RecordsVault";
import Prescriptions from "./pages/patient/Prescriptions";
import DoctorDashboard from "./pages/doctor/DoctorDashboard";
import CompleteDoctorProfile from "./pages/doctor/CompleteDoctorProfile";
import ManageSlots from "./pages/doctor/ManageSlots";
import PatientRecords from "./pages/doctor/PatientRecords";

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
      <Toaster position="top-center" richColors />
      <BrowserRouter>
        <Routes>
          {/* Default route is Sign In */}
          <Route path="/" element={<Navigate to="/signin" replace />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          <Route
            path="/home"
            element={
              <ProtectedRoute role="patient">
                <PatientHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/profile"
            element={
              <ProtectedRoute role="patient">
                <HealthProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/medications"
            element={
              <ProtectedRoute role="patient">
                <Medications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/vitals"
            element={
              <ProtectedRoute role="patient">
                <Vitals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/book"
            element={
              <ProtectedRoute role="patient">
                <BookAppointment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/insurance"
            element={
              <ProtectedRoute role="patient">
                <Insurance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/chat"
            element={
              <ProtectedRoute role="patient">
                <HealthChat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/records"
            element={
              <ProtectedRoute role="patient">
                <RecordsVault />
              </ProtectedRoute>
            }
          />
          <Route
            path="/home/prescriptions"
            element={
              <ProtectedRoute role="patient">
                <Prescriptions />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctor"
            element={
              <ProtectedRoute role="doctor" requireDoctorProfile>
                <DoctorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/complete-profile"
            element={
              <ProtectedRoute role="doctor">
                <CompleteDoctorProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/slots"
            element={
              <ProtectedRoute role="doctor" requireDoctorProfile>
                <ManageSlots />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor/patients/:patientId"
            element={
              <ProtectedRoute role="doctor" requireDoctorProfile>
                <PatientRecords />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/signin" replace />} />
        </Routes>
      </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}
